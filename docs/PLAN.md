# MeetBudy: Plan

MeetBudy is a mobile app for developers and tech people to meet collaborators, mentors, co-founders, and dev friends. The product goal is to discover people, connect with Buddy requests, and eventually talk in chat. Feed and stories come later, after the core connection loop works.

Working name. It can change before launch. Android and iOS from one Expo codebase. Test on Android first.

The first version is archived at [TshepisoMLT/MeetBudy-v1](https://github.com/TshepisoMLT/MeetBudy-v1). Notes on how it behaved are at the bottom of this file.

## Current implementation status

This section describes the code in this repository, not the complete product vision. The app currently provides Clerk email sign-up/sign-in with email verification, three-step developer-card onboarding and editing, Supabase-backed discovery, and Buddy request/network screens.

| Area | Available now | Not implemented yet |
|---|---|---|
| Authentication | Email/password sign-up and sign-in, email-code verification, Clerk session persistence | In-app sign-out; GitHub sign-in |
| Developer card | Three-step onboarding and editing for identity, headline, bio, experience, skills, goals, city/country, GitHub username, and current project | Avatar editing/upload and a separate public profile-detail screen |
| Discover | Database-ranked cards, search by name/username/headline/skill, For you / Same city / Goal match filters, stack and experience filters | Excluding existing buddies or pending requests from suggestions; block-aware discovery |
| Buddy network | Send request; accept from Discover or the incoming list; decline/cancel; view incoming/sent requests and accepted buddies | Note composer, remove buddy, chat, notifications, block/report |
| Other product areas | None beyond the above | Messaging, notifications, settings, posts/feed, stories, communities, events |

The first three SQL migrations establish `profiles`, profile discovery/RLS, and Buddy requests/buddy relationships. They do not implement every database rule or feature described in the target design below; check the migration files before relying on any planned constraint or behavior.

## Decisions

| Question | Decision |
|---|---|
| Who it's for | Developers and tech people |
| Main focus | Meeting new people. Discover first. Feed and stories are for staying in touch later |
| Connecting | Public dev-card profiles and Buddy requests. Direct messages only after both people accept |
| Auth | Clerk (email and, once the dev build exists, GitHub) |
| Data | Supabase Postgres, Storage, and Realtime. Not Supabase Auth |
| Location | City and country only. Never a precise location |
| Launch | One city first (Pretoria), with a real invite list. No fake profiles |
| Platforms | Expo, Android + iOS. Android first |

## Product

The target profile is a dev card: avatar, name, @username, headline (for example "Junior React Native dev"), city and country, experience level, tech-stack tags, GitHub username, "Currently building...", and **Looking for** (collaborator, mentor, mentee, co-founder, study buddy, job, just networking). The current onboarding captures these fields except avatar; avatar editing and upload are not built.

Discover is the current home screen. The `discover_profiles` RPC ranks onboarded developers using shared skills, goal overlap/complementarity, and same city. The app offers For you, Same city, and Goal match filters, plus stack and experience filters. Search matches name, username, headline, and skill. Cards display the available dev-card fields and let a user send a request or accept an incoming request; there is not yet a separate public profile-detail screen or a note composer. The RPC currently does not exclude existing buddies or pending requests.

A profile only appears in Discover after onboarding is finished (name, username, headline, experience, at least one skill, at least one goal, and city/country). The database requires a completed profile to have these fields.

Buddies replace followers in the product design. The current app supports sending, accepting, declining, and cancelling requests, and lists accepted buddies. Removing a buddy, buddy counts, and messaging are planned, not implemented. Once messaging ships, buddies will be able to message each other. When posts exist, each other's posts show in the feed.

Posts, when they are built, are dev content: an image or screenshot, a caption, optional stack tags, and an optional link (repo or demo). Any signed-in user can read posts on the author's profile, so you can see what someone built before you send a request. The home feed shows only buddies and yourself. Row-level security matches that split. Blocks hide posts both ways.

`currently_building`, stack tags, city, and the GitHub username are enough for the first Discover cards. Do not build posts early just to fill the cold start.

Stories stay in the product, but not in the first ship: image, optional text, 6 / 12 / 24 (default) / 48 hours, emoji reactions, and replies. Replies go into direct messages, so they are only possible between buddies.

Events become meetups and hackathons (v2). Groups become tech communities such as "React Native SA" or "Pretoria Devs" (v2).

## Scope

### First ship (the core loop)

Already implemented: Clerk email sign-up/sign-in with email-code verification and persisted sessions; three-step onboarding and own-card editing; the Discover RPC, filters and search; and the Buddy request/network screens for sending, accepting, declining, cancelling, and viewing buddies. Details and gaps are in [Current implementation status](#current-implementation-status).

Remaining first-ship work:

1. Add an in-app sign-out flow.
2. Add a public profile-detail screen and Buddy-request note composer.
3. Support removing a buddy.
4. Build real-time one-to-one chat between buddies.
5. Add in-app notifications for Buddy requests, accepts, and messages.
6. Add block and report, then settings for theme and notification preferences.

Treat the list above as a target roadmap, not a statement that those features already exist.

### Before a public launch (after the loop works)

- Push notifications for new messages, Buddy requests, and accepts. Not for likes or comments yet
- GitHub sign-in next to email, prefilling name, avatar, and GitHub username. Pinned repos stay in v2
- Posts on a profile, then a buddy-only home feed with like, comment, save, and share
- Like and comment notifications, added with the feed
- Account deletion (stores require it) and a short terms page

### Version 2

- Tech communities with discussions
- Meetups and hackathons: create, RSVP, see who's going
- Polls
- GitHub pinned repos on the dev card
- Stories with expiry, reactions, and replies

### Version 3

- Live streaming (live coding)
- Video calls for pair programming
- Project boards: "I need a backend dev for X"

Feed and stories are not in the first ship. They only feel alive with enough people, and stories add expiry and storage cleanup that the core loop does not need.

## Cold start

A new user has no buddies, and Discover is empty until other people join. Plan for that:

- Launch in one community first (Pretoria, or a group such as Pretoria Devs / React Native SA) and invite real early members.
- When messaging ships, an empty Messages screen should point to Discover. When the feed exists, an empty feed should do the same.
- Do not seed fake profiles. They make ranking look done and the product feel fake.
- Two real accounts are enough to test the loop while building.

## Auth and data

Clerk decides who you are. Supabase stores everything else. Supabase Auth is not used.

| Concern | Owner |
|---|---|
| Email sign-up/sign-in, email verification, session | Clerk (`@clerk/expo`); GitHub sign-in remains planned |
| Developer cards, discovery, Buddy requests and buddy pairs | Supabase Postgres (implemented) |
| Chat, posts, reports, notifications | Planned Supabase Postgres features; not implemented |
| Avatars and images | Supabase Storage is planned; uploads are not implemented |
| Live chat | Supabase Realtime is planned; chat is not implemented |
| Who can read or write a row | Supabase RLS, using the Clerk session token |

Use Clerk's native Supabase integration (third-party auth in the Supabase dashboard). The old Clerk "supabase" JWT template is deprecated. Do not share the Supabase JWT secret with Clerk.

Setup:

1. In the Clerk dashboard, add `role: authenticated` to the session token.
2. In Supabase, add Clerk as a third-party auth provider and paste the Clerk domain. For local dev, set `[auth.third_party.clerk]` in `config.toml`.
3. Create the Supabase client with the Clerk session. Do not call `supabase.auth`.

```ts
createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  accessToken: async () => (await session?.getToken()) ?? null,
})
```

Clerk user ids look like `user_2abc...`. They are text, not UUIDs. `auth.uid()` returns a UUID and must not be used. Every policy uses the `sub` claim:

```sql
(select auth.jwt()->>'sub')
```

`profiles.id` and every user column (`sender_id`, `user_id`, and the rest) are `text`. There is no foreign key to `auth.users`.

There is no Supabase sign-up trigger. After Clerk sign-in, the app loads the profile by Clerk id; onboarding creates the profile with an upsert, and editing updates it. Clerk's Expo token cache persists the session. The repository has no in-app sign-out control yet.

GitHub sign-in is a planned Clerk social connection, not Supabase OAuth. Email/password sign-up and sign-in are implemented; email verification uses Clerk's email-code flow. Set the password minimum to 8 characters in the Clerk dashboard; it is not enforced by app code.

Storage is not used by the current app. When uploads are implemented, scope paths and Storage policies to the Clerk id, for example:

- `avatars/{userId}/...`
- `posts/{userId}/...` (when posts exist)
- `stories/{userId}/...` (when stories exist)

The Clerk publishable key and the Supabase URL and anon key can live in the app. The Clerk secret key stays on a server or edge function only. Never log either secret. The first app printed its Supabase key on every launch. Do not repeat that.

Reports are planned, but no reports table, reporting flow, or admin UI exists in the current migrations.

## Data model

All user ids are `text` (the Clerk `sub`). Enable RLS on every table.

| Table | Key fields and status |
|---|---|
| profiles | **Implemented.** id (Clerk user id, primary key), username, full_name, avatar_url, headline, bio, city, country_code, city_lat, city_lng, experience_level, skills, looking_for, github_username, currently_building, onboarding_complete, created_at |
| buddy_requests | **Implemented.** id, sender_id, receiver_id, note, status (`pending` / `accepted` / `declined` / `cancelled`), created_at, responded_at |
| buddies | **Implemented.** user_a, user_b, created_at; one sorted row per accepted pair |
| blocks, reports, conversations, conversation_members, messages, notifications | **Planned.** Not created by the current migrations |
| posts, post_likes, post_saves, comments, stories, story_reactions | **Planned.** Not created by the current migrations |

`city_lat` and `city_lng` columns exist in the profiles schema, but onboarding currently collects city and country text only; coordinates are not populated or used by discovery. The app uses same-city text matching for now. Never use the phone's precise GPS for this product.

Username is unique, case-insensitively. `looking_for` values are constrained to the list in the Product section.

### Database guarantees: current vs. planned

The following describes the migrations currently in this repository. Requirements listed elsewhere in this plan are not enforced until their schema, policies, and server-side logic are implemented.

Implemented in the current migrations:

- **Buddy pair shape.** `buddies` has a primary key on `(user_a, user_b)` and requires `user_a < user_b`. Accepting a pending request creates the sorted pair through a database trigger.
- **Request basics.** Requests cannot be sent to yourself; `note` is limited to 280 characters; a partial unique index prevents more than one pending request for the same unordered pair. RLS limits reads to participants, inserts to the sender, and accepted/declined updates to the receiver or cancellation to the sender. The receiver must have completed onboarding to receive a new request.
- **Profiles.** A user can insert/update only their own row. Signed-in users can read completed profiles, and users can read their own profile.
- **Discovery.** The security-invoker RPC returns completed profiles and relies on profile RLS.

Still required before production:

- Enforce a prohibition on new requests between existing buddies, request-rate limits, and a cooldown after declines. The current partial unique index only prevents duplicate *pending* requests.
- Add blocks and enforce them consistently for profile discovery, requests, buddies, and future messages/content.
- Add chat membership/authorization, notifications and their triggers, reports, and their RLS policies before building those features.
- Add per-table RLS and access control for future posts, stories, and Storage objects. Expiry timestamps alone do not delete story rows or files.

### Ranking

The current app calls the `discover_profiles` SQL function through an RPC; results are ranked in the database rather than sorted on the phone. The current score uses shared skills, goal overlap and mentor/mentee complementarity, and same city. It does not cap the shared-skill score.

The current RPC excludes the viewer and incomplete profiles. It does **not** exclude current buddies or pending requests, and there is no block system. Do not assume planned GIN indexes exist; inspect migrations before relying on indexes.

The current RPC accepts search, same-city, goal, skill, and experience arguments. Search currently checks username, full name, headline, and skill names.

## Screens

### Screens in the current app

- Sign up / sign in / email verification (Clerk)
- Three-step onboarding and developer-card editing
- Tabs: **Discover** | **Buddies**
- Discover cards with request/accept actions
- Buddies and incoming/sent request lists

### Planned first-ship screens

- Public profile detail
- Messages and one-to-one chat
- Notifications (requests, accepts, messages)
- Settings, including sign-out

No Feed tab and no Create button until posts exist. An empty tab is not a feature.

### Added with posts, then stories

- Feed tab, Create (+), new post, comments sheet
- Story viewer, new story
- Empty feed state that points at Discover

## Stack

### In the repository now

- Expo SDK 58, Expo Router, React Native, and TypeScript
- React Native `StyleSheet` for styling (NativeWind is not installed)
- Clerk Expo SDK for email auth and persisted sessions
- Supabase JS client with the Clerk access token; Postgres RLS
- SWR for profile, discovery, and network data fetching/cache

### Planned additions, only when their features are built

- Supabase Storage for avatars and post/story media
- Supabase Realtime for live chat
- Expo Image Picker for avatar and post uploads
- Expo Notifications for push, in a development build

Toasts and alerts must work on iOS and Android. `ToastAndroid` is not enough. Do not commit `android/` or `ios/` build output, or editor settings. Match filename casing so builds work on every machine.

## Build order

Finish auth before features. Build every screen against real tables. No mock threads, profiles, or notifications.

| Step | What to build | Status / done when |
|---|---|---|
| 1 | Supabase project, Clerk email auth connected as a third-party provider, session redirect | **Partially implemented.** Email sign-up/sign-in, verification, and persisted session work; add in-app sign-out and verify deployed configuration |
| 2 | `profiles` and required 3-step onboarding | **Implemented.** A new user can create and edit a dev card and cannot reach Discover before completing it |
| 3 | Discover RPC, filters, @username search | **Partially implemented.** Ranking, filters, and search work; add a public profile detail page and exclude buddies/pending requests |
| 4 | Buddy requests, buddies list, block, report | **Partially implemented.** Send, accept, decline, cancel, and lists work; add buddy removal, block/report, and remaining database rate-limit rules |
| 5 | Realtime one-to-one chat | **Not started.** Two accounts can chat live |
| 6 | Push for messages, requests, and accepts | **Not started.** A backgrounded phone gets the alert |
| 7 | GitHub sign-in | **Not started.** A GitHub account prefills the dev card. Pinned repos are not required |
| 8 | Posts on profiles, then the buddy feed | **Not started.** You can see someone's work before you request them. The feed shows buddies and you |
| 9 | Stories | **Not started.** Expired stories disappear on their own, including their images |

Steps 6 and 7 need a dev build. Do not put them on the critical path of steps 1 to 5.

## Lessons from the first version

- **One data backend.** The original used Supabase for login and a separate local server for posts and stories, so the feed only worked at home. Clerk is only the identity layer. Implemented profile and Buddy data lives in Supabase; future chat and media should use Supabase too.
- **Finish auth before features.** Session handling and the logged-in / logged-out redirect were never finished in the archived app. This repository now has Clerk email auth and a persisted session; an in-app sign-out flow remains.
- **No hard-coded mock data.** Messages, profile, and notifications were fake in the archived app. Keep current implemented screens connected to real data, and connect future features to their real tables before shipping them.
- **Don't log secrets.**
- **Keep the repo clean**, and keep filename casing consistent.
- **UI that depends on Android-only APIs will ship broken on iOS.**

## Appendix: how the first app worked

This is the behaviour the new app is keeping, fixing, or postponing. It is not the build list.

- Sign up with username, email, and password (the old minimum was 6 characters). Verify email. Log in. The app was supposed to open Login when signed out and Home when signed in. That redirect was never finished. Log out lived in Settings.
- Home was a pull-to-refresh feed of posts, with a stories row and an "add story" button. It tried to refresh every few minutes and had loading, error, and no-internet states.
- A post showed avatar, name, time, image, caption, and like / comment / share counts. Actions were like, comment, share via the system sheet, and save. Comments opened in a sheet. Creating a post was a caption, a gallery image, and an optional location.
- Stories were an image plus optional text, lasting 6, 12, 24, or 48 hours, with optional location. The viewer could react with emoji, reply privately, or share.
- Create was one button with four options: post, story, live stream (never built), poll (never built).
- Messages and Notifications were one screen with two tabs. The message list and the notification list were mock data. The README also mentioned video calling, which was never built.
- Profile showed avatar, name, bio, post count, followers, and following, plus About, skill tags, and Recent Activity. Followers are replaced by buddies in this plan.
- Settings had theme (follow the phone, with a light/dark override), a push toggle, an auto-update toggle, Contact Us, and log out.
- Events, interest groups, and video calling were listed and never built. They map to meetups, communities, and pair-programming calls in later versions.
