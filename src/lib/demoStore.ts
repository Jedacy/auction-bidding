import { demoAuctions, demoHostProfile, demoProfiles } from '../data/demoCatalog';
import { deriveEndDate, slugify } from './formatters';
import type {
  Auction,
  AuctionFormValues,
  AuctionImageDraft,
  AuctionResult,
  BidRecord,
  BidderRegistrationInput,
  Profile,
  SaveAuctionInput,
  UserRole,
} from '../types';

const AUCTIONS_KEY = 'northstar.demo.auctions';
const PROFILES_KEY = 'northstar.demo.profiles';
const SESSION_KEY = 'northstar.demo.session';

const adjectives = ['ember', 'silver', 'atlas', 'quiet', 'cinder', 'opal', 'velvet', 'glacier'];
const nouns = ['ibis', 'fjord', 'orchid', 'harbor', 'falcon', 'echo', 'aurora', 'crest'];

const clone = <Value,>(value: Value): Value => JSON.parse(JSON.stringify(value));

const readJson = <Value,>(key: string, fallback: Value): Value => {
  if (typeof window === 'undefined') return clone(fallback);
  const raw = window.localStorage.getItem(key);
  if (!raw) return clone(fallback);

  try {
    return JSON.parse(raw) as Value;
  } catch {
    return clone(fallback);
  }
};

const writeJson = (key: string, value: unknown) => {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(key, JSON.stringify(value));
};

const ensureSeeded = () => {
  if (typeof window === 'undefined') return;
  if (!window.localStorage.getItem(AUCTIONS_KEY)) {
    writeJson(AUCTIONS_KEY, demoAuctions);
  }
  if (!window.localStorage.getItem(PROFILES_KEY)) {
    writeJson(PROFILES_KEY, demoProfiles);
  }
};

const readAuctions = () => {
  ensureSeeded();
  return readJson<Auction[]>(AUCTIONS_KEY, demoAuctions);
};

const writeAuctions = (auctions: Auction[]) => {
  writeJson(AUCTIONS_KEY, auctions);
};

const readProfiles = () => {
  ensureSeeded();
  return readJson<Profile[]>(PROFILES_KEY, demoProfiles);
};

const writeProfiles = (profiles: Profile[]) => {
  writeJson(PROFILES_KEY, profiles);
};

const buildAlias = () => {
  const adjective = adjectives[Math.floor(Math.random() * adjectives.length)];
  const noun = nouns[Math.floor(Math.random() * nouns.length)];
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `${adjective}-${noun}-${suffix}`;
};

const getCoverImage = (drafts: AuctionImageDraft[], auctionId: string) =>
  drafts
    .slice()
    .sort((left, right) => left.sortOrder - right.sortOrder)
    .map((draft, index) => ({
      id: draft.id,
      auctionId,
      url: draft.url,
      altText: draft.altText || 'Auction image',
      isCover: draft.isCover || index === 0,
      sortOrder: index,
    }));

const buildResultSnapshot = (auction: Auction, profiles: Profile[]): AuctionResult | null => {
  const winnerBid = auction.bidFeed.slice().sort((left, right) => right.amount - left.amount)[0];
  if (!winnerBid) return null;

  const winner = profiles.find((profile) => profile.id === winnerBid.bidderId);
  if (!winner) return null;

  return {
    id: crypto.randomUUID(),
    auctionId: auction.id,
    hostId: auction.hostId,
    winnerBidId: winnerBid.id,
    winnerProfileId: winner.id,
    winnerAlias: winner.publicAlias,
    winnerName: winner.fullName,
    winnerEmail: winner.email,
    winnerPhone: winner.phone,
    finalAmount: winnerBid.amount,
    closedAt: new Date().toISOString(),
    notificationSentAt: null,
  };
};

export const getDemoSessionProfile = () => {
  ensureSeeded();
  return readJson<Profile | null>(SESSION_KEY, null);
};

export const setDemoSessionProfile = (profile: Profile | null) => {
  writeJson(SESSION_KEY, profile);
};

export const signOutDemo = () => {
  setDemoSessionProfile(null);
};

export const registerDemoBidder = (input: BidderRegistrationInput) => {
  const profiles = readProfiles();
  const existing = profiles.find((profile) => profile.email.toLowerCase() === input.email.toLowerCase());

  if (existing) {
    setDemoSessionProfile(existing);
    return existing;
  }

  const profile: Profile = {
    id: crypto.randomUUID(),
    email: input.email.trim().toLowerCase(),
    fullName: input.fullName.trim(),
    phone: input.phone.trim(),
    publicAlias: buildAlias(),
    role: 'bidder',
    createdAt: new Date().toISOString(),
  };

  const nextProfiles = [profile, ...profiles];
  writeProfiles(nextProfiles);
  setDemoSessionProfile(profile);
  return profile;
};

export const signInDemoByEmail = (email: string, role: UserRole) => {
  const profiles = readProfiles();
  const normalized = email.trim().toLowerCase();

  const profile =
    role === 'bidder'
      ? profiles.find((entry) => entry.email === normalized)
      : profiles.find((entry) => entry.email === normalized && (entry.role === 'host' || entry.role === 'admin'));

  if (!profile) {
    throw new Error(
      role === 'bidder'
        ? 'No bidder profile found for that email in demo mode yet.'
        : `No ${role} account found in demo mode. Try ${demoHostProfile.email}.`
    );
  }

  setDemoSessionProfile(profile);
  return profile;
};

export const listPublicAuctionsLocal = () =>
  readAuctions()
    .filter((auction) => ['scheduled', 'live', 'ended'].includes(auction.status))
    .sort((left, right) => new Date(right.startsAt).getTime() - new Date(left.startsAt).getTime());

