import type { Auction, AuctionCategory, BidRecord, Profile } from '../types';
import { deriveEndDate, slugify } from '../lib/formatters';

const now = Date.now();

const createBid = (
  auctionId: string,
  bidderId: string,
  publicAlias: string,
  amount: number,
  minutesAgo: number
): BidRecord => ({
  id: `${auctionId}-bid-${bidderId}-${amount}`,
  auctionId,
  bidderId,
  publicAlias,
  amount,
  createdAt: new Date(now - minutesAgo * 60_000).toISOString(),
});

const hostProfile: Profile = {
  id: 'profile-host-1',
  email: 'host@goldcoastauctions.com',
  fullName: 'Esi Bannerman',
  phone: '+233 24 700 1200',
  publicAlias: 'goldcoast-host',
  role: 'admin',
  createdAt: new Date(now - 1000 * 60 * 60 * 24 * 180).toISOString(),
};

const submitterProfile: Profile = {
  id: 'profile-host-2',
  email: 'curator@example.com',
  fullName: 'Kwame Asante',
  phone: '+233 30 277 4490',
  publicAlias: 'curator-kwame',
  role: 'host',
  createdAt: new Date(now - 1000 * 60 * 60 * 24 * 30).toISOString(),
};

const bidderProfiles: Profile[] = [
  {
    id: 'profile-bidder-1',
    email: 'ember.ibis@example.com',
    fullName: 'Kwabena Mensah',
    phone: '+233 55 021 9981',
    publicAlias: 'ember-ibis-4821',
    role: 'bidder',
    createdAt: new Date(now - 1000 * 60 * 60 * 24 * 20).toISOString(),
  },
  {
    id: 'profile-bidder-2',
    email: 'silver.fjord@example.com',
    fullName: 'Nora Reed',
    phone: '+44 20 7946 8812',
    publicAlias: 'silver-fjord-1832',
    role: 'bidder',
    createdAt: new Date(now - 1000 * 60 * 60 * 24 * 14).toISOString(),
  },
  {
    id: 'profile-bidder-3',
    email: 'atlas.orchid@example.com',
    fullName: 'Amina Yusuf',
    phone: '+234 810 556 1001',
    publicAlias: 'atlas-orchid-7504',
    role: 'bidder',
    createdAt: new Date(now - 1000 * 60 * 60 * 24 * 6).toISOString(),
  },
];

const createAuction = ({
  id,
  hostId,
  title,
  category,
  description,
  startingPrice,
  minIncrement,
  status,
  startsOffsetHours,
  durationHours,
  shippingNotes,
  imageUrls,
}: {
  id: string;
  hostId: string;
  title: string;
  category: AuctionCategory;
  description: string;
  startingPrice: number;
  minIncrement: number;
  status: Auction['status'];
  startsOffsetHours: number;
  durationHours: number;
  shippingNotes: string;
  imageUrls: string[];
}): Auction => {
  const startsAt = new Date(now + startsOffsetHours * 60 * 60 * 1000).toISOString();
  const scheduledEndAt = deriveEndDate(startsAt, durationHours);

  return {
    id,
    hostId,
    slug: slugify(title),
    lotNumber: `LOT-${id.slice(-3).toUpperCase()}`,
    title,
    category,
    description,
    status,
    startingPrice,
    minIncrement,
    startsAt,
    scheduledEndAt,
    effectiveCloseAt: scheduledEndAt,
    shippingNotes,
    currentBid: startingPrice,
    bidCount: 0,
    images: imageUrls.map((url, index) => ({
      id: `${id}-image-${index + 1}`,
      auctionId: id,
      url,
      altText: title,
      isCover: index === 0,
      sortOrder: index,
    })),
    bidFeed: [],
    result: null,
    createdAt: new Date(now - 1000 * 60 * 60 * 12).toISOString(),
    updatedAt: new Date(now - 1000 * 60 * 45).toISOString(),
  };
};

