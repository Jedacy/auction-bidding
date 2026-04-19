import { getStatusLabel } from '../lib/formatters';
import type { AuctionStatus } from '../types';

type StatusPillProps = {
  status: AuctionStatus;
};

export default function StatusPill({ status }: StatusPillProps) {
  const className =
    status === 'live'
      ? 'status-chip status-chip--success'
      : status === 'scheduled'
        ? 'status-chip status-chip--neutral'
        : status === 'ended'
          ? 'status-chip status-chip--dark'
          : status === 'draft' || status === 'pending_approval'
            ? 'status-chip status-chip--warning'
            : 'status-chip';

  return <span className={className}>{getStatusLabel(status)}</span>;
}
