# LostLink — Full Integration Audit và triển khai Member 2

## Kết quả và phạm vi

- Audit ban đầu: 12/20 route Business có lời gọi HTTP từ UI; thiếu 8 route đóng bài, tạo Claim, danh sách Claim nhận được, chi tiết Claim, accept/reject/cancel và Business Match confirm.
- Sau đợt triển khai này: 20/20 route Business có service và đường dẫn UI. **Handover chỉ hoạt động với Business Match ID đã được API trả về**; chưa thể khôi phục đầy đủ sau reload/đổi tài khoản vì thiếu API đọc trạng thái.
- Theo báo cáo AWS và contract Lambda người dùng cung cấp: 20/20 Business routes JWT connected, 35/35 route toàn hệ thống connected, 20/20 Lambda Active/Successful, 10/10 DynamoDB ACTIVE, 4/4 stream triggers OK. Backend đã tạo MEM2 CANDIDATE với final_score 0.96, matching_score 1.0 và Notification Lambda đã lưu/gửi 2 thông báo. Business Claims và Business Matches đều đang có 0 items tại thời điểm báo cáo.
- Những kết quả trên được cung cấp từ lần kiểm tra AWS trước đó. JSON contract là mẫu từ Lambda, không phải HTTP capture. Kiểm thử tại workspace sử dụng fixture HTTP/WebSocket. Không có E2E mới trên AWS thật. Không gọi API thay đổi dữ liệu bên AWS trong đợt này.
- Giữ cấu hình Business `naj8o6ltee`, AI `74x5iqsyq4`, WebSocket `0697y83j2a/production`, Cognito pool/client và Admin API hiện tại. Giữ bố cục, bảng màu và kiểu thẻ LostLink.

### Quy ước trạng thái

- `VERIFIED`: đã kiểm chứng frontend–backend thật bằng evidence tương ứng. Không dùng build/unit test hay Lambda Active để gán trạng thái này.
- `IMPLEMENTED_UNTESTED`: code có đường dẫn UI/HTTP; có thể có test giả lập nhưng chưa có E2E mới.
- `MISSING`: thiếu chức năng hoặc contract cần thiết để triển khai đúng.
- `MOCK`: dữ liệu hoặc nghiệp vụ giả lập.
- `BROKEN`: phát hiện lỗi cụ thể từ kiểm tra source, không chỉ là nghi ngờ schema.

## 1. Ma trận Business API (20/20 theo contract)

Tất cả route thuộc HTTP API Business, stage `$default`, Cognito Access Token. `memberService.ts` tập trung lời gọi. Các mã nghiệp vụ không được lấy từ AI ID có tiền tố `mem2-`.

