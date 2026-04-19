export const auctionCategories = [
  'Fine Art',
  'Jewellery',
  'Wine & Spirits',
  'Antiquities',
  'Timepieces',
  'Design',
] as const;

export type AuctionCategory = (typeof auctionCategories)[number];
export type UserRole = 'bidder' | 'host' | 'admin';
export type AuctionStatus = 'draft' | 'pending_approval' | 'scheduled' | 'live' | 'ended' | 'cancelled';

export type Profile = {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  publicAlias: string;
  role: UserRole;
  createdAt: string;
};

export type AuctionImage = {
  id: string;
  auctionId: string;
  url: string;
  altText: string;
  isCover: boolean;
  sortOrder: number;
};

export type BidRecord = {
  id: string;
  auctionId: string;
  bidderId: string;
  publicAlias: string;
  amount: number;
  createdAt: string;
};

export type AuctionResult = {
  id: string;
  auctionId: string;
  hostId: string;
  winnerBidId: string;
  winnerProfileId: string;
  winnerAlias: string;
  winnerName: string;
  winnerEmail: string;
  winnerPhone: string;
  finalAmount: number;
  closedAt: string;
  notificationSentAt: string | null;
};

export type Auction = {
  id: string;
  hostId: string;
  slug: string;
  lotNumber: string;
  title: string;
  category: AuctionCategory;
  description: string;
  status: AuctionStatus;
  startingPrice: number;
  minIncrement: number;
  startsAt: string;
  scheduledEndAt: string;
  effectiveCloseAt: string;
  shippingNotes: string;
  currentBid: number;
  bidCount: number;
  images: AuctionImage[];
  bidFeed: BidRecord[];
  result: AuctionResult | null;
  createdAt: string;
  updatedAt: string;
};

export type AuctionFormValues = {
  title: string;
  category: AuctionCategory;
  description: string;
  startingPrice: number;
  minIncrement: number;
  startsAt: string;
  durationHours: number;
  shippingNotes: string;
};

export type AuctionImageDraft = {
  id: string;
  url: string;
  altText: string;
  isCover: boolean;
  sortOrder: number;
  file?: File;
};

export type DashboardSummary = {
  liveCount: number;
  scheduledCount: number;
  endedCount: number;
  draftCount: number;
  grossVolume: number;
};

export type BidderRegistrationInput = {
  fullName: string;
  email: string;
  phone: string;
};

export type MagicLinkRequest = {
  email: string;
  role: UserRole;
  redirectTo?: string;
};

export type SaveAuctionInput = AuctionFormValues & {
  id?: string;
  imageDrafts: AuctionImageDraft[];
  status: AuctionStatus;
};

export type SessionState = {
  profile: Profile | null;
  loading: boolean;
  isDemoMode: boolean;
};
