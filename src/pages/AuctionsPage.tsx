import { useEffect, useMemo, useState } from 'react';
import AuctionCard from '../components/AuctionCard';
import SiteShell from '../components/layout/SiteShell';
import { listPublicAuctions } from '../lib/api';
import { auctionCategories, type Auction } from '../types';

export default function AuctionsPage() {
  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [category, setCategory] = useState<string>('All');
  const [status, setStatus] = useState<string>('All');

  useEffect(() => {
    void (async () => {
      const nextAuctions = await listPublicAuctions();
      setAuctions(nextAuctions);
    })();
  }, []);

  const filtered = useMemo(
    () =>
      auctions.filter((auction) => {
        const categoryMatch = category === 'All' || auction.category === category;
        const statusMatch = status === 'All' || auction.status === status;
        return categoryMatch && statusMatch;
      }),
    [auctions, category, status]
  );

  const liveCount = auctions.filter((a) => a.status === 'live').length;
  const totalCount = auctions.length;

  return (
    <SiteShell>
      {/* Full-width catalogue hero */}
      <section className="w-full" style={{ backgroundColor: 'var(--ink)' }}>
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <p className="text-[10px] uppercase tracking-[0.36em] text-white/40">Gold Coast Auctions</p>
          <h1 className="mt-4 font-display text-6xl leading-[0.95] text-white md:text-7xl">The Catalogue</h1>
          <p className="mt-5 max-w-2xl text-base leading-8 text-white/55">
            Browse live, scheduled, and recently closed lots. Open any room to view its gallery, countdown, bid feed, and bidder onboarding flow.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            {liveCount > 0 ? (
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/8 px-4 py-2 text-xs font-semibold uppercase tracking-[0.22em] text-white/80">
                <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-green-400" aria-hidden="true" />
                {liveCount} live {liveCount === 1 ? 'room' : 'rooms'}
              </span>
            ) : null}
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs font-semibold uppercase tracking-[0.22em] text-white/55">
              {totalCount} lots in catalogue
            </span>
          </div>
        </div>
      </section>

      {/* Filter panel */}
      <section className="mx-auto max-w-7xl px-4 pb-10 pt-10 sm:px-6 lg:px-8">
        {/* <div className="rounded-[2rem] border border-line bg-panel p-6 shadow-soft lg:p-8"> */}
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <p className="text-xs uppercase tracking-[0.32em] text-muted">Filter results</p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <select className="input-field min-w-[180px]" value={category} onChange={(event) => setCategory(event.target.value)}>
                <option value="All">All categories</option>
                {auctionCategories.map((entry) => (
                  <option key={entry} value={entry}>
                    {entry}
                  </option>
                ))}
              </select>
              <select className="input-field min-w-[180px]" value={status} onChange={(event) => setStatus(event.target.value)}>
                <option value="All">All statuses</option>
                <option value="scheduled">Scheduled</option>
                <option value="live">Live</option>
                <option value="ended">Ended</option>
              </select>
            </div>
          </div>
        {/* </div> */}
      </section>

      {/* Grid */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-3">
          {filtered.map((auction) => (
            <AuctionCard key={auction.id} auction={auction} />
          ))}
        </div>
        {!filtered.length ? <div className="empty-state mt-8">No auctions match this filter yet. Try widening the room.</div> : null}
      </section>
    </SiteShell>
  );
}
