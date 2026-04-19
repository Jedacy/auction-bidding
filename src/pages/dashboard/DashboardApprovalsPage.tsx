import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import DashboardShell from '../../components/dashboard/DashboardShell';
import StatusPill from '../../components/StatusPill';
import { listPendingApprovals, updateAuctionStatus } from '../../lib/api';
import { formatCurrency, formatDateTime } from '../../lib/formatters';
import type { Auction } from '../../types';

export default function DashboardApprovalsPage() {
  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionMessage, setActionMessage] = useState<{ id: string; text: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const reload = async () => {
    setLoading(true);
    const next = await listPendingApprovals();
    setAuctions(next);
    setLoading(false);
  };

  useEffect(() => {
    void reload();
  }, []);

  const handleApprove = async (auction: Auction) => {
    setBusy(auction.id);
    try {
      await updateAuctionStatus(auction.id, 'scheduled');
      setActionMessage({ id: auction.id, text: 'Approved — scheduled for its listed start time.' });
      setAuctions((prev) => prev.filter((a) => a.id !== auction.id));
    } catch {
      setActionMessage({ id: auction.id, text: 'Unable to approve. Please try again.' });
    } finally {
      setBusy(null);
    }
  };

  const handleReject = async (auction: Auction) => {
    setBusy(auction.id);
    try {
      await updateAuctionStatus(auction.id, 'cancelled');
      setActionMessage({ id: auction.id, text: 'Rejected — lot returned to cancelled state.' });
      setAuctions((prev) => prev.filter((a) => a.id !== auction.id));
    } catch {
      setActionMessage({ id: auction.id, text: 'Unable to reject. Please try again.' });
    } finally {
      setBusy(null);
    }
  };

  return (
    <DashboardShell
      eyebrow="Administration"
      title="Submission approvals"
      actions={
        <button type="button" className="button button--ghost-light" onClick={() => void reload()}>
          Refresh
        </button>
      }
    >
      {/* Summary strip */}
      <div className="mb-8 flex flex-wrap items-center gap-4 rounded-[1.75rem] border border-white/10 bg-white/5 px-6 py-5">
        <div>
          <p className="text-[10px] uppercase tracking-[0.28em] text-white/40">Awaiting review</p>
          <p className="mt-1 font-display text-4xl text-white">{loading ? '—' : auctions.length}</p>
        </div>
        <div className="mx-4 h-10 w-px bg-white/10" aria-hidden="true" />
        <p className="text-sm leading-7 text-white/50 max-w-lg">
          Review each submission below. Approving a lot schedules it immediately for its listed start time. Rejected lots are marked cancelled and returned to the submitter.
        </p>
      </div>

      {actionMessage ? (
        <div className="notice-panel notice-panel--dark mb-6">{actionMessage.text}</div>
      ) : null}

      {loading ? (
        <div className="empty-state empty-state--dark">Loading submissions…</div>
      ) : auctions.length === 0 ? (
        <div className="empty-state empty-state--dark">
          No submissions awaiting approval. New lots submitted for review will appear here.
        </div>
      ) : (
        <div className="overflow-hidden rounded-[1.75rem] border border-white/10">
          {/* Table header */}
          <div className="hidden grid-cols-[2fr_1fr_1fr_1fr_1fr_auto] gap-4 border-b border-white/10 bg-white/5 px-6 py-3 text-[10px] uppercase tracking-[0.28em] text-white/40 lg:grid">
            <span>Lot / Title</span>
            <span>Category</span>
            <span>Starting price</span>
            <span>Submitted</span>
            <span>Status</span>
            <span>Actions</span>
          </div>

          {/* Rows */}
          <div className="divide-y divide-white/8">
            {auctions.map((auction) => (
              <div
                key={auction.id}
                className="grid grid-cols-1 gap-4 px-6 py-5 transition-colors duration-150 hover:bg-white/[0.03] lg:grid-cols-[2fr_1fr_1fr_1fr_1fr_auto] lg:items-center"
              >
                {/* Title */}
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] uppercase tracking-[0.24em] text-white/35">{auction.lotNumber}</span>
                  </div>
                  <Link
                    to={`/dashboard/auctions/${auction.id}`}
                    className="mt-1 block truncate font-semibold text-white hover:text-white/80"
                  >
                    {auction.title}
                  </Link>
                  {auction.images[0] ? (
                    <img
                      src={auction.images[0].url}
                      alt={auction.title}
                      className="mt-3 h-16 w-24 rounded-xl object-cover lg:hidden"
                    />
                  ) : null}
                </div>

                {/* Category */}
                <div>
                  <span className="text-[10px] uppercase tracking-[0.22em] text-white/40 lg:hidden">Category — </span>
                  <span className="text-sm text-white/70">{auction.category}</span>
                </div>

                {/* Starting price */}
                <div>
                  <span className="text-[10px] uppercase tracking-[0.22em] text-white/40 lg:hidden">Starting — </span>
                  <span className="text-sm font-semibold text-white">{formatCurrency(auction.startingPrice)}</span>
                </div>

                {/* Submitted */}
                <div>
                  <span className="text-[10px] uppercase tracking-[0.22em] text-white/40 lg:hidden">Submitted — </span>
                  <span className="text-sm text-white/55">{formatDateTime(auction.createdAt)}</span>
                </div>

                {/* Status */}
                <div>
                  <StatusPill status={auction.status} />
                </div>

                {/* Actions */}
                <div className="flex flex-wrap gap-2 lg:flex-col xl:flex-row">
                  <button
                    type="button"
                    className="button button--light flex-1 justify-center lg:flex-none"
                    disabled={busy === auction.id}
                    onClick={() => void handleApprove(auction)}
                  >
                    {busy === auction.id ? '…' : 'Approve'}
                  </button>
                  <button
                    type="button"
                    className="button button--ghost-light flex-1 justify-center lg:flex-none"
                    disabled={busy === auction.id}
                    onClick={() => void handleReject(auction)}
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
