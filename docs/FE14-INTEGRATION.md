> Historical FE14 notes. Current architecture and validation: [Dual backend integration](DUAL-BACKEND-INTEGRATION.md).

# FE14 — Integration foundation

The app remains in mock mode (`VITE_USE_MOCK=true`). Business API endpoints,
response schemas, upload authorization and WebSocket authentication are not yet
provided. No endpoint names or WebSocket event protocols are assumed.

## Run locally

Use Node.js 24 or newer for the test runner's TypeScript stripping API.
From `D:\AWS\frontend`:

```powershell
npm.cmd run build
npm.cmd run lint
npm.cmd test
npm.cmd run dev
```

Copy `.env.example` to `.env.local` only when setting up a new checkout. Preserve
existing Cognito values. Set a blank `VITE_WS_URL` until a backend URL is supplied.
Vite variables are public browser configuration; never put AWS secret keys in them.

## Implemented

- `config/env.ts`: mock/API selection, HTTP timeout and endpoint configuration.
- `services/api/apiClient.ts`: Axios client with Cognito access token lookup on
  each request, relative API URLs and normalized failures. Token type must be
  confirmed against the backend authorizer contract before connecting real APIs.
- `services/api/backend.ts`: asynchronous adapter over all existing mock modules.
  Every API implementation explicitly rejects with `API_NOT_IMPLEMENTED`.
- `hooks/useBackend.ts`: query and mutation hooks for reports, search, matches,
  claims, handover, notifications and messages. Successful mutations invalidate
  queries under `['lostlink']`. Missing detail results are represented by `null`
  in query hooks, because Query does not allow `undefined` query data.
- `ApiQueryProvider`: new QueryClient and component tree for each authenticated
  user identity, including guest, so account changes discard previous cache/drafts.
- LOST/FOUND lists use queries with loading, failure and retry UI. Create Report
  awaits its mutation before navigation and disables submission while pending.
- `s3Upload.ts`: validates images and uploads using a backend-provided presigned
  HTTPS PUT URL. It omits session credentials and returns the durable object key.
- `websocketClient.ts`: explicit connect/disconnect, status, JSON send/receive and
  configured destination checks. Nothing connects automatically.

The other screens continue to use their synchronous mock services as requested.
**Do not enable API mode for the entire application yet.** Image selection remains
a local preview; there is no real S3 upload or Bedrock search from these screens.

## Automated validation

`npm.cmd test` covers the previous business rules and adds:

- Complete mock adapter flow: FOUND + LOST → matching/search → Claim → approval →
  messages → two-way handover → COMPLETED → chat locked and notifications read.
- Every API placeholder rejects without falling back to mock data.
- Token changes between requests, removal of stale Authorization headers,
  destination checks and HTTP error normalization, using an Axios test adapter.
- Image size/type checks, upload headers, successful PUT, failed response,
  network failure and cancellation, using a simulated fetch implementation.
- WebSocket destination, connection status, duplicate connects, JSON parsing,
  sending, disconnect and stale event handling, using a simulated socket.

These are local automated integration tests, **not browser or AWS E2E tests**.

## Browser checks still required

Use accounts A and B sequentially in one tab without refreshing in mock mode:

1. Sign in as A. Create FOUND. Confirm it appears in FOUND and My Reports.
2. Sign out and sign in as B. Confirm A's personal results/drafts are absent.
3. Create LOST, open Matches and send a Claim for A's FOUND.
4. Switch to A, approve the Claim and send a message from Claim Review.
5. Switch to B, open Messages and reply.
6. Switch to A, confirm handover (50%). Switch to B, confirm receipt (100%).
7. Confirm FOUND is COMPLETED, chat is read-only and notifications reach both users.
8. Verify loading/error/retry on the LOST/FOUND list and pending state on submission.
9. Verify keyboard interaction and mobile layouts.

Cognito registration, email verification, password reset and account cache behavior
still need browser testing. Real AWS E2E requires two independent devices/browsers.

## Backend contract needed

| Area | Agreement required |
| --- | --- |
| HTTP/auth | Base URL, routes/methods, access vs ID token, authorizer requirements |
| Reports | List/detail/create/update/delete/my reports, IDs, pagination |
| Uploads | Presigned PUT vs POST, signed headers, object key and authorized view URLs |
| Search/matches | Text/image/combined request and response schemas, vector results |
| Claims | Create/detail/sent/received, evidence authorization, approval/rejection |
| Handover | Confirmation roles, idempotency and transactional report completion |
| Notifications | List, unread count, read/read-all and event schemas |
| Chat | Conversations, message history, ordering and pagination |
| WebSocket | Endpoint, authentication at connect, event names/payloads |
| Shared | Status enums, timestamps/timezones, errors, request IDs and permissions |

After receiving this contract, implement API adapter methods, map backend DTOs to
frontend types, migrate remaining screens and subscriptions to queries/events, add
presigned uploads and WebSocket lifecycle tied to sign-in/out, then run real E2E.

## Git

The current workspace is not a Git checkout, so commit/push cannot run here.
When a checkout is available, review changes, run `git check-ignore .env.local`,
stage the source/tests/docs, `.env.example`, `.gitignore` and package files, then
commit and push to the intended branch. Never stage `.env.local`.