// ── 1. Live — Fine Art ──────────────────────────────────────────────────────
const liveCanvas = createAuction({
  id: 'auction-001',
  hostId: hostProfile.id,
  title: 'Chromatic Current, 1978',
  category: 'Fine Art',
  description:
    'A large, magnetic composition with lacquered texture and museum-grade framing. The current lot leads our spring evening sale and has attracted registered bidders from Accra, London, and Lagos.',
  startingPrice: 18000,
  minIncrement: 500,
  status: 'live',
  startsOffsetHours: -6,
  durationHours: 10,
  shippingNotes: 'White-glove delivery available worldwide. Framing crate included.',
  imageUrls: [
    'https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1577083165633-14ebcdb0f658?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1545239351-1141bd82e8a6?auto=format&fit=crop&w=1200&q=80',
  ],
});
liveCanvas.bidFeed = [
  createBid(liveCanvas.id, bidderProfiles[1].id, bidderProfiles[1].publicAlias, 21000, 18),
  createBid(liveCanvas.id, bidderProfiles[0].id, bidderProfiles[0].publicAlias, 22500, 5),
  createBid(liveCanvas.id, bidderProfiles[2].id, bidderProfiles[2].publicAlias, 23500, 1),
].sort((a, b) => b.amount - a.amount);
liveCanvas.currentBid = liveCanvas.bidFeed[0].amount;
liveCanvas.bidCount = liveCanvas.bidFeed.length;
liveCanvas.effectiveCloseAt = new Date(now + 52 * 60_000).toISOString();

// ── 2. Scheduled — Timepieces ───────────────────────────────────────────────
const scheduledWatch = createAuction({
  id: 'auction-002',
  hostId: hostProfile.id,
  title: 'Patek Philippe Ref. 2526',
  category: 'Timepieces',
  description:
    'A warm gilt-dial reference paired with its archive extract and service letter. The watch is scheduled to open in the next catalogue window and already has a healthy watchlist.',
  startingPrice: 94000,
  minIncrement: 1000,
  status: 'scheduled',
  startsOffsetHours: 8,
  durationHours: 6,
  shippingNotes: 'Insured international shipping and in-person handover available.',
  imageUrls: [
    'https://images.unsplash.com/photo-1523170335258-f5ed11844a49?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1522312346375-d1a52e2b99b3?auto=format&fit=crop&w=1200&q=80',
  ],
});

// ── 3. Ended — Antiquities ──────────────────────────────────────────────────
const endedVessel = createAuction({
  id: 'auction-003',
  hostId: hostProfile.id,
  title: 'Benin Bronze Royal Vessel',
  category: 'Antiquities',
  description:
    'A ceremonial bronze vessel from a private collection, shown with provenance notes and conservation imaging. The sale closed earlier today after a sharp final-minute contest.',
  startingPrice: 12000,
  minIncrement: 500,
  status: 'ended',
  startsOffsetHours: -18,
  durationHours: 8,
  shippingNotes: 'Collection recommended. Specialist freight available upon request.',
  imageUrls: [
    'https://images.unsplash.com/photo-1518998053901-5348d3961a04?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=1200&q=80',
  ],
});
endedVessel.bidFeed = [
  createBid(endedVessel.id, bidderProfiles[0].id, bidderProfiles[0].publicAlias, 16800, 180),
  createBid(endedVessel.id, bidderProfiles[2].id, bidderProfiles[2].publicAlias, 18200, 150),
  createBid(endedVessel.id, bidderProfiles[1].id, bidderProfiles[1].publicAlias, 19400, 121),
].sort((a, b) => b.amount - a.amount);
endedVessel.currentBid = endedVessel.bidFeed[0].amount;
endedVessel.bidCount = endedVessel.bidFeed.length;
endedVessel.effectiveCloseAt = new Date(now - 2 * 60 * 60 * 1000).toISOString();
endedVessel.result = {
  id: 'result-003',
  auctionId: endedVessel.id,
  hostId: endedVessel.hostId,
  winnerBidId: endedVessel.bidFeed[0].id,
  winnerProfileId: bidderProfiles[1].id,
  winnerAlias: bidderProfiles[1].publicAlias,
  winnerName: bidderProfiles[1].fullName,
  winnerEmail: bidderProfiles[1].email,
  winnerPhone: bidderProfiles[1].phone,
  finalAmount: endedVessel.bidFeed[0].amount,
  closedAt: new Date(now - 90 * 60_000).toISOString(),
  notificationSentAt: new Date(now - 80 * 60_000).toISOString(),
};

// ── 4. Draft — Design ───────────────────────────────────────────────────────
const draftChair = createAuction({
  id: 'auction-004',
  hostId: hostProfile.id,
  title: 'Pierre Jeanneret Committee Chair',
  category: 'Design',
  description:
    'A Chandigarh committee chair with rich patina and documented restoration. This draft lot has not been published to the public catalogue yet.',
  startingPrice: 9500,
  minIncrement: 250,
  status: 'draft',
  startsOffsetHours: 24,
  durationHours: 48,
  shippingNotes: 'Warehouse collection in Accra or export handled by partner forwarder.',
  imageUrls: [
    'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=80',
  ],
});

