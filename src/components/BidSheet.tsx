import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { formatCurrency } from '../lib/formatters';
import type { Auction, BidderRegistrationInput } from '../types';
import FormField from './forms/FormField';

type BidSheetProps = {
  auction: Auction;
  isOpen: boolean;
  onClose: () => void;
  onBidSubmit: (amount: number) => Promise<void>;
};

export default function BidSheet({ auction, isOpen, onClose, onBidSubmit }: BidSheetProps) {
  const { profile, registerBidder } = useAuth();
  const minimumBid = auction.currentBid + auction.minIncrement;
  const [bidAmount, setBidAmount] = useState(String(minimumBid));
  const [registration, setRegistration] = useState<BidderRegistrationInput>({
    fullName: '',
    email: '',
    phone: '',
  });
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setBidAmount(String(auction.currentBid + auction.minIncrement));
  }, [auction.currentBid, auction.minIncrement]);

  if (!isOpen) return null;

  const handleRegister = async () => {
    try {
      setSubmitting(true);
      const nextMessage = await registerBidder(registration, `/auctions/${auction.slug}`);
      setMessage(nextMessage);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to start registration.');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePlaceBid = async () => {
    try {
      setSubmitting(true);
      setMessage('');
      await onBidSubmit(Number(bidAmount));
      setMessage('Bid accepted. The room has refreshed with your latest offer.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to place that bid.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="sheet-backdrop" onClick={(event) => (event.target === event.currentTarget ? onClose() : null)}>
      <section className={`sheet ${profile?.role === 'bidder' ? 'sheet--compact' : 'sheet--tall'}`}>
        <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-5">
          <div className="space-y-1">
            <p className="text-xs uppercase tracking-[0.28em] text-muted">Live bidder flow</p>
            <h2 className="font-display text-3xl text-ink">{profile?.role === 'bidder' ? 'Confirm your bid' : 'Register to bid'}</h2>
          </div>
          <button type="button" className="button button--ghost" onClick={onClose}>
            Dismiss
          </button>
        </div>

        <div className="space-y-6 px-6 py-6">
          <div className="rounded-[1.4rem] border border-line bg-panel p-4">
            <p className="text-xs uppercase tracking-[0.24em] text-muted">{auction.title}</p>
            <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-muted">
              <span>Current bid {formatCurrency(auction.currentBid)}</span>
              <span>Minimum increment {formatCurrency(auction.minIncrement)}</span>
            </div>
          </div>

          {profile?.role === 'bidder' ? (
            <div className="space-y-4">
              <FormField label="Bid amount" hint={`Minimum acceptable bid is ${formatCurrency(minimumBid)}.`}>
                <input
                  className="input-field"
                  min={minimumBid}
                  step={auction.minIncrement}
                  type="number"
                  value={bidAmount}
                  onChange={(event) => setBidAmount(event.target.value)}
                />
              </FormField>
              <button type="button" className="button button--primary w-full justify-center" disabled={submitting} onClick={() => void handlePlaceBid()}>
                {submitting ? 'Locking bid...' : 'Place live bid'}
              </button>
            </div>
          ) : profile ? (
            <div className="rounded-[1.4rem] border border-line bg-white/80 p-5 text-sm leading-7 text-muted">
              This signed-in account is a host/admin profile, so bidding is disabled here. Open the host desk to manage your lots, or sign in with a bidder profile.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Full name">
                  <input
                    className="input-field"
                    type="text"
                    value={registration.fullName}
                    onChange={(event) => setRegistration((current) => ({ ...current, fullName: event.target.value }))}
                  />
                </FormField>
                <FormField label="Phone number">
                  <input
                    className="input-field"
                    type="tel"
                    value={registration.phone}
                    onChange={(event) => setRegistration((current) => ({ ...current, phone: event.target.value }))}
                  />
                </FormField>
              </div>
              <FormField
                label="Email address"
                hint="We will send a magic link. Your real details stay private; the room only shows a generated alias."
              >
                <input
                  className="input-field"
                  type="email"
                  value={registration.email}
                  onChange={(event) => setRegistration((current) => ({ ...current, email: event.target.value }))}
                />
              </FormField>
              <button type="button" className="button button--primary w-full justify-center" disabled={submitting} onClick={() => void handleRegister()}>
                {submitting ? 'Preparing access...' : 'Get bidder access'}
              </button>
            </div>
          )}

          {message ? <div className="notice-panel">{message}</div> : null}
        </div>
      </section>
    </div>
  );
}
