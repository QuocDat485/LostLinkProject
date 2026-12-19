# LostLink: Member 2 + AI Lab

## Architecture

The main application uses Member 2 (`https://7xkx679s4k.execute-api.ap-southeast-2.amazonaws.com`).
AI Lab uses the independent AI HTTP API (`https://74x5iqsyq4.execute-api.ap-southeast-2.amazonaws.com`).
The existing Cognito pool, access-token authentication, Admin API and Admin/User guards are unchanged.
No AWS resources, cross-account Streams, Organizations policies or permissions were changed.

Member report IDs are used only with `/reports` and `/me` on Member 2.
AI report IDs are used only with `/ui` on AI. Creating a report never writes to both APIs.
Member reports are not represented as indexed by AI.

## Main application

- Home requests LOST and FOUND separately, with separate React Query cursors, deduplicates by `reportId`, and sorts by descending `createdAt`.
- LOST/FOUND pages request only their own type. Filters operate on loaded pages, as stated in the UI.
- Requests use only `type`, `status=OPEN`, `limit` and opaque `nextToken`; no invented server-side keyword/category/location filters.
- POST `/reports` sends exactly `type`, `title`, `description`, `category`, `location`, `occurredAt`. `ownerId` comes from JWT, never the create payload.
- Creation accepts up to five static JPEG/PNG/WebP images, each at most 5 MiB / 12 MP.
- Images upload after report creation: POST uploads -> raw PUT with backend signed headers (including `If-None-Match`) -> POST images/confirm.
- Failed PUT/confirm preserves the created report ID. Confirm retry reuses the uploaded image ID; confirmed images are skipped. An ambiguous create response disables resubmission and directs the user to My Reports.
- Images are displayed through the signed download URL endpoint; URLs refresh before the five-minute expiry and can be retried explicitly. No public S3 URL is constructed.
- PATCH sends `expectedVersion` and editable fields only. HTTP 409 requests fresh detail data and never automatically resubmits edits.
- My Reports uses `/me/reports` summaries, loads corresponding details for images/metadata, and links to the detail page for editing.
- Member notifications, history and claim summaries use separate `/me` endpoints and query keys. Mark-read encodes opaque notification IDs. No Member read-all or total unread-count API is assumed.
- Empty pages with a non-null cursor still offer Load More.
- Creating/reviewing claims, closing reports, handover and chat have no verified write contracts. Those legacy mock routes show an explicit integration-pending screen; `/claims` supports the verified summary list.
- Guests are prompted to sign in to view Member data because this API requires access tokens.

## AI Lab

Protected routes: `/ai-lab/create`, `/ai-lab/reports`, `/ai-lab/search`, `/ai-lab/matches`, `/ai-lab/notifications`.
Existing text, image and combined search contracts are preserved. AI creation and processing polling retain PENDING, PROCESSING, READY and FAILED, and the image-analysis view.
Legacy `/search` preserves its query string when redirecting into AI Lab; `/matches` redirects to AI Lab.

WebSocket URL: `wss://0697y83j2a.execute-api.ap-southeast-2.amazonaws.com/production`.
The existing POST `/ui/ws-ticket`, single-use ticket connection, MATCH_UPDATED deduplication, reconnect, GET `/ui/notifications` synchronization and logout cleanup remain in place.
Member notifications never replace or enter that AI history. AI notification links resolve only into AI Lab, never Member report or claim routes.
The AI notification bell is labeled AI Lab. The global Demo Mode banner and live/mock screen selectors were removed from production routes.
Legacy mock business modules remain for local regression tests and are no longer re-exported by the AI persistent-notification module.

## Cache and identity

Member keys start with `['lostlink', 'member2']`; AI history is owned by its dedicated AI service.
A new QueryClient and component tree is still created whenever the signed-in identity changes.
Temporary AI search images are cleared on identity-tree cleanup.

## Configuration

`.env.example` documents independent Member/AI endpoints and the exact WebSocket `production` stage.
The ignored `.env.local` received only the supplied WebSocket URL; existing Cognito values were retained.
`VITE_USE_MOCK` does not control production Member/AI routes; legacy local adapters can still use it in tests.
Admin user creation and lock/unlock services and their UI were not modified.
The pre-existing uncommitted `src/pages/auth/LoginPage.tsx` change was preserved and is not part of this implementation.

## Validation