// ── 5. Live — Wine & Spirits ────────────────────────────────────────────────
const liveWine = createAuction({
  id: 'auction-005',
  hostId: hostProfile.id,
  title: 'Château Pétrus 1982, Case of 6',
  category: 'Wine & Spirits',
  description:
    'A consignment-fresh case of six bottles in original wooden crate, transported under climate control. Provenance chain intact since release. One of only three cases offered this season.',
  startingPrice: 32000,
  minIncrement: 1000,
  status: 'live',
  startsOffsetHours: -3,
  durationHours: 8,
  shippingNotes: 'Temperature-controlled freight included. Customs documentation provided.',
  imageUrls: [
    'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1474722883778-792e7990302f?auto=format&fit=crop&w=1200&q=80',
  ],
});
liveWine.bidFeed = [
  createBid(liveWine.id, bidderProfiles[0].id, bidderProfiles[0].publicAlias, 35000, 45),
  createBid(liveWine.id, bidderProfiles[2].id, bidderProfiles[2].publicAlias, 37500, 22),
  createBid(liveWine.id, bidderProfiles[1].id, bidderProfiles[1].publicAlias, 39000, 8),
  createBid(liveWine.id, bidderProfiles[0].id, bidderProfiles[0].publicAlias, 41000, 3),
].sort((a, b) => b.amount - a.amount);
liveWine.currentBid = liveWine.bidFeed[0].amount;
liveWine.bidCount = liveWine.bidFeed.length;
liveWine.effectiveCloseAt = new Date(now + 28 * 60_000).toISOString();

// ── 6. Scheduled — Jewellery ────────────────────────────────────────────────
const scheduledBracelet = createAuction({
  id: 'auction-006',
  hostId: hostProfile.id,
  title: 'Van Cleef & Arpels Alhambra Bracelet',
  category: 'Jewellery',
  description:
    'An 18k yellow gold Vintage Alhambra bracelet set with ten white mother-of-pearl motifs. Accompanied by original box, papers, and service certificate dated 2021.',
  startingPrice: 14500,
  minIncrement: 500,
  status: 'scheduled',
  startsOffsetHours: 14,
  durationHours: 5,
  shippingNotes: 'Secured registered courier with full insurance. In-person viewing available in Accra by appointment.',
  imageUrls: [
    'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1573408301185-9519f94815c3?auto=format&fit=crop&w=1200&q=80',
  ],
});

// ── 7. Ended — Antiquities ──────────────────────────────────────────────────
const endedMask = createAuction({
  id: 'auction-007',
  hostId: hostProfile.id,
  title: 'Yoruba Gelede Ceremonial Mask',
  category: 'Antiquities',
  description:
    'A polychrome Gelede mask from western Nigeria, mid-20th century, with exceptional colour retention. Collected by a European diplomat in the 1960s and held in the same family since.',
  startingPrice: 7800,
  minIncrement: 300,
  status: 'ended',
  startsOffsetHours: -30,
  durationHours: 6,
  shippingNotes: 'Museum-grade crating and specialist freight arranged by the house.',
  imageUrls: [
    'https://images.unsplash.com/photo-1547891654-e66ed7ebb968?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1578926375605-eaf7559b1458?auto=format&fit=crop&w=1200&q=80',
  ],
});
endedMask.bidFeed = [
  createBid(endedMask.id, bidderProfiles[1].id, bidderProfiles[1].publicAlias, 9200, 220),
  createBid(endedMask.id, bidderProfiles[0].id, bidderProfiles[0].publicAlias, 10500, 185),
  createBid(endedMask.id, bidderProfiles[2].id, bidderProfiles[2].publicAlias, 11800, 140),
  createBid(endedMask.id, bidderProfiles[1].id, bidderProfiles[1].publicAlias, 12600, 95),
].sort((a, b) => b.amount - a.amount);
endedMask.currentBid = endedMask.bidFeed[0].amount;
endedMask.bidCount = endedMask.bidFeed.length;
endedMask.effectiveCloseAt = new Date(now - 5 * 60 * 60 * 1000).toISOString();
endedMask.result = {
  id: 'result-007',
  auctionId: endedMask.id,
  hostId: endedMask.hostId,
  winnerBidId: endedMask.bidFeed[0].id,
  winnerProfileId: bidderProfiles[1].id,
  winnerAlias: bidderProfiles[1].publicAlias,
  winnerName: bidderProfiles[1].fullName,
  winnerEmail: bidderProfiles[1].email,
  winnerPhone: bidderProfiles[1].phone,
  finalAmount: endedMask.bidFeed[0].amount,
  closedAt: new Date(now - 4 * 60 * 60 * 1000).toISOString(),
  notificationSentAt: new Date(now - 3.8 * 60 * 60 * 1000).toISOString(),
};

