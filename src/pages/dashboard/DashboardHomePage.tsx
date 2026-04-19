import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AuctionCard from '../../components/AuctionCard';
import DashboardShell from '../../components/dashboard/DashboardShell';
import StatusPill from '../../components/StatusPill';
import { useAuth } from '../../context/AuthContext';
import { getHostDashboardSummary, listHostAuctions } from '../../lib/api';
import { formatCompactCurrency, formatDateTime } from '../../lib/formatters';
import type { Auction, DashboardSummary } from '../../types';

const emptySummary: DashboardSummary = {
  liveCount: 0,
  scheduledCount: 0,
  endedCount: 0,
  draftCount: 0,
  grossVolume: 0,
};

export default function DashboardHomePage() {
  const { profile } = useAuth();
  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [summary, setSummary] = useState<DashboardSummary>(emptySummary);

  useEffect(() => {
    if (!profile) return;
    void (async () => {
      const [hostAuctions, nextSummary] = await Promise.all([listHostAuctions(profile), getHostDashboardSummary(profile)]);
      setAuctions(hostAuctions);
      setSummary(nextSummary);
    })();
  }, [profile]);

  return (
    <DashboardShell
      eyebrow="Auction operations"
      title="Host desk overview"
      actions={
        <Link to="/dashboard/auctions/new" className="button button--light">
          Create new auction
        </Link>
      }
    >
      {/* Welcome hero panel */}
      <div className="mb-8 rounded-4xl border border-white/10 bg-linear-to-br from-white/[0.07] to-white/2 p-6 lg:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-[10px] uppercase tracking-[0.34em] text-white/40">
              {new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
            <h2 className="mt-3 font-display text-4xl text-white">
              Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'},{' '}
              {profile?.fullName?.split(' ')[0] ?? 'host'}.
            </h2>
            <p className="mt-2 text-sm text-white/50">
              {profile?.role === 'admin' ? 'Administrator' : 'Auction host'} · {profile?.publicAlias}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/dashboard/auctions/new" className="button button--light">
              Create new lot
            </Link>
            <Link to="/auctions" className="button button--ghost-light">
              View public catalogue
            </Link>
          </div>
        </div>
        <div className="mt-6 grid gap-3 border-t border-white/8 pt-6 sm:grid-cols-3">
          <div>
            <p className="text-[10px] uppercase tracking-[0.26em] text-white/35">Live rooms</p>
            <p className="mt-2 font-display text-3xl text-white">{summary.liveCount}</p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-[0.26em] text-white/35">Scheduled</p>
            <p className="mt-2 font-display text-3xl text-white">{summary.scheduledCount}</p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-[0.26em] text-white/35">Closed volume</p>
            <p className="mt-2 font-display text-3xl text-white">{formatCompactCurrency(summary.grossVolume)}</p>
          </div>
        </div>
      </div>

      {profile?.role === 'admin' && auctions.some((a) => a.status === 'pending_approval') ? (
        <div className="mb-8 rounded-[2rem] border border-warning/30 bg-warning/8 p-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.28em] text-warning/80">Awaiting approval</p>
              <h2 className="mt-2 font-display text-2xl text-white">
                {auctions.filter((a) => a.status === 'pending_approval').length} pending{' '}
                {auctions.filter((a) => a.status === 'pending_approval').length === 1 ? 'submission' : 'submissions'}
              </h2>
            </div>
          </div>
          <div className="mt-4 space-y-3">
            {auctions
              .filter((a) => a.status === 'pending_approval')
              .map((auction) => (
                <Link
                  key={auction.id}
                  to={`/dashboard/auctions/${auction.id}`}
                  className="dashboard-row"
                >
                  <div>
                    <div className="flex items-center gap-3">
                      <StatusPill status={auction.status} />
                      <span className="text-xs uppercase tracking-[0.24em] text-white/45">{auction.lotNumber}</span>
                    </div>
                    <p className="mt-2 text-base font-semibold text-white">{auction.title}</p>
                    <p className="mt-1 text-sm text-white/55">{auction.category}</p>
                  </div>
                  <span className="text-xs uppercase tracking-[0.22em] text-warning/70">Review →</span>
                </Link>
              ))}
          </div>
        </div>
      ) : null}

      <div className="grid gap-4 md:grid-cols-4">
        <div className="dashboard-stat">
          <span className="dashboard-stat__label">Live rooms</span>
          <span className="dashboard-stat__value">{summary.liveCount}</span>
        </div>
        <div className="dashboard-stat">
          <span className="dashboard-stat__label">Scheduled</span>
          <span className="dashboard-stat__value">{summary.scheduledCount}</span>
        </div>
        <div className="dashboard-stat">
          <span className="dashboard-stat__label">Drafts</span>
          <span className="dashboard-stat__value">{summary.draftCount}</span>
        </div>
        <div className="dashboard-stat">
          <span className="dashboard-stat__label">Closed volume</span>
          <span className="dashboard-stat__value">{formatCompactCurrency(summary.grossVolume)}</span>
        </div>
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <div className="rounded-4xl border border-white/10 bg-white/5 p-5">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.28em] text-white/45">Your rooms</p>
              <h2 className="mt-2 font-display text-3xl text-white">Catalogue control</h2>
            </div>
            <Link to="/dashboard/auctions/new" className="button button--ghost-light">
              Add lot
            </Link>
          </div>

          <div className="mt-6 space-y-4">
            {auctions.map((auction) => (
              <Link key={auction.id} to={`/dashboard/auctions/${auction.id}`} className="dashboard-row">
                <div>
                  <div className="flex items-center gap-3">
                    <StatusPill status={auction.status} />
                    <span className="text-xs uppercase tracking-[0.24em] text-white/45">{auction.lotNumber}</span>
                  </div>
                  <p className="mt-3 text-lg font-semibold text-white">{auction.title}</p>
                  <p className="mt-1 text-sm text-white/65">{auction.category} • Starts {formatDateTime(auction.startsAt)}</p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-semibold text-white">{formatCompactCurrency(auction.currentBid)}</p>
                  <p className="mt-1 text-xs uppercase tracking-[0.24em] text-white/45">{auction.bidCount} bids</p>
                </div>
              </Link>
            ))}
            {!auctions.length ? <div className="empty-state empty-state--dark">No auctions created yet. Start with your first lot.</div> : null}
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-4xl border border-white/10 bg-white/5 p-5">
            <p className="text-xs uppercase tracking-[0.28em] text-white/45">Live snapshot</p>
            <h2 className="mt-2 font-display text-3xl text-white">What bidders see</h2>
            <div className="mt-6">
              {auctions[0] ? <AuctionCard auction={auctions[0]} /> : <div className="empty-state empty-state--dark">A public preview will appear here after your first saved lot.</div>}
            </div>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
