# MeetBudy

MeetBudy is an Expo app for developers and other tech people to find collaborators, mentors, co-founders, and dev friends. The current MVP includes email authentication, developer-card onboarding and editing, ranked developer discovery, and Buddy requests.

- **Platforms:** iOS and Android (Expo, React Native); Expo web is available for local preview
- **Authentication:** Clerk email/password sign-up and sign-in, email verification, and persisted sessions
- **Data:** Supabase Postgres, accessed with the Clerk session token and protected by row-level security (RLS)
- **Builds:** EAS development profile for Android APK and iOS simulator builds

See [docs/PLAN.md](docs/PLAN.md) for product decisions, current implementation status, and the roadmap.

## What works today

- Create an account with email and password, verify the email, and sign in.
- Complete or edit a three-step developer card: name, username, headline, bio, experience, skills, goals, city, country code, GitHub username, and current project.
- Discover onboarded profiles through a database ranking function. Search by name, username, headline, or skill; filter by goal, same city, stack, and experience.
- Send a Buddy request or accept an incoming request from Discover. The Buddies screen lists incoming and sent requests, supports accept/decline/cancel, and lists accepted buddies.

Chat, notifications, profile detail pages, removing an existing buddy, block/report, and in-app sign-out are not implemented yet. The request-note field exists in the database, but there is no note composer in the app. The feature roadmap in `docs/PLAN.md` distinguishes these planned features from the current MVP.

## Local setup

1. Install Node.js 20 or newer and run `pnpm install`.
2. Copy `.env.example` to `.env` and set `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. The Supabase URL is prefilled in the example file.
3. In Clerk, enable email and password sign-in, email verification, and an 8-character minimum password.
4. In Clerk session token customization, add the claim `role: authenticated`.
5. In the Supabase dashboard, add Clerk under **Authentication → Sign In / Providers → Third-party Auth**, using your Clerk domain.
6. In the Supabase dashboard SQL Editor, apply each SQL file in `supabase/migrations/` in filename order. The current migrations create profiles, secure profile discovery, and add Buddy requests and accepted buddy relationships. Use a development Supabase project when testing schema changes.
7. Start a web preview with `pnpm dev`. For native development, create and install the EAS development build below, then run `pnpm start`.

The app uses Clerk's session token for Supabase requests and never uses Supabase Auth. Only public/publishable client keys belong in the app. Never add a Clerk secret key or Supabase service-role key to `.env` values consumed by the app, source code, or commits.

## Development checks

```sh
pnpm typecheck
pnpm test
```

## Native development builds

Link the repository to an EAS project once with `npx eas-cli init`, then build both development targets:

```sh
npx eas-cli build --platform all --profile development
```

The `development` profile in `eas.json` creates an Android APK and an iOS simulator build. Configure the Clerk and Supabase public app keys in the EAS build environment as well as in local `.env` for local runs. A development client is required for native modules such as Clerk and SecureStore.