| Chức năng | Page/component | Route | Trạng thái frontend | Nguyên nhân / hiện trạng | File triển khai hoặc cần sửa | Contract / evidence còn thiếu | Kịch bản kiểm thử |
|---|---|---|---|---|---|---|---|
| Tạo bài | CreateReportPage | POST /reports | IMPLEMENTED_UNTESTED | Đã tích hợp trước đợt này; người dùng báo đã tạo bài thật trước đó | memberService, CreateReportPage | Capture response hiện tại, timeout/idempotency | A LOST, B FOUND; tạo lỗi không tạo trùng |
| Danh sách | HomePage, LostPage, FoundPage, ReportListPage | GET /reports | IMPLEMENTED_UNTESTED | Cursor riêng cho LOST/FOUND; OPEN; lọc client trên trang đã tải | useMember, memberService | Item schema, quyền đọc giữa hai tài khoản | A/B xem bài nhau, empty + nextToken |
| Chi tiết | ReportDetailPage | GET /reports/{reportId} | IMPLEMENTED_UNTESTED | Chi tiết Business, ảnh ký URL; ID guard tập trung | useMember, memberService, ReportDetailPage | OwnerId, version trên report của người khác và các status | Chi tiết từ feed, search, match; từ chối ID AI |
| Sửa bài | MemberReportForm | PATCH /reports/{reportId} | IMPLEMENTED_UNTESTED | Dùng version GET; refresh 409; chỉ owner OPEN | CreateReportPage, memberService | Response và tác động AI reprocess sau edit | Sửa metadata, stale version, outsider |
| Đóng bài | CloseReportAction, MyReportsPage | POST /reports/{reportId}/close | IMPLEMENTED_UNTESTED | Mới tích hợp; owner OPEN; 3 reason đúng enum; gửi expectedVersion | CloseReportAction, ReportDetailPage, MyReportsPage, memberService | Response đóng bài chưa có mẫu; dùng GET để cập nhật trạng thái | Mỗi reason hợp lệ, RESERVED bị chặn, 409, feed biến mất |
| Presign upload | MemberReportForm | POST /reports/{reportId}/uploads | IMPLEMENTED_UNTESTED | Đã có handler và PUT S3; user báo upload thật thành công trước đó | memberUpload, memberService, s3Upload | Capture requiredHeaders, expiry/CORS | JPEG/PNG/WebP tĩnh, sai file, upload lỗi |
| Confirm ảnh | MemberReportForm | POST /reports/{reportId}/images/confirm | IMPLEMENTED_UNTESTED | Confirm cùng ID; retry giữ tiến độ trong form | memberUpload, memberService | Idempotency sau timeout/refresh; trigger AI sau ảnh confirm | PUT thành công, confirm lỗi, retry cùng imageId |
| URL ảnh | MemberImage | GET /reports/{reportId}/images/{imageId}/url | IMPLEMENTED_UNTESTED | URL HTTPS, refresh 240s, retry | memberService, MemberImage | TTL thực tế, CORS và quyền ảnh | A/B nhìn ảnh, URL hết hạn, 403/404 |
| Bài của tôi | MyReportsPage, ClaimReviewPage | GET /me/reports | IMPLEMENTED_UNTESTED | Danh sách và cursor; nguồn bài FOUND cho incoming claims | MyReportsPage, ClaimReviewPage, memberService | Schema summary, paging | Nhiều trang, trạng thái CLOSED/RESERVED |
| Gửi Claim | ClaimFormPage, ReportDetailPage | POST /reports/{reportId}/claims | IMPLEMENTED_UNTESTED | Mới tích hợp; chỉ FOUND OPEN của người khác; 3 verificationAnswers, không ảnh/proofKeys | ClaimFormPage, ReportDetailPage, memberService | HTTP 201 thật, duplicate/permission errors | A gửi Claim B; kiểm tra length, owner, LOST, duplicate |
| Claim nhận được | ClaimReviewPage | GET /reports/{reportId}/claims | IMPLEMENTED_UNTESTED | Mới tích hợp; từng bài FOUND trong /me/reports có cursor riêng | ClaimReviewPage, memberService | Capture danh sách và 403 outsider | B xem nhiều bài, phân trang độc lập; A không đọc incoming B |
| Chi tiết Claim | ClaimDetailPage, HandoverPage | GET /claims/{claimId} | IMPLEMENTED_UNTESTED | Mới tích hợp; chỉ dùng API để đọc verificationAnswers; optional matchId/handover | ClaimDetailPage, useMemberClaims, memberService | **Thiếu matchId và handover trong contract đang triển khai** | Chủ bài/claimant xem, C 403, reload sau accept |
| Claim đã gửi | ClaimReviewPage | GET /me/claims | IMPLEMENTED_UNTESTED | Tab riêng; cursor; không giả định matchId/claimantId trong summary | ClaimReviewPage, memberService | HTTP capture thật | A xem Claim của mình, items rỗng và nextToken |
| Accept | ClaimDetailPage | POST /claims/{claimId}/accept | IMPLEMENTED_UNTESTED | Owner PENDING; expectedVersion; nhận Business matchId; invalidate cache | ClaimDetailPage, memberService, useMemberClaims | HTTP response thật; GET đọc lại Business Match đang thiếu | B accept; report RESERVED, AWAITING_HANDOVER, 409 |
| Reject | ClaimDetailPage | POST /claims/{claimId}/reject | IMPLEMENTED_UNTESTED | Owner PENDING; chỉ expectedVersion, không reason ngoài contract | ClaimDetailPage, memberService | HTTP response thật | B reject, A thấy REJECTED; version cũ 409 |
| Cancel | ClaimDetailPage | POST /claims/{claimId}/cancel | IMPLEMENTED_UNTESTED | Claimant PENDING hoặc ACCEPTED chưa có bằng chứng xác nhận; backend kiểm tra khi flags chưa có | ClaimDetailPage, memberService | GET handover flags; response có thể có matchId | A cancel pending/accepted chưa confirm; sau confirm phải bị chặn |
| Handover confirm | HandoverPage | POST /matches/{matchId}/confirm | IMPLEMENTED_UNTESTED (có điều kiện) | Body `{}`; matchId chỉ từ accept hoặc optional GET claim; chỉ hiển thị hoàn tất khi backend trả COMPLETED | HandoverPage, useMemberClaims, memberService | **BLOCKER: thiếu GET đọc trạng thái và matchId sau reload/đổi account** | Owner confirm lần 1; sau bổ sung GET, claimant confirm lần 2; outsider 403; test reload |
| History | MemberActivityPage | GET /me/history | IMPLEMENTED_UNTESTED | Phân trang, label event, refetch focus/after action | MemberActivityPage, memberService | HTTP capture event fields | CLAIM_SUBMITTED/ACCEPTED/CANCELLED/HANDOVER/REPORT_CLOSED xuất hiện theo account |
| Business notify | MemberActivityPage | GET /me/notifications | IMPLEMENTED_UNTESTED | Feed riêng AI, readAt null, refresh focus | MemberActivityPage, memberService | HTTP capture; không có realtime/bulk contract | B nhận claim, A nhận accept, reload giữ history |
| Business read | MemberActivityPage | PATCH /me/notifications/{notificationId} | IMPLEMENTED_UNTESTED | Body `{}`, validate notificationId/readAt trả về, refresh feed | MemberActivityPage, memberService | HTTP capture | Đọc một thông báo, giữ trạng thái sau reload, AI ID không dùng ở UI này |

