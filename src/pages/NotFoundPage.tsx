import { Link } from 'react-router-dom';
import SiteShell from '../components/layout/SiteShell';

export default function NotFoundPage() {
  return (
    <SiteShell>
      <section className="mx-auto flex min-h-[70dvh] max-w-4xl flex-col items-center justify-center px-4 py-24 text-center sm:px-6 lg:px-8">
        <p
          className="animate-pulse font-display text-[clamp(7rem,20vw,14rem)] leading-none"
          style={{ color: 'var(--accent)' }}
        >
          404
        </p>
        <h1 className="mt-4 font-display text-5xl text-ink">This room has gone dark.</h1>
        <p className="mx-auto mt-5 max-w-prose text-base leading-8 text-muted">
          The link may be stale, the lot may no longer be public, or the route was typed incorrectly. Check the catalogue for active and scheduled rooms.
        </p>
        <Link to="/auctions" className="button button--primary mt-10">
          Back to catalogue
        </Link>
      </section>
    </SiteShell>
  );
}
