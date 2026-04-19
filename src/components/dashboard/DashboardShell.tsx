import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

type DashboardShellProps = {
  title: string;
  eyebrow: string;
  actions?: ReactNode;
  children: ReactNode;
};

export default function DashboardShell({ title, eyebrow, actions, children }: DashboardShellProps) {
  const { profile } = useAuth();

  return (
    <div className="min-h-screen bg-dashboard">
      <div className="w-full">
        <div className="dashboard-frame" style={{ borderRadius: 0, border: 'none' }}>
          <aside className="dashboard-sidebar">
            <Link to="/" className="flex items-center gap-3">
              <span className="brand-mark__kicker text-white/50">Host desk</span>
              <span className="font-display text-lg leading-none text-white">Gold Coast Auctions</span>
            </Link>

            <div className="space-y-2 pt-6">
              <NavLink to="/dashboard" end className="dashboard-nav-link">
                Overview
              </NavLink>
              <NavLink to="/dashboard/auctions/new" className="dashboard-nav-link">
                New auction
              </NavLink>
              {profile?.role === 'admin' ? (
                <NavLink to="/dashboard/approvals" className="dashboard-nav-link">
                  Approvals
                </NavLink>
              ) : null}
              <Link to="/auctions" className="dashboard-nav-link">
                Public catalogue
              </Link>
            </div>

            <div className="mt-auto rounded-[1.5rem] border border-white/10 bg-white/5 p-4 text-sm text-white/70">
              <p className="font-semibold text-white">{profile?.fullName}</p>
              <p className="mt-1">{profile?.email}</p>
              <p className="mt-3 text-xs uppercase tracking-[0.24em] text-white/50">{profile?.role}</p>
            </div>
          </aside>

          <section className="dashboard-content">
            <div className="flex flex-col gap-4 border-b border-white/10 px-6 py-6 sm:flex-row sm:items-end sm:justify-between">
              <div className="space-y-2">
                <p className="text-xs uppercase tracking-[0.3em] text-white/45">{eyebrow}</p>
                <h1 className="font-display text-4xl text-white">{title}</h1>
              </div>
              {actions ? <div className="flex flex-wrap gap-3">{actions}</div> : null}
            </div>
            <div className="px-6 py-6">{children}</div>
          </section>
        </div>
      </div>
    </div>
  );
}