## 2. Ma trận AI & Realtime

| Chức năng | Page/component | Route | Trạng thái | Nguyên nhân / hiện trạng | File cần kiểm tra/sửa | Contract còn thiếu | Test |
|---|---|---|---|---|---|---|---|
| Automatic Matching | MatchesPage | GET /ui/matches?source_system=MEM2 | IMPLEMENTED_UNTESTED | Backend đã tạo CANDIDATE theo báo cáo; UI dùng query invalidation, final/matching/status, filter owner từ Business details | aiMatches, aiReportService, MatchesPage | Capture nested source_report_id và owner schema | A/B thấy match, C không thấy, route detail đúng Business ID |
| Text search | SearchPage | POST /ui/search/text | IMPLEMENTED_UNTESTED | source_system MEM2/LAB, lấy Business detail | aiSearchService, SearchPage | Capture schema results/matches và source_report_id | Query text, source MEM2/LAB, không stale |
| Image/modal search | SearchPage | POST /ui/search/image | IMPLEMENTED_UNTESTED | image/combined, 3 MB JPG/PNG; abort và source filter | aiSearchService, AISearchResultCard | Capture image & combined response | Ảnh và mô tả, loại LAB ở normal UI |
| WS ticket và socket | RealtimeNotifications | POST /ui/ws-ticket; wss /production | IMPLEMENTED_UNTESTED | Backoff, timeout, offline/online, close; test fake socket | realtimeConnection, websocketClient | HTTP ticket field, handshake 101 thật | Hai account, một socket/phiên, reconnect/logout |
| AI persistent | NotificationsPage, NotificationBell | GET /ui/notifications | IMPLEMENTED_UNTESTED | Feed user-scoped, unreadCount, cursor; Lambda đã lưu 2 theo báo cáo | notificationService, NotificationBell | Capture camelCase DTO, recipient ID, cursor | Badge, reload và phân trang |
| AI read | NotificationsPage | PATCH /ui/notifications/{id}/read | IMPLEMENTED_UNTESTED | Mark read và refetch server | notificationService | Capture response/status | Read một, badge giảm |
| AI bulk read | NotificationsPage | PATCH /ui/notifications/read-all | IMPLEMENTED_UNTESTED | Cursor loop, không gọi Business bulk | notificationService | Capture nextCursor thực tế | Bulk nhiều trang, reload |
| MATCH_UPDATED | RealtimeNotifications | WebSocket Frames | IMPLEMENTED_UNTESTED | Dedupe event_id, refresh notification và matches | notificationService, RealtimeNotifications | Frame thực tế type/event_id/envelope | Emit event trùng, query in-flight, hai user update không reload |
| AI Lab tạo/xem status | AILabCreatePage | POST /ui/reports, GET /ui/reports/{id} | IMPLEMENTED_UNTESTED | request_id, polling trạng thái lab (khác polling notifications) | aiReportService, AILabCreatePage | Xác nhận source LAB, processing fields | PENDING → READY/FAILED, retry |
| AI Lab list | AILabReportsPage | GET /ui/reports?source_system=LAB | IMPLEMENTED_UNTESTED | Filter source và prefix; chưa thấy HTTP capture | aiReportService, AILabReportsPage | Filter hỗ trợ hay không, source_system bắt buộc | Không có bài MEM2 trong LAB |
| AI Lab notification isolation | /ai-lab/notifications | GET /ui/notifications | MISSING | Dùng chung feed AI; chưa có source filter/field đủ chắc chắn, MATCH clicks mở /matches | NotificationsPage, notificationService | Source field/filter hoặc route LAB notifications chính thức | LAB events không xuất hiện ở MEM2 và ngược lại nếu API hỗ trợ |
| Processing status MEM2 | ReportDetailPage, MyReportsPage | Chưa có verified read mapping | MISSING | Không có trạng thái READY trên UI nghiệp vụ riêng; backend stream đã chạy theo báo cáo | memberService, các trang report | API đọc processing theo Business report ID, trạng thái sau PATCH/close | Tạo có ảnh READY, edit metadata, đóng bài ảnh hưởng AI |

