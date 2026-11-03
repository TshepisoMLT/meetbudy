# MeetBudy

MeetBudy is a mobile app for developers and tech people to meet collaborators, mentors, co-founders, and dev friends. This repository now contains the first Expo app increment: Clerk email authentication and a Supabase profile stub. Onboarding and discovery are the next increments.

- **Platforms:** iOS and Android (Expo, React Native)
- **Auth:** Clerk email and password, with email verification
- **Data:** Supabase Postgres, using Clerk session tokens and row-level security
- **Builds:** EAS development builds (iOS simulator and Android APK)

The product decisions and full roadmap are in [docs/PLAN.md](docs/PLAN.md).

## Local setup

1. Install Node.js 20 or newer and run `npm install`.
2. Copy `.env.example` to `.env` and fill in the Clerk publishable key and Supabase publishable key.
3. In Clerk, enable email and password sign-in, require email verification, and set the password minimum to 8 characters.
4. In Clerk session token customization, add the claim `role: authenticated`.
5. In Supabase, add Clerk under **Authentication → Sign In / Providers → Third-party Auth** using your Clerk domain.
6. Apply `supabase/migrations/20261103000000_create_profiles.sql` to the Supabase project.
7. For a first run, create the development builds below. Once the development client is installed, run `npm start` to launch Expo.

The Supabase project URL is already set in `.env.example`. Do not put a Clerk secret key or Supabase service-role key in the app. The app uses the Clerk session token for Supabase requests and never calls Supabase Auth.

## Development builds

Log in to EAS and link this project once with `npx eas-cli init`. Then run:

```sh
npx eas-cli build --platform all --profile development
```

The development profile creates an Android APK and an iOS simulator build. EAS needs the public app keys configured in its build environment as well as in a local `.env` for local runs. The app uses a custom development client because Clerk and SecureStore need native modules.

Run `npm run typecheck` to check TypeScript.
