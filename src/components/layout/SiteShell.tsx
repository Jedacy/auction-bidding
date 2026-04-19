import type { ReactNode } from 'react';
import SiteFooter from './SiteFooter';
import SiteHeader from './SiteHeader';

type SiteShellProps = {
  children: ReactNode;
};

export default function SiteShell({ children }: SiteShellProps) {
  return (
    <div className="min-h-screen bg-background text-ink">
      <div className="page-aura page-aura--left" />
      <div className="page-aura page-aura--right" />
      <SiteHeader />
      <main>{children}</main>
      <SiteFooter />
    </div>
  );
}
