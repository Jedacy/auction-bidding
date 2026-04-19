import {
  getAuctionByIdLocal,
  getAuctionBySlugLocal,
  getDashboardSummaryLocal,
  getDefaultAuctionFormValues,
  getDemoSessionProfile,
  listHostAuctionsLocal,
  listPendingApprovalsLocal,
  listPublicAuctionsLocal,
  placeBidLocal,
  saveAuctionLocal,
  updateAuctionStatusLocal,
} from './demoStore';
import { deriveEndDate, slugify } from './formatters';
import { isSupabaseConfigured, supabase } from './supabase';
import type {
  Auction,
  AuctionImage,
  AuctionImageDraft,
  DashboardSummary,
  Profile,
  SaveAuctionInput,
} from '../types';

const PUBLIC_STATUSES = ['scheduled', 'live', 'ended'];

const toAuctionImage = (row: any): AuctionImage => ({
  id: row.id,
  auctionId: row.auction_id,
  url: row.image_url,
  altText: row.alt_text ?? 'Auction image',
  isCover: Boolean(row.is_cover),
  sortOrder: row.sort_order ?? 0,
});

const toBid = (row: any) => ({
  id: row.id,
  auctionId: row.auction_id,
  bidderId: row.bidder_id,
  publicAlias: row.profiles?.public_alias ?? row.public_alias ?? 'sealed-bidder',
  amount: row.amount,
  createdAt: row.created_at,
});

const toResult = (row: any) =>
  row
    ? {
        id: row.id,
        auctionId: row.auction_id,
        hostId: row.host_id,
        winnerBidId: row.winner_bid_id,
        winnerProfileId: row.winner_profile_id,
        winnerAlias: row.winner_alias,
        winnerName: row.winner_name,
        winnerEmail: row.winner_email,
        winnerPhone: row.winner_phone,
        finalAmount: row.final_amount,
        closedAt: row.closed_at,
        notificationSentAt: row.notification_sent_at ?? null,
      }
    : null;

const toAuction = (row: any): Auction => {
  const images = (row.auction_images ?? []).map(toAuctionImage).sort((left: AuctionImage, right: AuctionImage) => left.sortOrder - right.sortOrder);
  const bidFeed = (row.bids ?? []).map(toBid).sort((left: any, right: any) => right.amount - left.amount);
  const currentBid = bidFeed[0]?.amount ?? row.starting_price;

  return {
    id: row.id,
    hostId: row.host_id,
    slug: row.slug,
    lotNumber: row.lot_number,
    title: row.title,
    category: row.category,
    description: row.description,
    status: row.status,
    startingPrice: row.starting_price,
    minIncrement: row.min_increment,
    startsAt: row.starts_at,
    scheduledEndAt: row.scheduled_end_at,
    effectiveCloseAt: row.effective_close_at,
    shippingNotes: row.shipping_notes ?? '',
    currentBid,
    bidCount: bidFeed.length,
    images,
    bidFeed,
    result: toResult(row.auction_results?.[0] ?? row.auction_results),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
};

const convertFileToDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Unable to read image file.'));
    reader.readAsDataURL(file);
  });

const uploadImageDrafts = async (auctionId: string, host: Profile, drafts: AuctionImageDraft[]) => {
  const client = supabase;

  if (!client) {
    return Promise.all(
      drafts.map(async (draft, index) => ({
        id: draft.id,
        auctionId,
        url: draft.file ? await convertFileToDataUrl(draft.file) : draft.url,
        altText: draft.altText,
        isCover: draft.isCover || index === 0,
        sortOrder: index,
      }))
    );
  }

  return Promise.all(
    drafts.map(async (draft, index) => {
      if (!draft.file) {
        return {
          id: draft.id,
          auctionId,
          url: draft.url,
          altText: draft.altText,
          isCover: draft.isCover || index === 0,
          sortOrder: index,
        };
      }

      const filePath = `${host.id}/${auctionId}/${draft.id}-${draft.file.name}`;
      const { error: uploadError } = await client.storage.from('auction-media').upload(filePath, draft.file, {
        upsert: true,
      });

      if (uploadError) {
        throw new Error(uploadError.message);
      }

      const { data } = client.storage.from('auction-media').getPublicUrl(filePath);

      return {
        id: draft.id,
        auctionId,
        url: data.publicUrl,
        altText: draft.altText,
        isCover: draft.isCover || index === 0,
        sortOrder: index,
      };
    })
  );
};

