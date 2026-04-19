import { Link } from 'react-router-dom';
import { formatCompactCurrency, formatCountdown, formatRelativeTime } from '../lib/formatters';
import type { Auction } from '../types';
import StatusPill from './StatusPill';

type AuctionCardProps = {
  auction: Auction;
};

export default function AuctionCard({ auction }: AuctionCardProps) {
  const cover = auction.images.find((image) => image.isCover) ?? auction.images[0];

  return (
    <article className="auction-card">
      <div className="auction-card__image-shell">
        {cover ? (
          <img src={cover.url} alt={cover.altText} className="auction-card__image" />
        ) : (
          <div className="auction-card__image auction-card__image--empty" />
        )}
        {/* Bottom gradient for text legibility */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-24"
          style={{ background: 'linear-gradient(to top, rgba(17,19,27,0.5), transparent)' }}
          aria-hidden="true"
        />
        <div className="auction-card__overlay">
          <StatusPill status={auction.status} />
          <span className="text-xs uppercase tracking-[0.28em] text-white/80">
            {auction.status === 'ended'
              ? `Closed ${formatRelativeTime(auction.effectiveCloseAt)}`
              : formatCountdown(auction.effectiveCloseAt)}
          </span>
        </div>
      </div>

      <div className="space-y-4 p-5">
        <div className="space-y-2">
          <p className="text-xs uppercase tracking-[0.28em] text-muted">
            {auction.lotNumber} • {auction.category}
          </p>
          <h3 className="font-display text-3xl leading-none text-ink">{auction.title}</h3>
          {/* <p className="line-clamp-3 text-sm leading-7 text-muted">{auction.description}</p> */}
        </div>

        <div className="grid grid-cols-2 gap-4 rounded-[1.35rem] border border-line bg-white/70 p-4">
          <div>
            <p className="text-xs uppercase tracking-[0.24em] text-muted">Current bid</p>
            <p className="mt-2 text-lg font-semibold text-ink">{formatCompactCurrency(auction.currentBid)}</p>
          </div>
          <div>
            <p className="flex items-center gap-2 text-xs uppercase tracking-[0.24em] text-muted">
              {auction.status === 'live' ? (
                <span
                  className="inline-block h-2 w-2 animate-pulse rounded-full"
                  style={{ backgroundColor: 'var(--success)' }}
                  aria-hidden="true"
                />
              ) : null}
              Bid feed
            </p>
            <p className="mt-2 text-lg font-semibold text-ink">{auction.bidCount} placed</p>
          </div>
        </div>

        <Link
          to={`/auctions/${auction.slug}`}
          className="button button--secondary w-full justify-center transition-colors duration-200 hover:border-ink hover:bg-ink hover:text-panel"
        >
          {auction.status === 'ended' ? 'View result' : 'Enter bidding room'}
        </Link>
      </div>
    </article>
  );
}
