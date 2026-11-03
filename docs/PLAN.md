# MeetBudy: Plan

MeetBudy is a mobile app for developers and tech people to meet each other: collaborators, mentors, co-founders, and dev friends. You find someone on Discover, connect with a Buddy request, and talk in chat. A feed and stories come later, once that loop works.

Working name. It can change before launch. Android and iOS from one Expo codebase. Test on Android first.

The first version is archived at [TshepisoMLT/MeetBudy-v1](https://github.com/TshepisoMLT/MeetBudy-v1). Notes on how it behaved are at the bottom of this file.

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

The profile is a dev card: avatar, name, @username, headline (for example "Junior React Native dev"), city and country, experience level, tech-stack tags, GitHub username, "Currently building...", and **Looking for** (collaborator, mentor, mentee, co-founder, study buddy, job, just networking).

Discover is the home screen. It lists suggested developers, ranked in the database by shared stack, matching goals (a mentor with a mentee, a collaborator with a collaborator), and same city. Filters: stack, city, experience, goal. There is also a search by @username, for when you already know who you want. Tapping a card opens the profile, where you can send a Buddy request with an optional note.

A profile only appears in Discover after onboarding is finished (stack, at least one goal, and a city). Empty cards do not pollute suggestions.

Buddies replace followers. A request can be accepted, declined, or cancelled, and a buddy can be removed. Profiles show a buddy count, not followers or following. Once you are buddies you can message each other. When posts exist, each other's posts show in the feed.

Posts, when they are built, are dev content: an image or screenshot, a caption, optional stack tags, and an optional link (repo or demo). Any signed-in user can read posts on the author's profile, so you can see what someone built before you send a request. The home feed shows only buddies and yourself. Row-level security matches that split. Blocks hide posts both ways.

`currently_building`, stack tags, city, and the GitHub username are enough for the first Discover cards. Do not build posts early just to fill the cold start.

Stories stay in the product, but not in the first ship: image, optional text, 6 / 12 / 24 (default) / 48 hours, emoji reactions, and replies. Replies go into direct messages, so they are only possible between buddies.

Events become meetups and hackathons (v2). Groups become tech communities such as "React Native SA" or "Pretoria Devs" (v2).

## Scope

### First ship (the core loop)

1. Clerk email sign-up and log-in, email verification, saved session, log out
2. Required 3-step onboarding: basics, then stack and experience, then goals, city, and GitHub username
3. Discover: ranking function, filters, @username search, and the other person's profile
4. Edit your own dev card
5. Buddy requests: send, accept, decline, cancel, remove; lists of buddies and pending requests
6. Real-time one-to-one chat between buddies
7. In-app notifications for buddy requests, accepts, and messages
8. Block and report. Settings: theme, notification toggle, log out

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
- Empty Messages points at Discover. When the feed exists, an empty feed does the same.
- Do not seed fake profiles. They make ranking look done and the product feel fake.
- Two real accounts are enough to test the loop while building.

## Auth and data

Clerk decides who you are. Supabase stores everything else. Supabase Auth is not used.

| Concern | Owner |
|---|---|
| Sign-up, log-in, email verification, GitHub, session | Clerk (`@clerk/clerk-expo`) |
| Dev cards, requests, buddies, chat, posts | Supabase Postgres |
| Avatars and images | Supabase Storage |
| Live chat | Supabase Realtime |
| Who can read or write a row or file | Supabase RLS, using the Clerk session token |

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

There is no Supabase sign-up trigger. After Clerk sign-in, the app upserts a profile stub keyed by that id, then onboarding fills the dev card. Closing and reopening the app stays signed in because Clerk stores the session in SecureStore.

GitHub sign-in is a Clerk social connection, not Supabase OAuth. It is in the "before public launch" list because it usually needs a dev build rather than Expo Go. Email auth ships first so that setup cannot block the rest of the app. Password minimum is 8 characters, set in the Clerk dashboard, not in app code. Email verification is Clerk's, not a custom flow.

Storage paths include the Clerk id, and the Storage policy checks that folder against `sub`:

- `avatars/{userId}/...`
- `posts/{userId}/...` (when posts exist)
- `stories/{userId}/...` (when stories exist)

The Clerk publishable key and the Supabase URL and anon key can live in the app. The Clerk secret key stays on a server or edge function only. Never log either secret. The first app printed its Supabase key on every launch. Do not repeat that.

Reports are written to a table in the first ship. There is no admin UI yet.

## Data model

All user ids are `text` (the Clerk `sub`). Enable RLS on every table.

| Table | Key fields |
|---|---|
| profiles | id (Clerk user id, primary key), username, full_name, avatar_url, headline, bio, city, country_code, city_lat, city_lng, experience_level (`student` / `junior` / `mid` / `senior` / `lead`), skills `text[]`, looking_for `text[]`, github_username, currently_building, onboarding_complete, created_at |
| buddy_requests | id, sender_id, receiver_id, note, status (`pending` / `accepted` / `declined` / `cancelled`), created_at, responded_at |
| buddies | user_a, user_b, created_at. One row per pair, inserted only when a request is accepted |
| blocks | blocker_id, blocked_id, created_at |
| reports | id, reporter_id, target_type, target_id, reason, created_at |
| conversations | id, created_at |
| conversation_members | conversation_id, user_id. Primary key on both |
| messages | id, conversation_id, sender_id, body, created_at |
| notifications | id, user_id, actor_id, type (`buddy_request` / `buddy_accept` / `message`, plus `like` / `comment` when the feed exists), target_id, read, created_at |
| posts | id, user_id, caption, image_url, link_url, tags `text[]`, created_at. Not in the first ship |
| post_likes / post_saves | post_id, user_id |
| comments | id, post_id, user_id, body, created_at |
| stories | id, user_id, image_url, text_overlay, expires_at, created_at. Not in the first ship |
| story_reactions | story_id, user_id, emoji |

`city_lat` and `city_lng` are the centre of the chosen city, from a city picker, not from the phone's GPS. Same city is the ranking signal that matters for a one-city launch. Distance can wait until there is a second city.

Username is unique, case-insensitively. `looking_for` values are constrained to the list in the Product section.

### Rules enforced in the database

These are not app-only checks. A missed client call must not bypass them.

- **One buddy row per pair.** Check constraint `user_a < user_b` and primary key `(user_a, user_b)`. The accept function writes `least(sender, receiver)` and `greatest(...)`. Only the receiver can accept, and only a `pending` request.
- **One pending request per pair.** A new request is rejected if a pending row already exists in either direction, or if the two people are already buddies.
- **Request limits.** Note at most 280 characters. At most 20 requests sent per rolling 24 hours. After a decline, the same pair cannot request again for 7 days. Tune the numbers later if needed. Keep the enforcement in Postgres.
- **Blocks do the whole job.** Blocking deletes the buddy row, cancels pending requests both ways, and RLS rejects new requests and messages both ways. Posts and stories, once they exist, are hidden both ways. The blocked person is not told they were blocked. They just cannot message or request.
- **Chat is one-to-one and buddies-only.** A conversation has exactly two members. Inserting a conversation or a message requires an accepted buddy pair and no block in either direction. Subscribe to Realtime on `messages`.
- **Notifications come from triggers**, on `buddy_requests` and `messages` first. Add like and comment triggers with the feed. Do not insert notifications from the app.
- **Profiles.** Any signed-in user can read a profile that has not blocked them (and that they have not blocked). A user can update only their own row.
- **Posts, when built.** Any signed-in user can read a post unless a block exists either way. The feed query additionally filters to buddies and yourself. That filter is the product rule. RLS stays the safety rule.
- **Stories, when built.** RLS only returns rows with `expires_at > now()`. A scheduled job (`pg_cron`) deletes expired rows and their Storage objects. An `expires_at` column alone does not delete anything.

### Ranking

One SQL function, called through an RPC, returns suggestions. Do not sort the full table on the phone.

Score, roughly:

- shared skills, a few points each, capped
- complementary goals: mentor with mentee scores higher than two people with the same goal; collaborator with collaborator still scores
- same city

Exclude yourself, current buddies, pending requests in either direction, blocks in either direction, and profiles with `onboarding_complete = false`. GIN indexes on `skills` and `looking_for`.

Filters (stack, city, experience, goal) and the @username search are arguments to that function, or a separate small username lookup.

## Screens

### First ship

- Sign in, Sign up (Clerk), Onboarding (3 steps)
- Tabs: **Discover** | **Messages** | **Profile**
- Another person's profile, with the Buddy request button
- Edit profile
- Buddies and requests
- Chat
- Notifications (requests, accepts, messages)
- Settings

No Feed tab and no Create button until posts exist. An empty tab is not a feature.

### Added with posts, then stories

- Feed tab, Create (+), new post, comments sheet
- Story viewer, new story
- Empty feed state that points at Discover

## Stack

- Expo (latest SDK), Expo Router, TypeScript
- NativeWind (Tailwind)
- Zustand for UI state only. Server data goes through TanStack Query
- Clerk Expo SDK for auth, with the session in SecureStore
- Supabase JS client, using the Clerk access token above. Postgres RLS, Storage, Realtime
- Expo Image Picker when avatars and posts need it
- Expo Notifications for push, in a dev build, after chat already works. Check whether this SDK can do remote push from Expo Go before promising it. It usually cannot

Toasts and alerts must work on iOS and Android. `ToastAndroid` is not enough. Do not commit `android/` or `ios/` build output, or editor settings. Match filename casing so builds work on every machine.

## Build order

Finish auth before features. Build every screen against real tables. No mock threads, profiles, or notifications.

| Step | What to build | Done when |
|---|---|---|
| 1 | Supabase project, Clerk email auth connected as a third-party provider, session redirect, profile stub | Kill and reopen the app and you are still signed in. A signed-out launch opens Sign in |
| 2 | `profiles` and required 3-step onboarding | A new user can create and edit a dev card, and cannot open Discover before it is complete |
| 3 | Discover RPC, filters, @username search | Suggestions are real finished profiles |
| 4 | Buddy requests, buddies list, block, report | Send, accept, decline, cancel, and remove all hit the database, including the rate limits |
| 5 | Realtime one-to-one chat | Two accounts can chat live |
| 6 | Push for messages, requests, and accepts | A backgrounded phone gets the alert |
| 7 | GitHub sign-in | A GitHub account prefills the dev card. Pinned repos are not required |
| 8 | Posts on profiles, then the buddy feed | You can see someone's work before you request them. The feed shows buddies and you |
| 9 | Stories | Expired stories disappear on their own, including their images |

Steps 6 and 7 need a dev build. Do not put them on the critical path of steps 1 to 5.

## Lessons from the first version

- **One data backend.** The original used Supabase for login and a separate local server for posts and stories, so the feed only worked at home. Clerk is only the identity layer. Profiles, requests, chat, and files are all Supabase.
- **Finish auth before features.** Session handling and the logged-in / logged-out redirect were never finished.
- **No hard-coded mock data.** Messages, profile, and notifications were fake. Each screen reads and writes real tables.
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