## 3. Authentication, Admin, Messaging và deployment

| Chức năng | Page/component | API/route | Trạng thái | Hiện trạng | File cần kiểm tra/sửa | Contract/evidence thiếu | Test |
|---|---|---|---|---|---|---|---|
| Login | LoginPage | Cognito signIn | IMPLEMENTED_UNTESTED | Email/password, lỗi lock, challenge mật khẩu tạm | LoginPage, AuthProvider | Phiên AWS thật, challenge config | A/B, sai pass, locked |
| Đăng ký | AccountPage `/register` | signUp, confirmSignUp, resendSignUpCode | IMPLEMENTED_UNTESTED | Họ tên/email, xác minh code | AccountPage | Cognito attributes, password policy | Đăng ký A/B, resend, code sai |
| Quên mật khẩu | AccountPage `/forgot-password` | resetPassword, confirmResetPassword | IMPLEMENTED_UNTESTED | Code và đổi pass | AccountPage | Actual email, challenge | Reset và login lại |
| Admin temporary password | LoginPage | confirmSignIn | IMPLEMENTED_UNTESTED | NEW_PASSWORD_REQUIRED được xử lý; challenge khác chỉ hiển thị lỗi | LoginPage | Các challenge đang bật thật | Admin tạo user, nhập pass mới |
| Logout/session/role | AuthProvider, GuestRoute, ProtectedRoute, AdminRoute | Cognito JWT, signOut | IMPLEMENTED_UNTESTED | Check sub/token_use/groups; account-keyed cache; UI guard không thay thế authorization server | AuthProvider, ApiQueryProvider, authRole, routes | Active token sau lock, role group casing, backend 403 | Logout A→B, refresh token, guest vào URL bảo vệ, user gọi Admin API bị từ chối |
| Tên tài khoản | Navbar, AdminPage | fetchAuthSession, fetchUserAttributes | IMPLEMENTED_UNTESTED | Name/email fallback, query theo ID | useAccountDisplayName | Claims/attrs của tài khoản thật | Hiển thị A/B đúng tên, reload |
| Admin đọc user | AdminUsersPanel | GET /admin/users | IMPLEMENTED_UNTESTED | next_token, list/filter | adminService, AdminUsersPanel | DTO users/roles/enabled; authorizer | Admin pagination, User 403 |
| Admin tạo user | AdminUsersPanel | POST /admin/users | IMPLEMENTED_UNTESTED | Gửi email; mời bằng mật khẩu tạm | adminService | Response, invite, permission | Admin tạo, user đăng nhập lần đầu |
| Admin lock/unlock | AdminUsersPanel | PATCH /admin/users/{username}/status | IMPLEMENTED_UNTESTED | enabled boolean; chỉ USER trên UI | adminService, AdminUsersPanel | Backend enforce role, revoke phiên hiện có | Admin khóa/mở khóa, không khóa Admin trái quyền |
| Admin Overview | AdminPage | Chưa có API thống kê | MOCK | Số liệu chart/card hardcoded có banner | AdminPage | Metrics API & scope | Đối chiếu DynamoDB/backend thay đổi sau thao tác |
| Admin Reports | AdminPage | Chưa có Admin report API | MOCK | RPT giả | AdminPage | List/filter/admin permissions | Báo cáo thật theo trang |
| Admin Matching | AdminPage | Chưa có Admin matching API | MOCK | MAT giả | AdminPage | Admin match DTO | Score/status thật |
| Admin AI Processing | AdminPage | Chưa có Admin processing API | MOCK | trạng thái/thời gian giả | AdminPage | Admin processing matrix | Chuyển READY/FAILED thật |
| Chat/Messaging | MessagesPage, ChatPanel | `/messages`, `/messages/:id`; không có API chat trong 20 routes | MISSING | Route backendPending; không gửi/đọc chat thật. Legacy messageService in-memory | MessagesPage, ChatPanel, messageService | GET conversations/messages, send, role, realtime contract | Hai bên ACCEPTED chat, outsider deny; sau COMPLETED xử lý theo quy định |
| Deployment | amplify.yml, amplify.jsonc, vite.config.ts | npm ci/build/dist | IMPLEMENTED_UNTESTED | Build local pass; .env.local ignored; SPA route config trong repo | amplify.yml, env.ts, .env.example | Actual Amplify env vars và rewrite rules/domain | Build production, direct /claims/:id reload, kiểm tra endpoint mới |
| GitHub Actions | `.github/workflows` | Không thấy workflow trong checkout | MISSING | Chưa có evidence CI ở repo local; không kết luận remote | Cần thống nhất pipeline | Remote CI status, branch policy | chạy CI build/lint/test trước deploy |

