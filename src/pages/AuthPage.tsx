import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import SiteShell from '../components/layout/SiteShell';
import FormField from '../components/forms/FormField';
import { useAuth } from '../context/AuthContext';

export default function AuthPage() {
  const { profile, requestRoleAccess, loading, isDemoMode } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect') ?? '/auctions';
  const [bidderEmail, setBidderEmail] = useState('');
  const [hostEmail, setHostEmail] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!loading && profile) {
      navigate(redirect, { replace: true });
    }
  }, [loading, navigate, profile, redirect]);

  const requestAccess = async (email: string, role: 'bidder' | 'host') => {
    try {
      const nextMessage = await requestRoleAccess({ email, role, redirectTo: redirect });
      setMessage(nextMessage);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to send access link.');
    }
  };

  return (
    <SiteShell>
      {/* Page hero */}
      <section className="w-full border-b border-line/60" style={{ backgroundColor: 'var(--panel)' }}>
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
          <p className="text-[10px] uppercase tracking-[0.36em] text-muted">Marketplace access</p>
          <h1 className="mt-4 font-display text-6xl leading-[0.95] text-ink md:text-7xl">
            Access the marketplace
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-8 text-muted">
            Bidders and hosts use the same email-based entry. 
            {/* In live mode we verify through Supabase — no password required. In demo mode this page signs into seeded local profiles immediately. */}
          </p>
          {/* {isDemoMode ? (
            <div className="notice-panel mt-6 max-w-xl">
              Demo host email: <strong>host@goldcoastauctions.com</strong>
            </div>
          ) : null} */}
        </div>
      </section>

      {/* Sign-in cards */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Bidder card */}
          <div className="rounded-4xl border border-line bg-white/80 p-6 shadow-soft lg:p-8">
            <p className="text-xs uppercase tracking-[0.28em] text-muted">Returning bidder</p>
            <h2 className="mt-3 font-display text-4xl text-ink">Re-enter your bidder profile</h2>
            <p className="mt-3 text-sm leading-7 text-muted">
              Your alias and bid history are stored against your email. Enter it below to receive a sign-in link.
            </p>
            <div className="mt-6 space-y-4">
              <FormField label="Bidder email">
                <input
                  className="input-field"
                  type="email"
                  value={bidderEmail}
                  onChange={(event) => setBidderEmail(event.target.value)}
                />
              </FormField>
              <button
                type="button"
                className="button button--primary w-full justify-center"
                onClick={() => void requestAccess(bidderEmail, 'bidder')}
              >
                Send bidder link
              </button>
            </div>
          </div>

          {/* Host card */}
          <div className="rounded-4xl border border-line bg-panel p-6 shadow-soft lg:p-8">
            <p className="text-xs uppercase tracking-[0.28em] text-muted">Host or admin</p>
            <h2 className="mt-3 font-display text-4xl text-ink">Open the host desk</h2>
            <p className="mt-3 text-sm leading-7 text-muted">
              Manage your lots, review submissions, and receive winner handoffs from a private dashboard built for hosts.
            </p>
            <div className="mt-6 space-y-4">
              <FormField label="Host email">
                <input
                  className="input-field"
                  type="email"
                  value={hostEmail}
                  onChange={(event) => setHostEmail(event.target.value)}
                />
              </FormField>
              <button
                type="button"
                className="button button--secondary w-full justify-center"
                onClick={() => void requestAccess(hostEmail, 'host')}
              >
                Continue as host
              </button>
            </div>
          </div>
        </div>

        {message ? <div className="notice-panel mt-6">{message}</div> : null}
      </section>
    </SiteShell>
  );
}
