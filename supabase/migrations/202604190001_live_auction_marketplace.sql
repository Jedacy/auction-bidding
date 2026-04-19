create extension if not exists pgcrypto;

create type public.user_role as enum ('bidder', 'host', 'admin');
create type public.auction_status as enum ('draft', 'scheduled', 'live', 'ended', 'cancelled');

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  phone text not null,
  public_alias text not null unique,
  role public.user_role not null default 'bidder',
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.auctions (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references public.profiles(id) on delete cascade,
  slug text not null unique,
  lot_number text not null unique,
  title text not null,
  category text not null,
  description text not null,
  status public.auction_status not null default 'draft',
  starting_price numeric(12, 2) not null check (starting_price >= 0),
  min_increment numeric(12, 2) not null default 500 check (min_increment > 0),
  starts_at timestamptz not null,
  scheduled_end_at timestamptz not null,
  effective_close_at timestamptz not null,
  shipping_notes text not null default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.auction_images (
  id uuid primary key default gen_random_uuid(),
  auction_id uuid not null references public.auctions(id) on delete cascade,
  image_url text not null,
  alt_text text not null default 'Auction image',
  is_cover boolean not null default false,
  sort_order integer not null default 0
);

create table if not exists public.bids (
  id uuid primary key default gen_random_uuid(),
  auction_id uuid not null references public.auctions(id) on delete cascade,
  bidder_id uuid not null references public.profiles(id) on delete cascade,
  amount numeric(12, 2) not null check (amount > 0),
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.auction_results (
  id uuid primary key default gen_random_uuid(),
  auction_id uuid not null unique references public.auctions(id) on delete cascade,
  host_id uuid not null references public.profiles(id) on delete cascade,
  winner_bid_id uuid not null references public.bids(id) on delete cascade,
  winner_profile_id uuid not null references public.profiles(id) on delete cascade,
  winner_alias text not null,
  winner_name text not null,
  winner_email text not null,
  winner_phone text not null,
  final_amount numeric(12, 2) not null,
  closed_at timestamptz not null default timezone('utc', now()),
  notification_sent_at timestamptz
);

create table if not exists public.host_notifications (
  id uuid primary key default gen_random_uuid(),
  auction_result_id uuid not null unique references public.auction_results(id) on delete cascade,
  host_id uuid not null references public.profiles(id) on delete cascade,
  email text not null,
  payload jsonb not null,
  status text not null default 'pending',
  created_at timestamptz not null default timezone('utc', now()),
  sent_at timestamptz
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

drop trigger if exists set_auctions_updated_at on public.auctions;
create trigger set_auctions_updated_at
before update on public.auctions
for each row execute procedure public.set_updated_at();

create or replace function public.current_bid_amount(target_auction_id uuid)
returns numeric
language sql
stable
as $$
  select coalesce(max(amount), (select starting_price from public.auctions where id = target_auction_id))
  from public.bids
  where auction_id = target_auction_id;
$$;

create or replace function public.place_bid(auction_id_input uuid, bid_amount_input numeric)
returns public.bids
language plpgsql
security definer
set search_path = public
as $$
declare
  target_auction public.auctions%rowtype;
  bidder_profile public.profiles%rowtype;
  minimum_bid numeric;
  inserted_bid public.bids%rowtype;
begin
  select * into bidder_profile from public.profiles where id = auth.uid();
  if bidder_profile.id is null then
    raise exception 'Bidder profile not found';
  end if;

  if bidder_profile.role <> 'bidder' then
    raise exception 'Only bidder accounts can place bids';
  end if;

  select * into target_auction from public.auctions where id = auction_id_input for update;
  if target_auction.id is null then
    raise exception 'Auction not found';
  end if;

  if target_auction.status <> 'live' then
    raise exception 'Auction is not live';
  end if;

  if target_auction.effective_close_at <= timezone('utc', now()) then
    raise exception 'Auction has already closed';
  end if;

  minimum_bid := public.current_bid_amount(target_auction.id) + target_auction.min_increment;
  if bid_amount_input < minimum_bid then
    raise exception 'Minimum bid is %', minimum_bid;
  end if;

  insert into public.bids (auction_id, bidder_id, amount)
  values (target_auction.id, bidder_profile.id, bid_amount_input)
  returning * into inserted_bid;

  if target_auction.effective_close_at <= timezone('utc', now()) + interval '2 minutes' then
    update public.auctions
    set effective_close_at = target_auction.effective_close_at + interval '2 minutes'
    where id = target_auction.id;
  end if;

  return inserted_bid;
end;
$$;

create or replace function public.close_expired_auctions()
returns setof public.host_notifications
language plpgsql
security definer
set search_path = public
as $$
declare
  closing_auction public.auctions%rowtype;
  winner_bid public.bids%rowtype;
  winner_profile public.profiles%rowtype;
  inserted_result public.auction_results%rowtype;
  inserted_notification public.host_notifications%rowtype;
begin
  for closing_auction in
    select *
    from public.auctions
    where status = 'live'
      and effective_close_at <= timezone('utc', now())
  loop
    select *
    into winner_bid
    from public.bids
    where auction_id = closing_auction.id
    order by amount desc, created_at asc
    limit 1;

    update public.auctions
    set status = 'ended'
    where id = closing_auction.id;

    if winner_bid.id is not null then
      select * into winner_profile from public.profiles where id = winner_bid.bidder_id;

      insert into public.auction_results (
        auction_id,
        host_id,
        winner_bid_id,
        winner_profile_id,
        winner_alias,
        winner_name,
        winner_email,
        winner_phone,
        final_amount
      )
      values (
        closing_auction.id,
        closing_auction.host_id,
        winner_bid.id,
        winner_profile.id,
        winner_profile.public_alias,
        winner_profile.full_name,
        winner_profile.email,
        winner_profile.phone,
        winner_bid.amount
      )
      on conflict (auction_id) do nothing
      returning * into inserted_result;

      if inserted_result.id is not null then
        insert into public.host_notifications (auction_result_id, host_id, email, payload)
        values (
          inserted_result.id,
          closing_auction.host_id,
          (select email from public.profiles where id = closing_auction.host_id),
          jsonb_build_object(
            'auctionId', closing_auction.id,
            'title', closing_auction.title,
            'winnerAlias', inserted_result.winner_alias,
            'winnerName', inserted_result.winner_name,
            'winnerEmail', inserted_result.winner_email,
            'winnerPhone', inserted_result.winner_phone,
            'finalAmount', inserted_result.final_amount
          )
        )
        returning * into inserted_notification;

        return next inserted_notification;
      end if;
    end if;
  end loop;
end;
$$;

alter table public.profiles enable row level security;
alter table public.auctions enable row level security;
alter table public.auction_images enable row level security;
alter table public.bids enable row level security;
alter table public.auction_results enable row level security;
alter table public.host_notifications enable row level security;

create policy "profiles can view self"
on public.profiles for select
using (auth.uid() = id);

create policy "profiles can upsert self"
on public.profiles for insert
with check (auth.uid() = id);

create policy "profiles can update self"
on public.profiles for update
using (auth.uid() = id);

create policy "public can read public auctions"
on public.auctions for select
using (status in ('scheduled', 'live', 'ended'));

create policy "hosts can manage own auctions"
on public.auctions for all
using (auth.uid() = host_id)
with check (auth.uid() = host_id);

create policy "public can read auction images"
on public.auction_images for select
using (exists (select 1 from public.auctions where id = auction_id and status in ('scheduled', 'live', 'ended')));

create policy "hosts can manage auction images"
on public.auction_images for all
using (exists (select 1 from public.auctions where id = auction_id and host_id = auth.uid()))
with check (exists (select 1 from public.auctions where id = auction_id and host_id = auth.uid()));

create policy "public can read bids for public auctions"
on public.bids for select
using (exists (select 1 from public.auctions where id = auction_id and status in ('live', 'ended', 'scheduled')));

create policy "bidders insert through rpc only"
on public.bids for insert
with check (auth.uid() = bidder_id);

create policy "hosts can view own results"
on public.auction_results for select
using (auth.uid() = host_id);

create policy "hosts can view own notifications"
on public.host_notifications for select
using (auth.uid() = host_id);
