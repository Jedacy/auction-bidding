import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import DashboardShell from '../../components/dashboard/DashboardShell';
import StatusPill from '../../components/StatusPill';
import { useAuth } from '../../context/AuthContext';
import { getHostAuction, updateAuctionStatus } from '../../lib/api';
import { formatCurrency, formatDateTime, formatRelativeTime } from '../../lib/formatters';
import type { Auction } from '../../types';

export default function DashboardAuctionDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { profile } = useAuth();
  const isAdmin = profile?.role === 'admin';
  const [auction, setAuction] = useState<Auction | null>(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!id) return;
    void (async () => {
      const nextAuction = await getHostAuction(id);
      setAuction(nextAuction);
    })();
  }, [id]);

  const handleStatusChange = async (nextStatus: Auction['status']) => {
    if (!auction) return;
    try {
      const nextAuction = await updateAuctionStatus(auction.id, nextStatus);
      setAuction(nextAuction);
      setMessage(`Auction moved to ${nextStatus}.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to change status.');
    }
  };

  if (!auction) {
    return (
      <DashboardShell eyebrow="Auction detail" title="Room unavailable">
        <div className="empty-state empty-state--dark">This auction could not be loaded.</div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell
      eyebrow={auction.lotNumber}
      title={auction.title}
      actions={
        <>
          <button type="button" className="button button--ghost-light" onClick={() => navigate(`/dashboard/auctions/${auction.id}/edit`)}>
            Edit
          </button>
          {isAdmin && auction.status === 'pending_approval' ? (
            <button type="button" className="button button--light" onClick={() => void handleStatusChange('scheduled')}>
              Approve &amp; schedule
            </button>
          ) : null}
          {isAdmin && auction.status !== 'live' && auction.status !== 'ended' && auction.status !== 'pending_approval' ? (
            <button type="button" className="button button--light" onClick={() => void handleStatusChange('live')}>
              Go live
            </button>
          ) : null}
          {isAdmin && auction.status === 'live' ? (
            <button type="button" className="button button--light" onClick={() => void handleStatusChange('ended')}>
              Close auction
            </button>
          ) : null}
        </>
      }
    >
      <div className="grid gap-6 xl:grid-cols-[1fr_0.82fr]">
        <div className="space-y-6">
          <div className="rounded-[2rem] border border-white/10 bg-white/5 p-6">
            <div className="flex flex-wrap items-center gap-3">
              <StatusPill status={auction.status} />
              <span className="text-xs uppercase tracking-[0.24em] text-white/45">{auction.category}</span>
            </div>
            <p className="mt-4 max-w-3xl text-sm leading-7 text-white/70">{auction.description}</p>

            <div className="mt-6 grid gap-4 md:grid-cols-3">
              <div className="dashboard-stat">
                <span className="dashboard-stat__label">Current bid</span>
                <span className="dashboard-stat__value">{formatCurrency(auction.currentBid)}</span>
              </div>
              <div className="dashboard-stat">
                <span className="dashboard-stat__label">Bid count</span>
                <span className="dashboard-stat__value">{auction.bidCount}</span>
              </div>
              <div className="dashboard-stat">
                <span className="dashboard-stat__label">Closes</span>
                <span className="dashboard-stat__value">{formatRelativeTime(auction.effectiveCloseAt)}</span>
              </div>
            </div>

            <div className="mt-6 rounded-[1.5rem] border border-white/10 bg-black/15 p-4 text-sm text-white/70">
              Starts {formatDateTime(auction.startsAt)} • Scheduled end {formatDateTime(auction.scheduledEndAt)} • Effective close {formatDateTime(auction.effectiveCloseAt)}
            </div>
          </div>

          <div className="rounded-[2rem] border border-white/10 bg-white/5 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.28em] text-white/45">Bidding activity</p>
                <h2 className="mt-2 font-display text-3xl text-white">Room feed</h2>
              </div>
              <Link to={`/auctions/${auction.slug}`} className="button button--ghost-light">
                Open public room
              </Link>
            </div>

            <div className="mt-6 space-y-3">
              {auction.bidFeed.map((bid) => (
                <div key={bid.id} className="dashboard-row">
                  <div>
                    <p className="font-semibold text-white">{bid.publicAlias}</p>
                    <p className="mt-1 text-xs uppercase tracking-[0.22em] text-white/45">{formatDateTime(bid.createdAt)}</p>
                  </div>
                  <p className="text-lg font-semibold text-white">{formatCurrency(bid.amount)}</p>
                </div>
              ))}
              {!auction.bidFeed.length ? <div className="empty-state empty-state--dark">No bids have landed in this room yet.</div> : null}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-[2rem] border border-white/10 bg-white/5 p-6">
            <p className="text-xs uppercase tracking-[0.28em] text-white/45">Winner handoff</p>
            {auction.result ? (
              <div className="mt-4 space-y-3 text-sm text-white/70">
                <p className="text-white">Winning alias: {auction.result.winnerAlias}</p>
                <p>Real name: {auction.result.winnerName}</p>
                <p>Email: {auction.result.winnerEmail}</p>
                <p>Phone: {auction.result.winnerPhone}</p>
                <p>Final amount: {formatCurrency(auction.result.finalAmount)}</p>
                <p>Closed: {formatDateTime(auction.result.closedAt)}</p>
              </div>
            ) : (
              <div className="empty-state empty-state--dark mt-4">Winner details appear here immediately after the room closes.</div>
            )}
          </div>

          <div className="rounded-[2rem] border border-white/10 bg-white/5 p-6">
            <p className="text-xs uppercase tracking-[0.28em] text-white/45">Gallery</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {auction.images.map((image) => (
                <img key={image.id} src={image.url} alt={image.altText} className="h-40 w-full rounded-[1.25rem] object-cover" />
              ))}
            </div>
          </div>
        </div>
      </div>

      {message ? <div className="notice-panel notice-panel--dark mt-6">{message}</div> : null}
    </DashboardShell>
  );
}