export const listPublicAuctions = async () => {
  if (!supabase) {
    return listPublicAuctionsLocal();
  }

  const { data, error } = await supabase
    .from('auctions')
    .select(
      `
      id, host_id, slug, lot_number, title, category, description, status,
      starting_price, min_increment, starts_at, scheduled_end_at, effective_close_at,
      shipping_notes, created_at, updated_at,
      auction_images(id, auction_id, image_url, alt_text, is_cover, sort_order),
      bids(id, auction_id, bidder_id, amount, created_at, profiles!bids_bidder_id_fkey(public_alias)),
      auction_results(id, auction_id, host_id, winner_bid_id, winner_profile_id, winner_alias, winner_name, winner_email, winner_phone, final_amount, closed_at, notification_sent_at)
    `
    )
    .in('status', PUBLIC_STATUSES)
    .order('starts_at', { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []).map(toAuction);
};

export const listFeaturedAuctions = async (limit = 3) => {
  const auctions = await listPublicAuctions();
  return auctions.filter((auction) => auction.status !== 'ended').slice(0, limit);
};

export const getAuctionBySlug = async (slug: string) => {
  if (!supabase) {
    return getAuctionBySlugLocal(slug);
  }

  const { data, error } = await supabase
    .from('auctions')
    .select(
      `
      id, host_id, slug, lot_number, title, category, description, status,
      starting_price, min_increment, starts_at, scheduled_end_at, effective_close_at,
      shipping_notes, created_at, updated_at,
      auction_images(id, auction_id, image_url, alt_text, is_cover, sort_order),
      bids(id, auction_id, bidder_id, amount, created_at, profiles!bids_bidder_id_fkey(public_alias)),
      auction_results(id, auction_id, host_id, winner_bid_id, winner_profile_id, winner_alias, winner_name, winner_email, winner_phone, final_amount, closed_at, notification_sent_at)
    `
    )
    .eq('slug', slug)
    .single();

  if (error) {
    if (error.code === 'PGRST116') return null;
    throw new Error(error.message);
  }

  return toAuction(data);
};

export const listHostAuctions = async (host: Profile) => {
  if (!supabase) {
    return listHostAuctionsLocal(host.id);
  }

  const { data, error } = await supabase
    .from('auctions')
    .select(
      `
      id, host_id, slug, lot_number, title, category, description, status,
      starting_price, min_increment, starts_at, scheduled_end_at, effective_close_at,
      shipping_notes, created_at, updated_at,
      auction_images(id, auction_id, image_url, alt_text, is_cover, sort_order),
      bids(id, auction_id, bidder_id, amount, created_at, profiles!bids_bidder_id_fkey(public_alias)),
      auction_results(id, auction_id, host_id, winner_bid_id, winner_profile_id, winner_alias, winner_name, winner_email, winner_phone, final_amount, closed_at, notification_sent_at)
    `
    )
    .eq('host_id', host.id)
    .order('updated_at', { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []).map(toAuction);
};

export const getHostDashboardSummary = async (host: Profile): Promise<DashboardSummary> => {
  if (!supabase) {
    return getDashboardSummaryLocal(host.id);
  }

  const auctions = await listHostAuctions(host);
  return {
    liveCount: auctions.filter((auction) => auction.status === 'live').length,
    scheduledCount: auctions.filter((auction) => auction.status === 'scheduled').length,
    endedCount: auctions.filter((auction) => auction.status === 'ended').length,
    draftCount: auctions.filter((auction) => auction.status === 'draft').length,
    grossVolume: auctions.reduce((sum, auction) => sum + (auction.result?.finalAmount ?? 0), 0),
  };
};

export const getHostAuction = async (id: string) => {
  if (!supabase) {
    return getAuctionByIdLocal(id);
  }

  const { data, error } = await supabase
    .from('auctions')
    .select(
      `
      id, host_id, slug, lot_number, title, category, description, status,
      starting_price, min_increment, starts_at, scheduled_end_at, effective_close_at,
      shipping_notes, created_at, updated_at,
      auction_images(id, auction_id, image_url, alt_text, is_cover, sort_order),
      bids(id, auction_id, bidder_id, amount, created_at, profiles!bids_bidder_id_fkey(public_alias)),
      auction_results(id, auction_id, host_id, winner_bid_id, winner_profile_id, winner_alias, winner_name, winner_email, winner_phone, final_amount, closed_at, notification_sent_at)
    `
    )
    .eq('id', id)
    .single();

  if (error) {
    if (error.code === 'PGRST116') return null;
    throw new Error(error.message);
  }

  return toAuction(data);
};

export const getDefaultAuctionDraft = () => getDefaultAuctionFormValues();

export const saveAuction = async (host: Profile, input: SaveAuctionInput) => {
  if (!supabase) {
    return saveAuctionLocal(host, input);
  }

  const startsAt = new Date(input.startsAt).toISOString();
  const scheduledEndAt = deriveEndDate(startsAt, input.durationHours);
  const payload = {
    host_id: host.id,
    slug: slugify(input.title),
    lot_number: input.id ? undefined : `LOT-${String(Date.now()).slice(-3)}`,
    title: input.title.trim(),
    category: input.category,
    description: input.description.trim(),
    status: input.status,
    starting_price: input.startingPrice,
    min_increment: input.minIncrement,
    starts_at: startsAt,
    scheduled_end_at: scheduledEndAt,
    effective_close_at: scheduledEndAt,
    shipping_notes: input.shippingNotes.trim(),
  };

  const query = input.id
    ? supabase.from('auctions').update(payload).eq('id', input.id).select().single()
    : supabase.from('auctions').insert(payload).select().single();

  const { data, error } = await query;
  if (error) {
    throw new Error(error.message);
  }

  const auctionId = data.id as string;
  const imageRows = await uploadImageDrafts(auctionId, host, input.imageDrafts);

  const { error: deleteError } = await supabase.from('auction_images').delete().eq('auction_id', auctionId);
  if (deleteError) {
    throw new Error(deleteError.message);
  }

  const { error: imageError } = await supabase.from('auction_images').insert(
    imageRows.map((row) => ({
      id: row.id,
      auction_id: row.auctionId,
      image_url: row.url,
      alt_text: row.altText,
      is_cover: row.isCover,
      sort_order: row.sortOrder,
    }))
  );

  if (imageError) {
    throw new Error(imageError.message);
  }

  const nextAuction = await getHostAuction(auctionId);
  if (!nextAuction) {
    throw new Error('Auction saved but could not be reloaded.');
  }

  return nextAuction;
};

export const updateAuctionStatus = async (id: string, nextStatus: Auction['status']) => {
  if (!supabase) {
    return updateAuctionStatusLocal(id, nextStatus);
  }

  const patch =
    nextStatus === 'live'
      ? {
          status: nextStatus,
        }
      : {
          status: nextStatus,
        };

  const { error } = await supabase.from('auctions').update(patch).eq('id', id);
  if (error) {
    throw new Error(error.message);
  }

  return getHostAuction(id);
};

export const placeBid = async (auctionId: string, amount: number, bidder: Profile) => {
  if (!supabase) {
    return placeBidLocal(auctionId, bidder, amount);
  }

  const { error } = await supabase.rpc('place_bid', {
    auction_id_input: auctionId,
    bid_amount_input: amount,
  });

  if (error) {
    throw new Error(error.message);
  }

  const updated = await getHostAuction(auctionId);
  if (!updated) {
    throw new Error('Bid accepted but the refreshed auction could not be loaded.');
  }

  return updated;
};

export const getMyProfile = async () => {
  if (!supabase) {
    return getDemoSessionProfile();
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data, error } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle();
  if (error) {
    throw new Error(error.message);
  }

  if (!data) return null;

  return {
    id: data.id,
    email: data.email,
    fullName: data.full_name,
    phone: data.phone,
    publicAlias: data.public_alias,
    role: data.role,
    createdAt: data.created_at,
  } as Profile;
};

export const upsertMyProfile = async (profile: Omit<Profile, 'id' | 'createdAt'> & { id?: string }) => {
  if (!supabase) {
    return getDemoSessionProfile();
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error('You need to be signed in to complete your profile.');
  }

  const { data, error } = await supabase
    .from('profiles')
    .upsert(
      {
        id: profile.id ?? user.id,
        email: profile.email,
        full_name: profile.fullName,
        phone: profile.phone,
        public_alias: profile.publicAlias,
        role: profile.role,
      },
      { onConflict: 'id' }
    )
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return {
    id: data.id,
    email: data.email,
    fullName: data.full_name,
    phone: data.phone,
    publicAlias: data.public_alias,
    role: data.role,
    createdAt: data.created_at,
  } as Profile;
};

export const listPendingApprovals = async (): Promise<Auction[]> => {
  if (!supabase) {
    return listPendingApprovalsLocal();
  }

  const { data, error } = await supabase
    .from('auctions')
    .select(
      `
      id, host_id, slug, lot_number, title, category, description, status,
      starting_price, min_increment, starts_at, scheduled_end_at, effective_close_at,
      shipping_notes, created_at, updated_at,
      auction_images(id, auction_id, image_url, alt_text, is_cover, sort_order),
      bids(id, auction_id, bidder_id, amount, created_at, profiles!bids_bidder_id_fkey(public_alias)),
      auction_results(id, auction_id, host_id, winner_bid_id, winner_profile_id, winner_alias, winner_name, winner_email, winner_phone, final_amount, closed_at, notification_sent_at)
    `
    )
    .eq('status', 'pending_approval')
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []).map(toAuction);
};

export const hasLiveBackend = () => isSupabaseConfigured;
