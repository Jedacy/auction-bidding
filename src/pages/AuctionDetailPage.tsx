import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import BidSheet from '../components/BidSheet';
import StatusPill from '../components/StatusPill';
import SiteShell from '../components/layout/SiteShell';
import { useAuth } from '../context/AuthContext';
import { getAuctionBySlug, placeBid } from '../lib/api';
import { formatCurrency, formatDateTime, formatRelativeTime } from '../lib/formatters';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { Auction } from '../types';

export default function AuctionDetailPage() {
  const { slug } = useParams();
  const { profile } = useAuth();
  const [auction, setAuction] = useState<Auction | null>(null);
  const [activeImage, setActiveImage] = useState(0);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(Date.now());

  useEffect(() => {
    const interval = window.setInterval(() => setTick(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    let mounted = true;

    const loadAuction = async () => {
      if (!slug) return;
      setLoading(true);
      const nextAuction = await getAuctionBySlug(slug);
      if (mounted) {
        setAuction(nextAuction);
        setLoading(false);
      }
    };

    void loadAuction();

    const client = supabase;

    if (isSupabaseConfigured && client && slug) {
      const channel = client
        .channel(`auction-room-${slug}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'bids' }, () => {
          void loadAuction();
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'auctions' }, () => {
          void loadAuction();
        })
        .subscribe();

      return () => {
        mounted = false;
        void client.removeChannel(channel);
      };
    }

    return () => {
      mounted = false;
    };
  }, [slug]);

  const countdown = useMemo(() => {
    if (!auction) return 'Loading';
    const diff = new Date(auction.effectiveCloseAt).getTime() - tick;
    if (diff <= 0) return 'Closed';
    const minutes = Math.floor(diff / 60000);
    const seconds = Math.floor((diff % 60000) / 1000);
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    return hours > 0
      ? `${hours.toString().padStart(2, '0')}:${remainingMinutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
      : `${remainingMinutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }, [auction, tick]);

  if (loading) {
    return (
      <SiteShell>
        <div className="app-loading">Opening the bidding room...</div>
      </SiteShell>
    );
  }

  if (!auction) {
    return (
      <SiteShell>
        <div className="mx-auto max-w-4xl px-4 py-24 sm:px-6 lg:px-8">
          <div className="empty-state">
            That auction room could not be found. It may have closed, moved, or never gone public.
          </div>
        </div>
      </SiteShell>
    );
  }

  const handleBidSubmit = async (amount: number) => {
    if (!profile || profile.role !== 'bidder') {
      throw new Error('You need a bidder profile to place a live bid.');
    }

    const nextAuction = await placeBid(auction.id, amount, profile);
    setAuction(nextAuction);
  };

  const currentImage = auction.images[activeImage] ?? auction.images[0];

  return (
    <SiteShell>
      {/* Page hero — slim dark banner */}
      <section className="w-full" style={{ backgroundColor: 'var(--ink)' }}>
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          {/* Meta row */}
          <div className="flex flex-wrap items-center gap-3">
            <StatusPill status={auction.status} />
            <span className="text-[10px] uppercase tracking-[0.32em] text-white/45">{auction.lotNumber}</span>
            <span className="text-[10px] uppercase tracking-[0.32em] text-white/45">{auction.category}</span>
          </div>

          {/* Title */}
          <h1 className="mt-5 font-display text-5xl leading-[0.95] text-white md:text-6xl">{auction.title}</h1>

          {/* Live stats row */}
          <div className="mt-7 flex flex-wrap gap-6">
            <div>
              <p className="text-[10px] uppercase tracking-[0.26em] text-white/40">Current bid</p>
              <p className="mt-2 font-display text-3xl text-white">{formatCurrency(auction.currentBid)}</p>
            </div>
            <div
              className="w-px self-stretch"
              style={{ backgroundColor: 'rgba(255,255,255,0.10)' }}
              aria-hidden="true"
            />
            <div>
              <p className="text-[10px] uppercase tracking-[0.26em] text-white/40">
                {auction.status === 'ended' ? 'Closed' : 'Countdown'}
              </p>
              <p className="mt-2 font-display text-3xl text-white">
                {auction.status === 'ended' ? formatRelativeTime(auction.effectiveCloseAt) : countdown}
              </p>
            </div>
            <div
              className="w-px self-stretch"
              style={{ backgroundColor: 'rgba(255,255,255,0.10)' }}
              aria-hidden="true"
            />
            <div>
              <p className="text-[10px] uppercase tracking-[0.26em] text-white/40">Bids placed</p>
              <p className="mt-2 font-display text-3xl text-white">{auction.bidCount}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Back link */}
      <section className="mx-auto max-w-7xl px-4 pb-4 pt-8 sm:px-6 lg:px-8">
        <Link to="/auctions" className="button button--ghost">
          Back to catalogue
        </Link>
      </section>

      <section className="mx-auto grid max-w-7xl gap-10 px-4 pb-10 sm:px-6 lg:grid-cols-[1.15fr_0.85fr] lg:px-8">
        <div className="space-y-4">
          <div className="detail-image-shell">
            {currentImage ? <img src={currentImage.url} alt={currentImage.altText} className="detail-image-shell__image" /> : null}
          </div>
          <div className="grid grid-cols-3 gap-3">
            {auction.images.map((image, index) => (
              <button
                key={image.id}
                type="button"
                className={`thumbnail-button ${activeImage === index ? 'thumbnail-button--active' : ''}`}
                onClick={() => setActiveImage(index)}
              >
                <img src={image.url} alt={image.altText} className="h-24 w-full rounded-[1.1rem] object-cover" />
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-4xl border border-line bg-panel p-6 shadow-soft">
            <div className="flex flex-wrap items-center gap-3">
              <StatusPill status={auction.status} />
              <span className="text-xs uppercase tracking-[0.3em] text-muted">{auction.lotNumber}</span>
              <span className="text-xs uppercase tracking-[0.3em] text-muted">{auction.category}</span>
            </div>
            <h2 className="mt-4 font-display text-4xl text-ink">{auction.title}</h2>
            <p className="mt-4 text-base leading-8 text-muted">{auction.description}</p>

            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              <div className="detail-stat">
                <span className="detail-stat__label">Current bid</span>
                <span className="detail-stat__value">{formatCurrency(auction.currentBid)}</span>
              </div>
              <div className="detail-stat">
                <span className="detail-stat__label">Bid count</span>
                <span className="detail-stat__value">{auction.bidCount}</span>
              </div>
              <div className="detail-stat">
                <span className="detail-stat__label">{auction.status === 'ended' ? 'Closed' : 'Countdown'}</span>
                <span className="detail-stat__value">{auction.status === 'ended' ? formatRelativeTime(auction.effectiveCloseAt) : countdown}</span>
              </div>
            </div>

            <div className="mt-6 rounded-3xl border border-line bg-white/75 p-4">
              <p className="text-xs uppercase tracking-[0.26em] text-muted">Auction timing</p>
              <p className="mt-3 text-sm text-muted">Starts {formatDateTime(auction.startsAt)} • Scheduled close {formatDateTime(auction.scheduledEndAt)}</p>
              {auction.effectiveCloseAt !== auction.scheduledEndAt ? (
                <p className="mt-2 text-sm text-accent">
                  Anti-sniping protection has extended the live close to {formatDateTime(auction.effectiveCloseAt)}.
                </p>
              ) : null}
            </div>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                className="button button--primary"
                disabled={auction.status !== 'live'}
                onClick={() => setSheetOpen(true)}
              >
                {auction.status === 'live' ? 'Enter bidder flow' : 'Bidding closed'}
              </button>
              <Link to="/auth?redirect=/dashboard" className="button button--secondary">
                Host access
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="rounded-4xl border border-line bg-panel p-6 shadow-soft">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.26em] text-muted">Bid feed</p>
              <h2 className="mt-2 font-display text-3xl text-ink">Live room activity</h2>
            </div>
            <span className="status-chip status-chip--neutral">Aliases only</span>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {auction.bidFeed.map((bid) => (
              <div key={bid.id} className="flex items-center justify-between rounded-[1.35rem] border border-line bg-white/80 px-4 py-4">
                <div>
                  <p className="text-sm font-semibold text-ink">{bid.publicAlias}</p>
                  <p className="text-xs uppercase tracking-[0.22em] text-muted">{formatRelativeTime(bid.createdAt)}</p>
                </div>
                <p className="text-lg font-semibold text-ink">{formatCurrency(bid.amount)}</p>
              </div>
            ))}
            {!auction.bidFeed.length ? (
              <div className="empty-state col-span-full">
                No bids yet. The first valid bid will set the pace for this room.
              </div>
            ) : null}
          </div>
        </div>

        {auction.result ? (
          <div className="mt-6 rounded-4xl border border-line bg-accent-soft/60 p-6 shadow-soft">
            <p className="text-xs uppercase tracking-[0.26em] text-muted">Closed result</p>
            <h2 className="mt-3 font-display text-3xl text-ink">{auction.result.winnerAlias} won this lot.</h2>
            <p className="mt-3 text-base text-muted">Final accepted amount {formatCurrency(auction.result.finalAmount)}. Winner contact details remain visible only inside the host desk.</p>
          </div>
        ) : null}
      </section>

      <BidSheet auction={auction} isOpen={sheetOpen} onClose={() => setSheetOpen(false)} onBidSubmit={handleBidSubmit} />
    </SiteShell>
  );
}
