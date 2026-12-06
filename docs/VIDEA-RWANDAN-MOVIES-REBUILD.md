# Videa Rwandan Movies Rebuild

## Product requirements

- Videa is a free-to-watch Rwandan movies discovery platform.
- During registration, a new user chooses Viewer or Creator.
- Creator accounts activate immediately; no creator subscription is required.
- Admin remains a protected system role and cannot be self-selected.
- Creators submit YouTube videos as movie listings.
- YouTube remains the only movie playback/source integration for this phase.
- Preserve the existing YouTube Data API integration, API-key environment configuration, video IDs, metadata retrieval, thumbnails, and existing useful discovery code.
- Registered viewers can watch published listings for free.
- Creator submissions are moderated before appearing in the public catalogue.
- Only content the creator is authorized to submit and promote may be published.
- Keep the production domain https://videapro.site/.

## Repository baseline

- Branch audited: main
- Framework: Next.js 15 / React 19
- Database: MongoDB + Mongoose
- Authentication: Google OAuth access-token verification and JWT cookie
- Existing core models: User, Video, WatchProgress, Earning, Deposit, Withdrawal, SubscriptionPayment, PlatformSetting, VisitorEvent
- Existing YouTube modules: lib/youtube.js, app/api/youtube-search, app/api/creator/youtube-details, app/api/youtube-playlist, app/api/youtube-subscription
- Existing creator submission endpoint: app/api/creator/videos
- Existing viewer catalogue: app/videos
- Existing player: app/watch/[id]
- Existing admin: app/admin and app/api/admin

## Initial audit findings

1. User already has viewer, creator and admin roles, but also contains legacy role and reward/subscription fields.
2. Video already stores YouTube URL, YouTube ID, channel metadata and duration.
3. Creator API currently enforces paid subscription status, promotion limits, duration limits and reward-point calculations.
4. Google sign-in currently requests the YouTube read-only OAuth scope for subscription verification. Review whether this scope is still needed; retain the YouTube Data API key integration independently.
5. Watch page and watch-progress/session APIs contain earning and YouTube subscription verification behavior.
6. Public movie catalogue and homepage currently use reward-oriented labels and sorting.
7. Admin dashboard currently aggregates deposits, withdrawals, creator payments and earnings.
8. Existing CSS and reusable movie/video cards should be reviewed before replacing the UI.

## Migration safeguards

- Work on this feature branch; do not directly modify main during the initial rebuild.
- Do not remove YouTube Data API integration or its configuration.
- Do not expose or rotate production secrets as part of code migration.
- Do not delete existing MongoDB collections or user records.
- Preserve existing Google sign-in and existing administrator access.
- Make database changes backward-compatible where practical.
- Public catalogue must show only moderated/published listings.
- Creator activation is immediate, but publication is subject to moderation and rights checks.
- Do not use unauthorized downloading, proxying, or rehosting of YouTube videos. Playback should use YouTube's supported embedded player and policies.

## Implementation sequence

1. Complete source and route audit.
2. Design backward-compatible User and Video schema changes.
3. Refactor registration to select Viewer or Creator and remove paid creator gating.
4. Refactor creator YouTube search/submission and moderation workflow.
5. Refactor public catalogue, homepage, movie details and watch experience.
6. Remove earning, wallet and subscription experiences without deleting unrelated analytics or admin security.
7. Rebuild admin moderation and platform analytics.
8. Test build, auth, role access, YouTube search, submissions, embeds, and production configuration before deployment.


## Movie identity index migration

Movie titles are not unique: different films may share a title. The application now identifies duplicate submissions by YouTube video ID and keeps a normal, non-unique title lookup index.

Before deploying this schema change against an existing MongoDB database, run the one-time migration from a trusted environment with the intended `MONGODB_URI`:

```bash
node scripts/migrate-video-indexes.mjs
```

The migration checks for duplicate non-empty YouTube IDs before changing indexes. If duplicates are found, it stops and lists the IDs that need manual review. It then removes the obsolete `unique_normalized_video_title` index, creates a non-unique `titleKey` index, and creates a unique partial index for non-empty `youtubeId` values. It does not delete or modify movie documents.
