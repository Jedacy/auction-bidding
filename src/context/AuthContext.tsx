import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { getDemoSessionProfile, registerDemoBidder, setDemoSessionProfile, signInDemoByEmail, signOutDemo } from '../lib/demoStore';
import { getMyProfile, upsertMyProfile } from '../lib/api';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { BidderRegistrationInput, MagicLinkRequest, Profile, SessionState, UserRole } from '../types';

type AuthContextValue = SessionState & {
  requestRoleAccess: (request: MagicLinkRequest) => Promise<string>;
  registerBidder: (input: BidderRegistrationInput, redirectTo?: string) => Promise<string>;
  signOut: () => Promise<void>;
};

type PendingRegistration = {
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
};

const AuthContext = createContext<AuthContextValue | null>(null);
const PENDING_REGISTRATION_KEY = 'northstar.pending-registration';

const writePendingRegistration = (pending: PendingRegistration | null) => {
  if (typeof window === 'undefined') return;

  if (!pending) {
    window.localStorage.removeItem(PENDING_REGISTRATION_KEY);
    return;
  }

  window.localStorage.setItem(PENDING_REGISTRATION_KEY, JSON.stringify(pending));
};

const readPendingRegistration = (): PendingRegistration | null => {
  if (typeof window === 'undefined') return null;
  const raw = window.localStorage.getItem(PENDING_REGISTRATION_KEY);
  if (!raw) return null;

  try {
    return JSON.parse(raw) as PendingRegistration;
  } catch {
    return null;
  }
};

const buildAlias = () => {
  const left = ['ember', 'quiet', 'opal', 'north', 'linen', 'cinder'];
  const right = ['ibis', 'harbor', 'atlas', 'signal', 'orchid', 'echo'];
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `${left[Math.floor(Math.random() * left.length)]}-${right[Math.floor(Math.random() * right.length)]}-${suffix}`;
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    const hydrate = async () => {
      const client = supabase;

      if (!isSupabaseConfigured || !client) {
        if (mounted) {
          setProfile(getDemoSessionProfile());
          setLoading(false);
        }
        return;
      }

      const syncProfile = async () => {
        const {
          data: { user },
        } = await client.auth.getUser();

        if (!user) {
          if (mounted) {
            setProfile(null);
            setLoading(false);
          }
          return;
        }

        let nextProfile = await getMyProfile();

        if (!nextProfile) {
          const pending = readPendingRegistration();
          if (pending && pending.email.toLowerCase() === (user.email ?? '').toLowerCase()) {
            nextProfile = await upsertMyProfile({
              email: pending.email,
              fullName: pending.fullName,
              phone: pending.phone,
              publicAlias: buildAlias(),
              role: pending.role,
            });
            writePendingRegistration(null);
          }
        }

        if (mounted) {
          setProfile(nextProfile);
          setLoading(false);
        }
      };

      await syncProfile();

      const {
        data: { subscription },
      } = client.auth.onAuthStateChange(() => {
        void syncProfile();
      });

      return () => subscription.unsubscribe();
    };

    let cleanup: (() => void) | undefined;

    void hydrate().then((result) => {
      cleanup = result;
    });

    return () => {
      mounted = false;
      cleanup?.();
    };
  }, []);

  const requestRoleAccess = async ({ email, role, redirectTo = '/' }: MagicLinkRequest) => {
    if (!isSupabaseConfigured || !supabase) {
      const nextProfile = signInDemoByEmail(email, role);
      setDemoSessionProfile(nextProfile);
      setProfile(nextProfile);
      return role === 'bidder'
        ? 'Demo sign-in complete. You can place bids immediately.'
        : 'Demo host access granted.';
    }

    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/auth?redirect=${encodeURIComponent(redirectTo)}`,
      },
    });

    if (error) {
      throw new Error(error.message);
    }

    return 'Magic link sent. Open it from your inbox to continue.';
  };

  const registerBidder = async (input: BidderRegistrationInput, redirectTo = '/auctions') => {
    if (!isSupabaseConfigured || !supabase) {
      const nextProfile = registerDemoBidder(input);
      setProfile(nextProfile);
      return `Welcome, ${nextProfile.publicAlias}. Demo bidding is ready.`;
    }

    writePendingRegistration({
      ...input,
      email: input.email.trim().toLowerCase(),
      role: 'bidder',
    });

    const { error } = await supabase.auth.signInWithOtp({
      email: input.email.trim().toLowerCase(),
      options: {
        emailRedirectTo: `${window.location.origin}/auth?redirect=${encodeURIComponent(redirectTo)}`,
      },
    });

    if (error) {
      throw new Error(error.message);
    }

    return 'Verification link sent. Once you confirm your email, your bidder alias will be ready.';
  };

  const signOut = async () => {
    if (!isSupabaseConfigured || !supabase) {
      signOutDemo();
      setProfile(null);
      return;
    }

    const { error } = await supabase.auth.signOut();
    if (error) {
      throw new Error(error.message);
    }

    setProfile(null);
  };

  const value = useMemo<AuthContextValue>(
    () => ({
      profile,
      loading,
      isDemoMode: !isSupabaseConfigured,
      requestRoleAccess,
      registerBidder,
      signOut,
    }),
    [profile, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }
  return context;
};
