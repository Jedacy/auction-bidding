# Live Auction Marketplace Plan

## Summary
- Replace the current demo-only, in-memory auction experience with a Supabase-backed live marketplace that supports real-time bidding, persistent bidder accounts, protected host access, and automated winner handoff.
- Introduce two core product tracks: a public bidder flow for discovering and bidding on live lots, and a protected host dashboard for creating, publishing, and managing auctions.
- Finish with a full UI reboot rather than a light polish: new visual identity, improved motion, clearer flows, and a more premium live-auction feel across public and back-office screens.

## Implementation Changes
- Replace the current page-state navigation with route-based navigation. Target routes: `/`, `/auctions`, `/auctions/:slug`, `/auth`, `/dashboard`, `/dashboard/auctions/new`, `/dashboard/auctions/:id/edit`, and `/dashboard/auctions/:id`.
- Add Supabase as the application backend for auth, Postgres data, storage, and realtime subscriptions. All bid acceptance logic should run server-side through an RPC or edge-function layer, not by direct client inserts.
- Use passwordless email auth for both bidder and host sessions. Bidders self-register through the first-bid flow. Host and admin accounts are seeded manually and protected by role checks.
- Create a `profiles` model with immutable `public_alias`, `full_name`, `email`, `phone`, and `role` (`bidder`, `host`, `admin`). Public UI must show only `public_alias`; private contact details stay host-only.
- Create an `auctions` model with: host owner, slug, title, description, category, cover image, status (`draft`, `scheduled`, `live`, `ended`, `cancelled`), starting price, min increment, start time, scheduled end time, effective close time, and winning bid/profile references.
- Create an `auction_images` model for multiple uploaded images with ordering metadata, and a `bids` model for accepted bids with bidder, amount, and timestamp.
- Add an `auction_results` or equivalent winner snapshot record so closed auctions preserve the winner’s real contact details and final amount even if the related profile changes later.
- Bidder flow: opening a live lot leads to a dedicated auction detail page with gallery, countdown, current bid, and live bid feed. The primary action opens a progressive sheet: registration if unauthenticated, bid confirmation if authenticated.
- First-time bidder onboarding collects name, email, and phone, completes email verification, creates a bidder profile, and generates a random immutable public alias in a readable format such as `ember-ibis-4821`.
- Bidding rules: auction must be `live`, bid must exceed current price by at least `min_increment`, and stale bids must be rejected against the latest stored value. Default `min_increment` is prefilled to `500` but editable per auction.
- Anti-sniping rule: any valid bid placed within the final 2 minutes extends the close time by 2 minutes. This can repeat until no new valid bid arrives inside the final 2-minute window.
- Auction close handling runs server-side on a scheduled/background worker. When the effective close time passes, the worker ends the auction, stores the winning snapshot, and triggers host notification delivery exactly once.
- Host notification includes item title, winning alias, winner real name, email, phone, final bid amount, and a direct dashboard link. The dashboard result view is the source of truth if email is delayed.
- Protected host dashboard supports creating drafts, editing drafts, uploading and ordering multiple images, scheduling publish times, viewing live bid activity, viewing ended-auction results, and pausing or cancelling auctions. Hosts do not override accepted winners in v1.
- Auction creation form includes: item name, category, description, multiple images, starting price, min increment, start date/time, duration, and optional shipping or collection notes. End time is derived from start time plus duration.
- Public listing pages show only `scheduled`, `live`, and `ended` auctions according to product intent. Only `live` auctions accept bids. Drafts remain dashboard-only.
- Remove the current mock auction state and mock bid mutations from the frontend once Supabase-backed data loading is wired in.

## Public Interfaces And UX
- Public bidder-facing interfaces: home page, auction listing page, auction detail page, bidder onboarding sheet, bid confirmation sheet, auth verification state, and post-bid success state.
- Host-facing interfaces: dashboard home, auction composer, auction editor, live auction monitor, ended auction results view, and basic host settings/profile area.
- The visual redesign should be a complete reboot, not a preservation of the current luxury-dark look. Keep the product premium, but shift toward a cleaner editorial-meets-live-market identity with stronger hierarchy, richer imagery, and more deliberate contrast.
- Apply the design-with-taste principles throughout: one primary CTA per screen, progressive disclosure in sheets and flows, route and overlay transitions with spatial logic, animated countdown and price changes, and more crafted empty, loading, success, and error states.
- Build a small design system up front: typography pair, color tokens, spacing scale, motion curve, card styles, form styles, status badges, button hierarchy, and responsive layout rules for both public pages and dashboard screens.
- Fix the current text-encoding artifacts as part of the UI rewrite so content reads cleanly everywhere.

## Test Plan
- Auth and profile tests: first-time bidder registration creates exactly one profile and alias, repeat sign-in reuses the same alias, and host-only routes reject bidder accounts.
- Bid validation tests: reject bids below increment, reject bids on non-live auctions, reject stale bids after a newer accepted bid, and accept valid concurrent bids in correct order.
- Realtime tests: current bid, countdown extension, and bid feed update for all connected viewers without page refresh.
- Closeout tests: ended auction records one winner snapshot, sends one host notification, exposes winner details in the dashboard, and never exposes private contact data in public feeds.
- Dashboard tests: create, edit, publish, pause, cancel, and review auctions; upload and order images; view live activity; inspect ended results.
- UI acceptance tests: responsive behavior on mobile and desktop, accessible focus states, usable forms, graceful loading/error states, and reasonable fallback behavior if realtime connectivity drops.

## Assumptions
- Supabase is the approved stack for auth, storage, realtime, and relational data.
- Passwordless email verification is the v1 authentication method; no password management is added.
- Bidder onboarding is persistent across auctions; users do not re-enter their details for each lot.
- Post-win scope stops at lead handoff to the host. No deposit, checkout, invoicing, or fulfillment flow is included in v1.
- Currency remains the current default until a later product decision changes it.