- `npm run build`: passes; Vite reports a bundle-size warning (>500 kB).
- `npm run lint`: passes with existing React warnings (effects, cleanup ref and render-time Date), including preserved AI screen logic.
- `npm test`: 31 passing tests (19 existing business/integration tests and 12 dual-backend regression tests).
- `git diff --check`: passes.

New coverage: exact Member payloads, presign -> PUT -> confirm, partial failure retries without duplicate report creation, version conflict without mutation retry, separate pagination and empty pages, personal API paths, signed images, API failure without mock fallback, image limits, home deduplication/order, AI create/status/matches, three AI search modes, AI persistent history/event deduplication/logout cleanup, source-safe notification links and documented HTTP errors.

These are automated tests using simulated HTTP, FileReader, S3 and socket dependencies. They do not prove deployed Lambda execution or actual Cognito/S3/WebSocket interoperability.
Browser checks were attempted twice, but the local computer-use connection failed with `native pipe unavailable`. Authenticated browser/AWS end-to-end checks (including actual Lambda processing, image upload, WebSocket receipt, and Admin create/lock/unlock) remain to be run with a working browser session. No claim is made that those live checks passed.

## Files changed

Application/navigation:
- `.env.example`; ignored `.env.local` (WebSocket URL only)
- `src/App.tsx`
- `src/layouts/MainLayout.tsx`
- `src/context/ApiQueryProvider.tsx`
- `src/components/common/Navbar.tsx`
- `src/components/common/NotificationBell.tsx`
- `src/components/common/ReportCard.tsx`
- `src/components/common/MemberImage.tsx` (new)
- `src/constants/report.ts`
- `src/types/report.ts`

Member functionality:
- `src/services/memberService.ts` (new)
- `src/services/memberUpload.ts` (new)
- `src/hooks/useMember.ts` (new)
- `src/pages/home/HomePage.tsx`
- `src/pages/reports/ReportListPage.tsx`
- `src/pages/reports/CreateReportPage.tsx`
- `src/pages/reports/ReportDetailPage.tsx`
- `src/pages/reports/ContractPendingPage.tsx` (new)
- `src/pages/profile/MyReportsPage.tsx`
- `src/pages/profile/MemberActivityPage.tsx` (new)

AI and legacy mock isolation:
- `src/pages/ai/AILabLayout.tsx` (new)
- `src/pages/ai/AILabCreatePage.tsx` (moved AI flow)
- `src/pages/ai/AILabReportsPage.tsx` (moved AI flow)
- `src/pages/search/SearchPage.tsx`
- `src/pages/matches/MatchesPage.tsx`
- `src/pages/notifications/NotificationsPage.tsx`
- `src/services/aiReportService.ts` (new)
- `src/services/aiSearchImage.ts` (new)
- `src/services/aiSearchService.ts`
- `src/services/api/aiClient.ts`
- `src/services/api/apiError.ts`
- `src/services/notificationService.ts`
- `src/services/api/backend.ts`
- `src/services/claimService.ts`
- `src/services/reportManagementService.ts`

Tests/documentation:
- `tests/dual-backend.test.mjs` (new)
- `tests/fe12.test.mjs` and `tests/fe13.test.mjs` (legacy mock imports only)
- `docs/FE14-INTEGRATION.md` (historical notice)
- `docs/DUAL-BACKEND-INTEGRATION.md` (this report)

No commit, push or deployment has been performed.

## UI restoration after integration

Restored the existing LostLink visual structure instead of the simplified integration screens:
- Create/edit: original type-selection cards, two-column information/upload layout, image preview, original privacy panel and action bar.
- Detail: original breadcrumb, two-column image/information cards, icon-based metadata and related-report cards; actions still respect verified API capabilities.
- My Reports: original management header, statistic cards, filter controls and horizontal report rows; metadata/images come from Member detail calls.
- Navbar: removed the extra activity text and inline AI bell label that widened the header; AI notifications remain identified by the bell tooltip and AI Lab routes. Member activity is available through the existing claims/activity tabs.
- Home/list: restored the original five category tiles, image sizing and spacing; pagination is placed below results instead of above the content.

API clients, Cognito configuration, Admin controls, backend separation and AWS resources were not changed by this UI restoration. Build, lint, all 31 tests and diff whitespace checks passed again. Browser visual verification remains blocked by the unavailable native computer-use pipe.