## 4. Phát hiện cụ thể từ audit ban đầu và xử lý

| Phát hiện | Trạng thái trước | Xử lý trong đợt này |
|---|---|---|
| ReportDetailPage cho non-owner một nút disabled cả LOST/FOUND | MISSING | Chỉ FOUND OPEN non-owner có Claim; LOST OPEN có link đăng FOUND, không tạo Claim cho LOST |
| Route `/reports/:id/claim`, `/handover/:id` render ContractPendingPage; `/claims` là activity list | MISSING | Gắn ClaimFormPage, ClaimReviewPage, ClaimDetailPage (`/claims/:claimId`), HandoverPage |
| MyReports row có icon xóa disabled, thiếu API close | MISSING | Thay bằng đóng bài với reason enum và version; owner OPEN |
| Claim legacy nhận proof ảnh, claimantId, itemFeatures, reason; status APPROVED khác ACCEPTED | MOCK | UI sử dụng 3 field verificationAnswers; typed Member claim status riêng; giữ code mock để test cũ |
| `useMember.memberCard` cắt UTC bằng slice(0,10), ngày địa phương bị lùi ngày | BROKEN | Đã sửa chuyển về lịch địa phương, tái hiện audit: ngày 20/12/2026 00:00 UTC+7 thành 19/12/2026T17:00Z và trước đó hiện 19/12 |
| ReportCard chỉ nhận COMPLETED từ mock; thiếu RESERVED/RESOLVED/CLOSED | BROKEN | Bổ sung nhãn theo trạng thái Business |
| `memberService.reportPath` trước đây nhận trực tiếp ID AI khi nhập URL | BROKEN | Guard từ chối `mem2-` tại service; giữ mapping `source_report_id` ở AI adapter |
| Business notification chỉ hiện danh sách đơn giản, chưa phân biệt readAt null rõ ràng | IMPLEMENTED_UNTESTED | Bổ sung verified DTO, label event, tách AI/Business; refetch focus; không bulk hoặc WS giả |
| AI LAB và normal cùng notification store, click LAB match chuyển `/matches` | MISSING | Giữ AI API/WS theo yêu cầu; cần thêm contract source notification trước khi tách |
| Report confirm retry chỉ lưu progress khi form còn mounted | IMPLEMENTED_UNTESTED | Chưa có contract để phục hồi upload chưa xác nhận sau reload; edit hiện chỉ xem ảnh đã có |
| Parsing report page chỉ kiểm tra items/cursor; DTO field khác có thể sai | IMPLEMENTED_UNTESTED | Cần response thực tế để bổ sung runtime schema, tránh đoán |
| AI request dùng source filter, nhưng source_system optional từ response; owner filter dựa trên Business detail | IMPLEMENTED_UNTESTED | Không chỉnh payload ngoài contract hiện có; cần kiểm tra actual response, đặc biệt row source_report_id và ownerId |
| UI Guard và query cache phân theo user, nhưng cancellation của HTTP mutation lúc logout chưa đầy đủ | IMPLEMENTED_UNTESTED | Cần kiểm thử chuyển phiên trong lúc mutation; backend enforce chủ thể JWT |

