# LostLink – kiểm tra tích hợp MEM2 và AI

## Trạng thái

Frontend đã được cập nhật và kiểm thử bằng HTTP/WebSocket giả lập. Việc kiểm thử AWS thật vẫn cần Network Response và WebSocket Frames từ phiên Cognito đã đăng nhập. Công cụ trình duyệt hiện không kết nối được (`native pipe unavailable`). Không sử dụng mẫu giả lập làm bằng chứng handshake 101 hay schema backend thật.

Backend đã được người dùng xác nhận đồng bộ MEM2, tạo CANDIDATE (semantic 1.0, final 0.96) và Notification Lambda lưu/gửi hai thông báo. Những kết quả này là thông tin do người dùng cung cấp.

## Nguyên nhân tìm thấy trong frontend

- `RealtimeNotifications` gọi refresh lịch sử AI nhưng không invalidation dữ liệu Đề xuất. `MatchesPage` trước đó chỉ gọi GET khi mở trang hoặc bấm Làm mới.
- Kết nối cũ dùng interval kiểm tra mỗi 15 giây, thay socket đang hoạt động sau 240 giây, ngừng thử sau năm lỗi, chưa xử lý offline và thời gian chờ handshake riêng.
- Refresh token có thể làm MainLayout bị tháo khỏi cây React và tạo lại socket. Token refresh thường xuyên nay giữ cây giao diện đang hoạt động.
- Các request Đề xuất và Tìm kiếm AI trước đây chưa gửi `source_system`.

## Thay đổi trong đợt này

| Nhóm | File |
| --- | --- |
| Cấu hình | `.env.local`, `src/config/env.ts`, `src/services/api/aiClient.ts`, `src/services/memberService.ts` |
| Realtime và phiên | `src/components/common/RealtimeNotifications.tsx`, `src/services/api/realtimeConnection.ts`, `src/services/api/websocketClient.ts`, `src/context/AuthProvider.tsx` |
| Thông báo | `src/services/notificationService.ts`, `src/types/notification.ts`, `src/pages/notifications/NotificationsPage.tsx`, `src/pages/notifications/MockNotificationsPage.tsx` (cấu hình icon để tương thích kiểu dữ liệu) |
| AI Matching | `src/services/aiReportService.ts`, `src/services/aiMatches.ts`, `src/pages/matches/MatchesPage.tsx` |
| AI Search và LAB | `src/services/aiSearchService.ts`, `src/pages/search/SearchPage.tsx`, `src/components/common/AISearchResultCard.tsx`, `src/App.tsx`, `src/pages/ai/AILabLayout.tsx`, `src/pages/ai/AILabReportsPage.tsx` |
| Kiểm thử | `tests/dual-backend.test.mjs` |

Các class layout, Navbar, màu sắc và bố cục thẻ hiện có được giữ. NotificationBell tiếp tục dùng snapshot lịch sử AI. MainLayout tiếp tục gắn đúng một RealtimeNotifications cho khu vực người dùng. Business API dùng cấu hình môi trường mới; Admin API và Cognito giữ cấu hình hiện tại. Các trang Home, LOST, FOUND và My Reports vẫn dùng Member service.

## Contract cần đối chiếu với AWS thật

Contract đang sử dụng trong code dựa trên cấu trúc hiện có và các trường nêu trong yêu cầu: `matches`, `lost_report`, `found_report`, `report_id`, `source_report_id`, `matching_score`, `final_score`, `status`, `event_id`, `type`. MEM2 yêu cầu `source_report_id` hợp lệ trước khi truy vấn Business detail; không suy ra bằng cách cắt tiền tố `mem2-`. Các mẫu chưa có dữ liệu thực tế được kiểm tra nghiêm ngặt, có lỗi thì hiển thị lỗi/retry.

Cần các mẫu đã bỏ Authorization/Cookie, token, ticket và thông tin nhạy cảm:

1. POST `/ui/ws-ticket`: HTTP status và tên trường JSON (che toàn bộ giá trị ticket).
2. WebSocket: status 101 và một frame `MATCH_UPDATED` đầy đủ.
3. GET `/ui/notifications`: một trang có ít nhất một thông báo, unreadCount và cursor.
4. GET `/ui/matches?source_system=MEM2`: một match CANDIDATE đầy đủ và thông tin liên kết hai report; xác nhận thông tin owner của Business report detail.
5. POST `/ui/search/text` và `/ui/search/image`: một kết quả MEM2 đầy đủ (giữ tên field, che dữ liệu nhạy cảm).

## Kiểm thử

`npm run build`: đạt (cảnh báo bundle >500 kB). `npm run lint`: đạt (cảnh báo React có sẵn). `npm test`: 35/35. `git diff --check`: đạt.

Kiểm thử giả lập bao gồm tạo và xác nhận ảnh, cursor, tách nguồn MEM2/LAB, kiểm tra quyền sở hữu theo Business detail, ngăn AI ID vào API nghiệp vụ, lưu/đọc thông báo, event trùng, reconnect kể cả sau năm lỗi, offline/online, dừng socket và loại bỏ frame phiên cũ.

## Kiểm thử thủ công còn lại

1. Trong hai phiên Cognito A/B, mở DevTools Network, POST `/ui/ws-ticket` và xác nhận mỗi phiên có một kết nối status 101. Ticket mới mỗi lần reconnect; không sao chép ticket.
2. Tài khoản A đăng LOST, tài khoản B đăng FOUND với ảnh tương đồng trên trang nghiệp vụ. Kiểm tra upload/confirm thành công và bài mới xuất hiện trong danh sách công khai của cả hai tài khoản.
3. Kiểm tra backend tạo CANDIDATE MEM2 và gửi frame `MATCH_UPDATED` cho A/B. Mỗi frame mới dẫn tới GET `/ui/notifications` và refetch `/ui/matches?source_system=MEM2` nếu đang mở trang Đề xuất. Badge và danh sách cập nhật mà không reload.
4. Mở đề xuất, kiểm tra các score, thông tin, ảnh và thời gian. Nhấn chi tiết và xác nhận Business API dùng `source_report_id` (ảnh qua presigned URL). Kiểm tra tài khoản C không thấy match của A/B.
5. Đọc một thông báo, đọc tất cả, reload, kiểm tra trạng thái lưu; tạo thêm match và kiểm tra không trùng bản ghi.
6. Chuyển Network offline rồi online. Kiểm tra socket cũ đóng, ticket mới, lịch sử và đề xuất đồng bộ. Logout A, login B, kiểm tra dữ liệu và socket cũ đã dừng.
7. Test text, image và combined search ở `/search` với `source_system: "MEM2"`; kiểm tra `/ai-lab/search` gửi `LAB`. Không có kết quả khác nguồn.

Không thay đổi tài nguyên AWS. Không commit, push hoặc deploy.
