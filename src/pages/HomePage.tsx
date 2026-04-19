import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AuctionCard from '../components/AuctionCard';
import ListItemModal from '../components/ListItemModal';
import SiteShell from '../components/layout/SiteShell';
import { listFeaturedAuctions, listPublicAuctions } from '../lib/api';
import { formatCompactCurrency } from '../lib/formatters';
import type { Auction } from '../types';

export default function HomePage() {
  const [featured, setFeatured] = useState<Auction[]>([]);
  const [allAuctions, setAllAuctions] = useState<Auction[]>([]);
  const [listModalOpen, setListModalOpen] = useState(false);

  useEffect(() => {
    void (async () => {
      const [featuredLots, auctions] = await Promise.all([listFeaturedAuctions(), listPublicAuctions()]);
      setFeatured(featuredLots);
      setAllAuctions(auctions);
    })();
  }, []);

  const liveAuctions = allAuctions.filter((auction) => auction.status === 'live').length;
  const upcomingAuctions = allAuctions.filter((auction) => auction.status === 'scheduled').length;
  const realized = allAuctions.reduce((sum, auction) => sum + (auction.result?.finalAmount ?? 0), 0);

  return (
    <SiteShell>
      {/* Hero */}
      <section className="mx-auto grid max-w-7xl gap-10 px-4 pb-16 pt-14 sm:px-6 lg:grid-cols-[1.15fr_0.85fr] lg:px-8 lg:pt-20">
        <div className="space-y-8">
          <div className="space-y-6">
            <p className="text-xs uppercase tracking-[0.34em] text-muted">Editorial live auctions for serious collectors</p>
            <h1 className="hero-title">
              A calmer, sharper way to
              <span
                className="hero-title__accent"
                style={{
                  background: 'linear-gradient(135deg, #b85c38, #2f6b56)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text',
                }}
              >
                {' '}launch auctions live.
              </span>
            </h1>
            <p className="max-w-2xl text-lg leading-8 text-muted">
              Hosts schedule lots, publish images, and receive clean winner handoff. Bidders register once, receive a private alias, and join live rooms without the usual chaos.
            </p>
          </div>

          <div className="flex flex-col gap-4 sm:flex-row">
            <Link to="/auctions" className="button button--primary">
              Explore live rooms
            </Link>
            <Link to="/dashboard" className="button button--secondary">
              Open host desk
            </Link>
          </div>

          

          
        </div>

        <div className="">
          <div className="hero-panel__image-shell">
            <img
              src="https://images.unsplash.com/photo-1518998053901-5348d3961a04?auto=format&fit=crop&w=1200&q=80"
              alt="Curated objects prepared for auction"
              className="hero-panel__image"
            />
          </div>
        </div>
        {/* List item CTA strip */}
          <div
            className="flex flex-col gap-4 rounded-3xl border px-5 py-5 sm:flex-row sm:items-center sm:justify-between"
            style={{ borderColor: 'rgba(184,92,56,0.22)', backgroundColor: 'var(--accent-soft)' }}
          >
            <div>
              <p className="text-sm font-semibold text-ink">Got something worth bidding on?</p>
              <p className="mt-1 text-xs leading-6 text-muted">Submit your item for review and we'll get it in front of the right audience.</p>
            </div>
            <button
              type="button"
              className="button button--primary shrink-0"
              onClick={() => setListModalOpen(true)}
            >
              Submit your item
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                <path d="M2 7h10M8 3l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="metric-panel">
              <span className="metric-panel__eyebrow flex items-center gap-2">
                <span
                  className="inline-block h-2 w-2 animate-pulse rounded-full"
                  style={{ backgroundColor: 'var(--success)' }}
                  aria-hidden="true"
                />
                Live now
              </span>
              <span className="metric-panel__value">{liveAuctions}</span>
            </div>
            <div className="metric-panel">
              <span className="metric-panel__eyebrow">Scheduled</span>
              <span className="metric-panel__value">{upcomingAuctions}</span>
            </div>
            <div className="metric-panel">
              <span className="metric-panel__eyebrow">Volume</span>
              <span className="metric-panel__value">{formatCompactCurrency(realized || 19400)}</span>
            </div>
          </div>
      </section>


      {/* How it works */}
      <section className="w-full py-24 mb-16" style={{ backgroundColor: '#2c1a0e' }}>
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="w-full text-center mb-8 text-xs uppercase tracking-[0.32em] text-white/40">How it works</p>
          <div className="grid gap-6 md:grid-cols-3">
            <div className="rounded-[1.75rem] border border-white/15 bg-white/8 p-6 backdrop-blur-md">
              <p className="text-xs uppercase tracking-[0.28em] text-white/50">For bidders</p>
              <p className="mt-3 text-sm leading-7 text-white/70">Register once, receive a generated alias, and place bids inside a live feed that updates without refresh. Your real identity stays private until a transaction is confirmed.</p>
            </div>
            <div className="rounded-[1.75rem] border border-white/15 bg-white/8 p-6 backdrop-blur-md">
              <p className="text-xs uppercase tracking-[0.28em] text-white/50">For hosts</p>
              <p className="mt-3 text-sm leading-7 text-white/70">Create lots, upload image sequences, schedule opening times, and receive the winner's real contact details the moment the room closes. No chasing, no confusion.</p>
            </div>
            <div className="rounded-[1.75rem] border border-white/15 bg-white/8 p-6 backdrop-blur-md">
              <p className="text-xs uppercase tracking-[0.28em] text-white/50">For the admin</p>
              <p className="mt-3 text-sm leading-7 text-white/70">Submissions are reviewed and approved before going live. The winning bidder's details are sent directly to the host the moment a room closes — clean, automatic, no manual steps.</p>
            </div>
          </div>
        </div>
      </section>
      {/* Featured lots */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="section-heading">
          <div>
            <p className="section-heading__eyebrow">Featured lots</p>
            <h2 className="section-heading__title">Rooms with movement, not just listings</h2>
          </div>
          <Link to="/auctions" className="button button--ghost">
            View all auctions
          </Link>
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          {featured.map((auction) => (
            <AuctionCard key={auction.id} auction={auction} />
          ))}
        </div>
      </section>

      {listModalOpen ? <ListItemModal onClose={() => setListModalOpen(false)} /> : null}
    </SiteShell>
  );
}