### Mock / placeholder / code không dùng

Audit trước thay đổi: 88 file `.ts/.tsx`, 71 reachable từ `main.tsx` theo graph import (gồm type/dormant), 17 không reachable. Các file `components/common/ClaimEvidence.tsx`, `ClaimStatusBadge.tsx`, `EditReportForm.tsx`, `ReportStatusBadge.tsx`, `DemoBanner.tsx`, `hooks/useBackend.ts`, `pages/claims/ClaimFormPage.tsx`, `ClaimReviewPage.tsx`, `pages/handover/HandoverPage.tsx`, các Mock pages, `services/api/backend.ts`, `dataSource.ts`, `reportManagementService.ts`, `searchService.ts` là nhóm legacy trước đó. Ba page Claim/Handover đã được chuyển thành UI thật và gắn route. Các module mock còn lại giữ cho regression tests; production `/messages` ép `backendPending` và chưa bật chat. `api/backend.ts` là adapter cũ, nhánh API trả `API_NOT_IMPLEMENTED`, không được các trang hiện hành dùng. `MockMatchesPage.tsx` tự import chính nó khi bật mock, là lỗi dormant; không bật lại. `src/pages/search/SearchPage.tsx.bak` chứa giao diện mock cũ và không phải route runtime. `ContractPendingPage.tsx` không còn là route nghiệp vụ đang hoạt động.

Không tìm thấy TODO/FIXME trong source runtime bằng tìm kiếm text; các placeholder đáng chú ý là Admin mock và Chat backendPending. Admin mock có banner rõ. Không thấy runtime sử dụng endpoint Member cũ `7xkx679s4k`; chỉ còn trong tài liệu lịch sử `DUAL-BACKEND-INTEGRATION.md`. Admin URL hardcode ở service là cấu hình hiện có, theo yêu cầu giữ nguyên. Các API Business/AI/WS dùng `env.ts`. `.env.local` có cấu hình mới, được Git ignore; phải kiểm tra Amplify env trước release.

## 5. Danh sách file chỉnh sửa trong đợt triển khai Claim/Business