export const listHostAuctionsLocal = (hostId: string) =>
  readAuctions()
    .filter((auction) => auction.hostId === hostId)
    .sort((left, right) => new Date(right.updatedAt).getTime() - new Date(left.updatedAt).getTime());

export const listPendingApprovalsLocal = () =>
  readAuctions()
    .filter((auction) => auction.status === 'pending_approval')
    .sort((left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime());

export const getAuctionBySlugLocal = (slug: string) => readAuctions().find((auction) => auction.slug === slug) ?? null;

export const getAuctionByIdLocal = (id: string) => readAuctions().find((auction) => auction.id === id) ?? null;

export const saveAuctionLocal = (host: Profile, input: SaveAuctionInput) => {
  const auctions = readAuctions();
  const now = new Date().toISOString();
  const startsAt = new Date(input.startsAt).toISOString();
  const scheduledEndAt = deriveEndDate(startsAt, input.durationHours);
  const existing = input.id ? auctions.find((auction) => auction.id === input.id) : null;
  const auctionId = existing?.id ?? crypto.randomUUID();
  const lotNumber = existing?.lotNumber ?? `LOT-${String(auctions.length + 1).padStart(3, '0')}`;
  const images = getCoverImage(input.imageDrafts, auctionId);

  const auction: Auction = {
    id: auctionId,
    hostId: host.id,
    slug: slugify(input.title),
    lotNumber,
    title: input.title.trim(),
    category: input.category,
    description: input.description.trim(),
    status: input.status,
    startingPrice: input.startingPrice,
    minIncrement: input.minIncrement,
    startsAt,
    scheduledEndAt,
    effectiveCloseAt: existing?.status === 'live' && existing.effectiveCloseAt ? existing.effectiveCloseAt : scheduledEndAt,
    shippingNotes: input.shippingNotes.trim(),
    currentBid: existing?.currentBid ?? input.startingPrice,
    bidCount: existing?.bidCount ?? 0,
    images,
    bidFeed: existing?.bidFeed ?? [],
    result: existing?.result ?? null,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };

  const nextAuctions = existing
    ? auctions.map((entry) => (entry.id === auction.id ? auction : entry))
    : [auction, ...auctions];

  writeAuctions(nextAuctions);
  return auction;
};

export const updateAuctionStatusLocal = (id: string, nextStatus: Auction['status']) => {
  const auctions = readAuctions();
  const profiles = readProfiles();
  let updated: Auction | null = null;

  const nextAuctions = auctions.map((auction) => {
    if (auction.id !== id) return auction;

    const result =
      nextStatus === 'ended' && !auction.result ? buildResultSnapshot({ ...auction, status: nextStatus }, profiles) : auction.result;

    updated = {
      ...auction,
      status: nextStatus,
      effectiveCloseAt: nextStatus === 'live' ? auction.effectiveCloseAt : auction.effectiveCloseAt,
      result,
      updatedAt: new Date().toISOString(),
    };

    return updated;
  });

  writeAuctions(nextAuctions);
  return updated;
};

export const placeBidLocal = (auctionId: string, bidder: Profile, amount: number) => {
  const auctions = readAuctions();
  let updatedAuction: Auction | null = null;

  const nextAuctions = auctions.map((auction) => {
    if (auction.id !== auctionId) return auction;
    if (auction.status !== 'live') {
      throw new Error('This auction is not currently live.');
    }

    const minimum = auction.currentBid + auction.minIncrement;
    if (amount < minimum) {
      throw new Error(`Minimum bid is $${minimum.toLocaleString()}.`);
    }

    const bid: BidRecord = {
      id: crypto.randomUUID(),
      auctionId: auction.id,
      bidderId: bidder.id,
      publicAlias: bidder.publicAlias,
      amount,
      createdAt: new Date().toISOString(),
    };

    const diff = new Date(auction.effectiveCloseAt).getTime() - Date.now();
    const nextClose =
      diff <= 2 * 60_000
        ? new Date(new Date(auction.effectiveCloseAt).getTime() + 2 * 60_000).toISOString()
        : auction.effectiveCloseAt;

    updatedAuction = {
      ...auction,
      bidFeed: [bid, ...auction.bidFeed].sort((left, right) => right.amount - left.amount),
      currentBid: amount,
      bidCount: auction.bidCount + 1,
      effectiveCloseAt: nextClose,
      updatedAt: new Date().toISOString(),
    };

    return updatedAuction;
  });

  writeAuctions(nextAuctions);
  if (!updatedAuction) {
    throw new Error('Auction not found.');
  }

  return updatedAuction;
};

export const getDashboardSummaryLocal = (hostId: string) => {
  const hostAuctions = listHostAuctionsLocal(hostId);
  return {
    liveCount: hostAuctions.filter((auction) => auction.status === 'live').length,
    scheduledCount: hostAuctions.filter((auction) => auction.status === 'scheduled').length,
    endedCount: hostAuctions.filter((auction) => auction.status === 'ended').length,
    draftCount: hostAuctions.filter((auction) => auction.status === 'draft').length,
    grossVolume: hostAuctions.reduce((sum, auction) => sum + (auction.result?.finalAmount ?? 0), 0),
  };
};

export const getDefaultAuctionFormValues = (): AuctionFormValues => {
  const start = new Date(Date.now() + 24 * 60 * 60 * 1000);
  start.setMinutes(0, 0, 0);

  return {
    title: '',
    category: 'Fine Art',
    description: '',
    startingPrice: 5000,
    minIncrement: 500,
    startsAt: start.toISOString().slice(0, 16),
    durationHours: 24,
    shippingNotes: '',
  };
};
