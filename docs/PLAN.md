# MeetBudy: Points for the New App

These points are based on the original MeetBudy repo: its README, screens, components, data types and state stores. They describe how you meant the app to work and what to keep, fix and add in the new build.

## The core idea

MeetBudy is a mobile app for developers and tech people to meet each other: to find collaborators, mentors, co-founders and dev friends near them. You connect by Buddy request, then keep in touch through chat, a feed and stories.

(The original version was a general social app. The sections below describe how it worked, which is the base we're building from.)

## How the original app was meant to work

### 1. Accounts and onboarding
- Sign up with a username, email, password and password confirmation. Passwords need at least 6 characters.
- Sign up sends an email to verify the account.
- Log in with email and password.
- The app opens on Login if you're signed out and on Home if you're signed in. This was never finished.
- Log out from Settings.

### 2. Home feed
- A scrolling feed of posts with pull-to-refresh.
- A row of stories at the top of the feed, with an "add story" button as the first item.
- The feed refreshes automatically every few minutes and keeps the old posts on screen while new ones load.
- Loading, error and "no internet" states, including a no-internet screen with a Refresh button.

### 3. Posts
- Each post shows the author's avatar and name, the time it was posted, an image, a caption and counts for likes, comments and shares.
- Actions: like, comment, share (through the phone's share sheet) and save/bookmark.
- Tapping comment opens a comments sheet with the comment list and a "Reply to [name]'s post..." box.
- Creating a post: write "What's on your mind?", pick an image from the gallery and add an optional location.

### 4. Stories
- Stories are temporary posts: an image with optional text over it.
- The creator chooses how long the story lasts: 6h, 12h, 24h (the default) or 48h.
- Optional location on a story.
- Viewing a story opens full screen with the author and time.
- Viewers can react with quick emojis (👍 ❤️ 😂 😮 😢 😡), reply privately ("Reply to story...") or share it.

### 5. The "Create" menu
One button opens a sheet with four options:
- Write a post
- Add a story
- Start a live stream (planned, not built)
- Create a poll (planned, not built)

### 6. Messages and notifications
- A single screen with two tabs: Messages and Notifications.
- Messages: a searchable list of conversations showing the other person and the latest message. Tapping one opens the chat, where you can type and send.
- Notifications: activity such as "John Doe liked your post" and "Jane Smith commented on your photo".
- The README also mentions real-time messaging and video calling.

### 7. Profile
- Avatar, name and short bio.
- Counts for posts, followers and following, so there's a follow system.
- An Edit Profile button.
- An "About Me" section.
- A "Skills" or interests section shown as tags. The mock data listed tech skills like React Native and TypeScript.
- A "Recent Activity" list.

### 8. Settings
- Appearance: light or dark mode, remembered between launches. By default it follows the phone's theme.
- Push notifications on or off.
- Auto-update on or off.
- Contact Us / support. The README mentions an in-app contact form.
- Log out.

### 9. Listed in the README but never built
- Events: create and manage events.
- Interest-based groups and discussions.
- Video calling.

## Lessons from the first version
- **Use one backend from the start.** The original used Supabase for login and a separate local server for posts and stories, so the feed only worked at home. Put everything in Supabase: auth, database, image storage and realtime chat.
- **Finish auth before building features.** Session handling and the logged-in/logged-out redirect were never finished.
- **Avoid hard-coded mock data.** Messages, profile and notifications were all fake. Build each screen against real tables.
- **Don't log secrets.** The original printed the Supabase key on every launch.
- **Keep the repo clean.** Don't commit Android/iOS build files or editor settings. Use matching filename casing so builds work on every machine.
- **Make toasts and alerts work on both platforms.** ToastAndroid only works on Android.

## Decisions

| Question | Decision |
|---|---|
| Who it's for | Developers and tech people |
| Main focus | Meeting new people first (Discover); feed and stories for staying in touch |
| Connecting | Public profiles + Buddy requests. You can only send direct messages after both people accept |
| Platforms | Android + iOS from one Expo codebase; test on Android first |
| Name | MeetBudy for now (working name, can change before launch) |

### What this means for the app
- **MeetBudy is a place to meet other developers to build with, learn from and hang out with.**
- **The profile is a dev card:** avatar, name, @username, a headline (for example "Junior React Native dev"), city, experience level, tech stack tags, GitHub link (optionally showing pinned repos), "Currently building..." and **Looking for** (collaborator, mentor, mentee, co-founder, study buddy, job, just networking).
- **Discover is the home screen:** a list of suggested developers ranked by shared stack, matching goals (a mentor is matched with a mentee, a collaborator with a collaborator) and distance. You can filter by stack, city, experience level and goal. Tapping a card opens the profile, where you can send a Buddy request with an optional note.
- **Buddies replace followers:** a request can be accepted or declined. Once you're buddies, you can message each other and each other's posts appear in your feed. Profiles show a buddy count, not followers or following.
- **Posts lean towards dev content:** an image or screenshot, a caption, optional tags (stack) and an optional link (repo or demo). This makes "show what you built" the main type of post.
- **Stories stay** as they are (6, 12, 24 or 48 hours, emoji reactions, replies). Story replies go into direct messages, so they're only possible between buddies.
- **Events become meetups and hackathons** (v2). **Groups become tech communities** such as "React Native SA" or "Pretoria Devs" (v2).

## Feature scope

### Version 1 (MVP)
1. Auth: sign up, verify email, log in, saved session, log out
2. Onboarding: after sign up, set up your dev card (stack, experience, city, goals, GitHub)
3. Discover: suggested devs with filters
4. Profiles: view, edit, and other people's profiles
5. Buddy requests: send, accept, decline, cancel, remove; list of buddies and pending requests
6. Messages: real-time one-to-one chat between buddies
7. Feed: posts from buddies and yourself; like, comment, save, share
8. Stories with expiry, reactions and replies
9. Notifications for buddy requests and accepts, likes, comments and messages
10. Settings: theme, notifications, block or report a user, log out

### Version 2
- Tech communities (groups) with discussions
- Meetups and hackathons: create, RSVP, see who's going
- Polls
- Push notifications
- GitHub sign-in and showing pinned repos

### Version 3
- Live streaming (live coding)
- Video calls for pair programming
- Project boards: "I need a backend dev for X"

## Suggested data model (Supabase)

| Table | Key fields |
|---|---|
| profiles | id (auth user), username, full_name, avatar_url, headline, bio, city, experience_level (student/junior/mid/senior/lead), skills text[], looking_for text[], github_username, currently_building, created_at |
| buddy_requests | id, sender_id, receiver_id, note, status (pending/accepted/declined), created_at, responded_at |
| buddies | user_a, user_b, created_at (one row per pair, created when a request is accepted) |
| blocks | blocker_id, blocked_id |
| reports | id, reporter_id, target_type, target_id, reason, created_at |
| posts | id, user_id, caption, image_url, link_url, tags text[], created_at |
| post_likes / post_saves | post_id, user_id |
| comments | id, post_id, user_id, body, created_at |
| stories | id, user_id, image_url, text_overlay, expires_at, created_at |
| story_reactions | story_id, user_id, emoji |
| conversations / conversation_members / messages | as before; a conversation can only be created between buddies (enforced with RLS) |
| notifications | id, user_id, actor_id, type (buddy_request/buddy_accept/like/comment/message), target_id, read, created_at |

Row-level security rules: anyone signed in can read profiles and public posts. Only buddies can create conversations and send messages. Blocked users can't see or contact you.

## Screens (v1)
- Login, Sign up, Onboarding (3 steps: basics, then stack and experience, then goals and GitHub)
- Tabs: **Discover** | **Feed** | **Create (+)** | **Messages** | **Profile**
- Profile (other user) with a Buddy request button; Edit profile
- Buddies and requests list
- Story viewer, Comments sheet, New post, New story
- Chat, Notifications
- Settings, No internet

## Suggested tech stack
- Expo, on the latest SDK, with Expo Router and TypeScript (same as before)
- NativeWind (Tailwind) for styling
- Zustand for app state
- TanStack Query or SWR for loading data from Supabase
- Supabase for auth, Postgres with row-level security, Storage for images and Realtime for chat and notifications
- Expo Image Picker; Expo Notifications for push notifications in v2