| Nhóm | File |
|---|---|
| API & DTO | `src/services/memberService.ts` |
| State & cache | `src/hooks/useMemberClaims.ts`, `src/hooks/useMember.ts` |
| Routes/Claim | `src/App.tsx`, `src/pages/claims/ClaimFormPage.tsx`, `ClaimReviewPage.tsx`, `ClaimDetailPage.tsx` |
| Handover | `src/pages/handover/HandoverPage.tsx` |
| Reports | `src/pages/reports/ReportDetailPage.tsx`, `src/pages/profile/MyReportsPage.tsx`, `src/components/common/CloseReportAction.tsx`, `ReportCard.tsx` |
| Notifications & history | `src/pages/profile/MemberActivityPage.tsx`, `src/pages/notifications/NotificationsPage.tsx`, `src/components/common/NotificationBell.tsx` |
| Test/report | `tests/dual-backend.test.mjs`, `docs/FULL-INTEGRATION-AUDIT.md` |

## 6. Kiểm thử và giới hạn còn lại

Sau cập nhật: `npm run build` đạt (bundle >500 kB là warning); `npm run lint` đạt với 8 warning React hiện có; `npm test` 40/40 đạt; `git diff --check` đạt. 5 test mới bao phủ body đúng 3 field, giới hạn field, cursor sent/received, optional handover, expectedVersion/409, match confirm body rỗng và ID, close reason, notification readAt. Những test còn lại gồm các adapter giả lập; test mock chat/claim cũ không chứng minh nghiệp vụ mới gọi Lambda thật.

### Contract/evidence còn cần

1. **P0:** mở rộng GET `/claims/{claimId}` trả `matchId` và `handover` gồm status, ownerConfirmed, claimantConfirmed, version cho các bên được phép, kể cả sau reload. Frontend adapter optional đã có; hiện có thể dùng matchId từ response accept trong cache phiên hiện tại. Không có route GET Business Match detail và không dùng POST confirm để đọc.
2. Actual HTTP capture của 8 route mới và `/me/claims`, `/me/history`, `/me/notifications`/PATCH. Contract từ source đã đủ để code nhưng cần replay với A/B để xác minh thật.
3. Capture `/ui/matches?source_system=MEM2`, hai search response, ticket field đã che, handshake 101, frame MATCH_UPDATED, notifications read/read-all; chưa tự suy ra schema khác.
4. Admin API actual 403/lock JWT behavior, Domain/Amplify environment và SPA rewrite; GitHub Actions thực tế.
5. Contract cho Chat, Admin metrics/list, Business AI processing/reprocess sau PATCH và close. Nếu cần thông báo Business realtime hoặc bulk read, backend chưa cung cấp contract; hiện UI dùng refresh khi mở, focus và sau mutation.

### Checklist hệ thống — 1/37 (kiểm tra local); 0 kịch bản E2E mới

Authentication
- [ ] Đăng ký tài khoản A và B
- [ ] Đăng nhập hai tài khoản
- [ ] Quên và đặt lại mật khẩu
- [ ] Đăng xuất và đổi tài khoản
- [ ] Kiểm tra tài khoản bị khóa

Reports
- [ ] A tạo bài LOST có ảnh
- [ ] B tạo bài FOUND có ảnh
- [ ] Hai tài khoản xem được bài của nhau
- [ ] Xem chi tiết và ảnh
- [ ] Chỉnh sửa bài đăng
- [ ] Xem bài đăng của tôi

AI
- [ ] Cả hai bài đạt READY
- [ ] Automatic Matching tạo CANDIDATE
- [ ] Trang Đề xuất hiển thị match
- [ ] Tìm kiếm bằng văn bản
- [ ] Tìm kiếm bằng hình ảnh
- [ ] Không lẫn dữ liệu mock