// ── 8. Scheduled — Design ───────────────────────────────────────────────────
const scheduledTable = createAuction({
  id: 'auction-008',
  hostId: hostProfile.id,
  title: 'Eileen Gray E-1027 Side Table',
  category: 'Design',
  description:
    'A 1970s Aram reissue of the iconic adjustable side table in chrome-plated tubular steel with a clear glass top. Provenance confirmed via Aram Designs receipt. Excellent condition throughout.',
  startingPrice: 4200,
  minIncrement: 200,
  status: 'scheduled',
  startsOffsetHours: 36,
  durationHours: 24,
  shippingNotes: 'Padded crating and courier delivery worldwide.',
  imageUrls: [
    'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1493663284031-b7e3aefcae8e?auto=format&fit=crop&w=1200&q=80',
  ],
});

// ── 9. Pending approval — Fine Art (submitted by curator) ──────────────────
const pendingTextile = createAuction({
  id: 'auction-009',
  hostId: submitterProfile.id,
  title: 'Kente Ceremonial Panel, Asante, c. 1940',
  category: 'Fine Art',
  description:
    'A rare five-strip ceremonial kente cloth woven in silk and cotton with oyokoman and babadua patterns. Collected by a British colonial officer circa 1945 and held in the same estate until now.',
  startingPrice: 6500,
  minIncrement: 250,
  status: 'pending_approval',
  startsOffsetHours: 48,
  durationHours: 24,
  shippingNotes: 'Archival tissue packing and climate-controlled freight. Insurance included.',
  imageUrls: [
    'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=1200&q=80',
  ],
});
pendingTextile.createdAt = new Date(now - 1000 * 60 * 60 * 3).toISOString();

// ── 10. Pending approval — Timepieces (submitted by curator) ───────────────
const pendingCalatrava = createAuction({
  id: 'auction-010',
  hostId: submitterProfile.id,
  title: 'Patek Philippe Calatrava Ref. 96',
  category: 'Timepieces',
  description:
    'An original 1950s Calatrava with signed dial, original crown, and a movement serviced by Patek Philippe Geneva in 2019. No box or papers, but accompanied by a Patek archive extract.',
  startingPrice: 48000,
  minIncrement: 1000,
  status: 'pending_approval',
  startsOffsetHours: 72,
  durationHours: 8,
  shippingNotes: 'Insured international courier, dual-key security packaging.',
  imageUrls: [
    'https://images.unsplash.com/photo-1594534475808-b18fc33b045e?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1548171915-f9a6a21861ee?auto=format&fit=crop&w=1200&q=80',
  ],
});
pendingCalatrava.createdAt = new Date(now - 1000 * 60 * 60 * 7).toISOString();

// ── Bonus pending — Jewellery (submitted by curator) ───────────────────────
const pendingRing = createAuction({
  id: 'auction-011',
  hostId: submitterProfile.id,
  title: 'Lagos Diamond Cluster Ring, 4.2ct',
  category: 'Jewellery',
  description:
    'A platinum cluster ring set with a 4.2ct D-VS1 round brilliant centre stone and twelve pavé-set side stones totalling 1.1ct. GIA certificate included. Purchased in 2014 and worn fewer than a dozen times.',
  startingPrice: 22000,
  minIncrement: 500,
  status: 'pending_approval',
  startsOffsetHours: 60,
  durationHours: 6,
  shippingNotes: 'Armoured courier only. In-person viewing available by arrangement.',
  imageUrls: [
    'https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1573408301185-9519f94815c3?auto=format&fit=crop&w=1200&q=80',
  ],
});
pendingRing.createdAt = new Date(now - 1000 * 60 * 60 * 1.5).toISOString();

export const demoProfiles = [hostProfile, submitterProfile, ...bidderProfiles];
export const demoHostProfile = hostProfile;
export const demoAuctions = [
  liveCanvas,
  liveWine,
  scheduledWatch,
  scheduledBracelet,
  scheduledTable,
  endedVessel,
  endedMask,
  draftChair,
  pendingTextile,
  pendingCalatrava,
  pendingRing,
];