Claim & Handover
- [ ] A gửi yêu cầu nhận đồ (3 field, đúng FOUND OPEN)
- [ ] B nhận và xem yêu cầu (owner-only, chi tiết answers)
- [ ] Kiểm thử từ chối hoặc hủy yêu cầu (version và 409)
- [ ] B chấp nhận yêu cầu hợp lệ (matchId Business, report RESERVED)
- [ ] Xác nhận bàn giao theo nghiệp vụ (2 bên; hiện cần GET mở rộng để đọc lại trạng thái)
- [ ] Kiểm tra trạng thái bài đăng (RESOLVED và riêng test đóng bài CLOSED)
- [ ] Xem lịch sử hoạt động

Notification
- [ ] Hai tài khoản nhận thông báo AI
- [ ] Badge cập nhật không cần reload
- [ ] Nhận thông báo Claim/Handover
- [ ] Đánh dấu một thông báo đã đọc
- [ ] Đánh dấu tất cả đã đọc (AI; Business chỉ từng thông báo)
- [ ] Reload vẫn giữ lịch sử
- [ ] WebSocket tự kết nối lại

Admin & Deployment
- [ ] Admin quản lý tài khoản
- [ ] User không truy cập được Admin API
- [x] Build và test frontend (local)
- [ ] Kiểm tra GitHub Actions
- [ ] Deploy Amplify
- [ ] Kiểm thử lại trên domain chính thức

## 7. Thứ tự hoàn thiện còn lại

1. Xác nhận backend contract bổ sung cho Handover read. Trong lúc chờ, kiểm thử Claim create/list/detail/reject/cancel/accept và close với A/B riêng.
2. Kiểm thử Handover hai phía và sau reload, permission/409/duplicate/request timeout; đối chiếu trạng thái Report, Claim, Business Match và Activity.
3. Đối chiếu AI real response và WebSocket Frames, thực hiện luồng A/B LOST/FOUND→READY→CANDIDATE→badge/match refresh. Tách nguồn LAB/Business dựa trên contract thật.
4. Kiểm tra auth, Admin user management và các API authorization. Chốt phạm vi chat/Admin statistics, luồng AI reprocessing và notification source contract.
5. E2E checklist, loại bỏ code demo khỏi production entry khi không còn cần; CI và deployment sau xác nhận riêng.

Không có thay đổi tài nguyên AWS, IAM, Cognito, commit, push hoặc deploy Amplify trong đợt này.

## 8. Cập nhật frontend cho GET Claim Detail mở rộng

Frontend đã chuẩn bị đọc `matchId` và `handover` (`status`, `ownerConfirmed`, `claimantConfirmed`, `version`). Mở lại trang luôn refetch Claim Detail; sau POST confirm, refetch Claim Detail và Business Report, đồng thời invalidate cache danh sách/hoạt động. Không dùng kết quả confirm để giả lập version Claim. Nguồn ID luôn là Business API; dữ liệu null/thiếu vẫn được hiển thị là chưa có, không suy diễn từ AI. Tiến độ được tính từ hai Boolean, nhưng hoàn thành chỉ theo `status: COMPLETED`.

Kiểm thử giả lập mở rộng mô phỏng hai tài khoản, reload, tiến độ 0/50/100%, quyền outsider 403, dữ liệu cũ và trạng thái report RESERVED → RESOLVED. Build và lint đạt, 42/42 test đạt. Backend Lambda mở rộng chưa được xác minh triển khai thực tế theo thông tin mới nhất của người dùng; cần chạy plan/deploy phía AWS và kiểm tra GET thực tế trước khi đánh dấu E2E VERIFIED. Layout Handover được giữ nguyên.

## 9. Phạm vi cập nhật: bỏ chức năng nhắn tin

Theo quyết định của người dùng, nhắn tin giữa hai bên nằm ngoài phạm vi LostLink. Nút Tin nhắn đã được bỏ khỏi thanh điều hướng; các đường dẫn cũ chuyển đến tab Nhận đồ và hoạt động trong Thông báo. Các thông báo AI, yêu cầu nhận đồ và tiến độ bàn giao tiếp tục dùng các chức năng hiện có. Không cần triển khai API chat; các module giả lập cũ chỉ được giữ lại để phục vụ kiểm thử lịch sử. Mục Messaging trong ma trận audit là ghi nhận trước quyết định này, không phải chức năng cần hoàn thiện.
