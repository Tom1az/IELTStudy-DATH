# IELTStudy — Bảng phân công Backlog

Ngày lập: 05/11/2026 (tuần 45). Nguồn: mục **Backlog** trong `docs/ROADMAP.md` và kế hoạch tuần 45–50 trong `interim report.md`.
Hạn nộp cuối: **13/12/2026**.

## Thành viên

| Người | Vai trò | Mảng phụ trách |
|---|---|---|
| Trần Duy Phước Nghĩa | Backend | Tài khoản, bài làm, chấm bài, audit log; gom schema |
| Phan Hải Phong | Backend | Tìm kiếm/phân trang, thảo luận, thông báo, báo cáo nội dung, thống kê |
| Võ Thái Kiệt | Frontend | Giao diện cho phần của Nghĩa + tích hợp BKT |
| Võ Hoàng Tuấn Kiệt | Frontend | Giao diện cho phần của Phong |
| Bùi Trung Hải | BKT | Port BKT + recommender vào backend, mô hình pyBKT |
| Trần Minh Tâm | DevOps | Mail, migration pipeline, CI, bảo mật, staging |

Cặp phối hợp: **Nghĩa ↔ Thái Kiệt**, **Phong ↔ Tuấn Kiệt**, **Hải ↔ Nghĩa** (`submitAttempt`), **Tâm ↔ cả nhóm**.

## Mốc chung

| Thời gian | Mốc |
|---|---|
| 07/11 | Gửi đặc tả bảng mới cho Nghĩa |
| 08/11 | Nghĩa nộp bản đề xuất schema gộp để duyệt |
| 10/11 | Migration gộp được merge; bắt đầu các mục cần đổi schema |
| 18/11 | Backend xong toàn bộ backlog |
| 20/11 | Frontend xong toàn bộ backlog |
| 21/11 – 27/11 | Test tích hợp, E2E, bảo mật, latency; sửa lỗi |
| 28/11 – 06/12 | Đánh giá (evaluation), tài liệu, báo cáo cuối |
| 07/12 – 13/12 | Tổng duyệt demo 3 role, nộp bài |

## Bảng tổng hợp deadline

| Deadline | Người | Mục | Nhiệm vụ |
|---|---|---|---|
| 07/11 | Hải | Schema | Kiểm tra `mastery_changes` có đủ chưa; nếu không, gửi đặc tả `mastery_history` |
| 07/11 | Phong | Schema | Gửi đặc tả bảng cho #5, #6, #7 |
| 08/11 | Nghĩa | 0. Schema | Nộp bản đề xuất schema gộp |
| 09/11 | Nghĩa | #2 | Rời khóa học (BE) |
| 09/11 | Hải | Quyết định | Đề xuất công thức xếp hạng, quy tắc mở khóa, quyền xem bài remedial |
| 09/11 | Tâm | #3 | Cấu hình dịch vụ mail |
| 10/11 | Nghĩa | 0. Schema | Merge migration gộp |
| 10/11 | Phong | #1 | Tìm kiếm + phân trang (BE) |
| 10/11 | Thái Kiệt | #2 | Nút "Leave" |
| 10/11 | Tâm | Migration | Pipeline migration + kiểm tra trên DB trắng |
| 11/11 | Hải | Mô hình | Fit pyBKT → `ml/output/bkt_params.json` |
| 12/11 | Nghĩa | #3 | Khôi phục mật khẩu (BE) |
| 12/11 | Phong | #6 | Thông báo (BE) + `notify()` |
| 12/11 | Tuấn Kiệt | #1 | Bỏ phân trang phía client |
| 12/11 | Tâm | Bảo mật | Rate limit, helmet, CORS |
| 14/11 | Nghĩa | #8 | Audit log (BE) |
| 14/11 | Phong | #5 | Thảo luận (BE) |
| 14/11 | Thái Kiệt | #3 | Trang quên / đặt lại mật khẩu |
| 14/11 | Tuấn Kiệt | #6 | Trang thông báo + chuông |
| 14/11 | Tâm | Staging | Môi trường deploy thử |
| 16/11 | Nghĩa | #4 | Giảng viên chấm bài (BE) |
| 16/11 | Phong | #7 | Báo cáo nội dung (BE) |
| 16/11 | Thái Kiệt | #8 | Trang `/admin/audit` |
| 16/11 | Tuấn Kiệt | #5 | Khung bình luận |
| 17/11 | Hải | #11 | Port BKT vào backend (merge) |
| 17/11 | Nghĩa | Review | Review PR port BKT |
| 18/11 | Nghĩa | #10 | Tự lưu câu trả lời (BE) |
| 18/11 | Phong | #9 | Thống kê admin (BE) |
| 18/11 | Thái Kiệt | #4 | Trang chấm bài + danh sách học viên |
| 18/11 | Tuấn Kiệt | #7 | Nút báo cáo + `/admin/reports` |
| 18/11 | Tâm | CI | Bỏ service advanced khỏi CI và Render |
| 19/11 | Hải | Hiệu năng | Test latency p95 < 300 ms |
| 19/11 | Thái Kiệt | #11 | Chuyển UI mastery/recommendation sang endpoint mới |
| 20/11 | Thái Kiệt | #10 | Autosave trong quiz player |
| 20/11 | Tuấn Kiệt | #9 | Hiển thị thống kê admin |
| 20/11 | Tâm | Demo | Seed dữ liệu demo cho 3 role |

---

## Nhiệm vụ chi tiết

Quy trình chung cho mọi mục backend: **viết contract trong `backend/src/docs/openapi.yaml` trước** (merge ít nhất 2 ngày trước deadline, để frontend mock bằng Prism), sau đó code, rồi viết integration test (`*.integration.test.ts`). Tên bảng/endpoint dưới đây là đề xuất, chốt khi duyệt schema.

### Trần Duy Phước Nghĩa — Backend

| Deadline | Mục | Việc cụ thể | Phụ thuộc |
|---|---|---|---|
| 08/11 → 10/11 | 0. Gom schema | Thu đặc tả bảng của Nghĩa, Phong, Hải vào `docs/archive/backlog-schema.md`; nộp duyệt 08/11. Sau khi duyệt, tạo **một** migration trong `backend/migrations/app/`, cập nhật `schema.prisma`, chạy `prisma contract emit`, đồng bộ `schema.json` / `schema.d.ts` sang `advanced/` (CI so sánh hai bản) | Phong, Hải gửi đặc tả 07/11 |
| 09/11 | #2 Rời khóa học | `DELETE /courses/{courseId}/enroll`, chỉ learner; thành công trả 204, chưa đăng ký trả 404. Chốt giữ `lesson_progress` (đề xuất: giữ). Test: learner rời được; instructor/admin bị 403; chưa đăng ký bị 404 | — |
| 12/11 | #3 Khôi phục mật khẩu | Bảng `password_reset_tokens` (`user_id`, `token_hash`, `expires_at`, `used_at`). `POST /auth/forgot-password { email }` luôn trả 200 (không lộ email nào đã đăng ký), token hạn 30 phút, chỉ lưu hash SHA-256. `POST /auth/reset-password { token, newPassword }`: kiểm tra hạn và chưa dùng, hash bcrypt, đánh dấu đã dùng, hủy token khác của user. `shared/mail.ts` với `sendMail()`: dev chỉ log link, prod gọi API mail. Nên thêm `password_changed_at` để JWT cấp trước lúc đổi mật khẩu bị từ chối | Tâm cấu hình mail (09/11) |
| 14/11 | #8 Audit log | Bảng `admin_audit_logs` (`actor_id`, `action`, `target_type`, `target_id`, `details` jsonb, `created_at`). Ghi log **trong cùng transaction** khi: `PATCH /admin/users/{userId}` (đổi role, khóa tài khoản), approve / reject / archive khóa học. `GET /admin/audit?action=&actorId=&page=` | Helper phân trang của Phong (10/11) |
| 16/11 | #4 Chấm bài | Bảng `attempt_feedback` (`attempt_id` unique, `instructor_id`, `comment`, `score_override` nullable, `created_at`, `updated_at`). `GET /instructor/attempts?courseId=&quizId=` (chỉ quiz trong khóa của mình), `GET /instructor/learners` (learner đã đăng ký + tiến độ), `PUT /attempts/{attemptId}/feedback` (không phải chủ khóa → 403). Trả feedback trong `GET /attempts/{attemptId}`. Gọi `notify()` khi có nhận xét | `notify()` của Phong (12/11) |
| 17/11 | Review | Review PR port BKT của Hải, tập trung transaction trong `submitAttempt` | Hải mở PR |
| 18/11 | #10 Autosave | Cột `draft_answers` (jsonb) trong `quiz_attempts` hoặc bảng nháp riêng, lưu thời điểm từng câu (cân nhắc ghi thẳng vào `question_responses`). `PUT /attempts/{attemptId}/answers`: chỉ nhận khi attempt còn mở và trước deadline. Sửa logic hết giờ trong `modules/attempts/attempts.service.ts`: chấm các câu đã lưu trước deadline thay vì cho 0 | Làm sau khi PR của Hải merge (17/11) |

**Các điểm đã chốt khác spec gốc** (ROADMAP, "Backlog API shapes", 24/11/2026; đã cài đặt trên `fix/nghia-backlog`):

- Chấm bài: `GET /instructor/submissions`, `GET /instructor/submissions/{attemptId}`, `PUT /instructor/submissions/{attemptId}/feedback` (thay cho `/instructor/attempts` và `PUT /attempts/{id}/feedback`). Learner xem nhận xét qua `GET /attempts/{attemptId}/feedback`.
- Kết quả bài làm có `finalScore = score_override ?? total_score`; `total_score` vẫn là điểm tự động.
- Đặt lại mật khẩu: body `{ token, password }` (không phải `newPassword`). Token gắn với `users.password_changed_at`, `forgot-password` trả lời với thời gian không đổi.
- Audit log: `GET /admin/audit` trả `{ entries }` kèm `PageMeta` (`page`, `pageSize`), chỉ nhận các giá trị `action` đã ghi.
- Autosave: lưu ở `quiz_attempts.draft_answers` + `draft_saved_at` (không có bảng nháp riêng); ghi tuần tự, bỏ bản lưu cũ hơn.
- Rời khóa học: `DELETE /courses/{courseId}/enroll` trả 204 trong một câu lệnh, **giữ** `lesson_progress`.

### Phan Hải Phong — Backend

| Deadline | Mục | Việc cụ thể | Phụ thuộc |
|---|---|---|---|
| 07/11 | Schema | Gửi Nghĩa đặc tả bảng `lesson_comments`, `notifications`, `content_reports` | — |
| 10/11 | #1 Tìm kiếm + phân trang | Helper `shared/pagination.ts`: đọc `q`, `page`, `pageSize` (mặc định 20, tối đa 100), trả `{ page, pageSize, total, totalPages }`; Joi schema dùng chung; component `PageMeta` trong openapi. Áp dụng: `GET /courses` (`q` theo tiêu đề, mô tả; giữ `?level=`), `GET /admin/users` (`q` theo email, tên), `GET /admin/courses` (giữ `?status=`), `GET /me/attempts`. Test: trang đầu, trang cuối, `pageSize` vượt giới hạn, `q` không khớp | Báo Tuấn Kiệt vì format response đổi |
| 12/11 | #6 Thông báo | Bảng `notifications` (`user_id`, `type`, `title`, `body`, `link`, `read_at`, `created_at`). `modules/community/notifications.service.ts` với `notify(tx, userId, {...})` chạy trong transaction của nơi gọi. `GET /me/notifications?unread=true`, `PATCH /me/notifications/{id}/read`, `POST /me/notifications/read-all`. Tạo thông báo khi: khóa được approve/reject (gửi giảng viên); khóa đã duyệt có lesson mới (gửi learner đã đăng ký) | Migration gộp (10/11) |
| 14/11 | #5 Thảo luận | Bảng `lesson_comments` (`lesson_id`, `user_id`, `parent_id` nullable, `body`, `created_at`, `updated_at`, `deleted_at`). `GET /lessons/{lessonId}/comments` (phân trang), `POST /lessons/{lessonId}/comments`, `PATCH /comments/{id}` (người viết), `DELETE /comments/{id}` (người viết, giảng viên chủ khóa, admin). Quyền truy cập giống quyền xem lesson | Migration gộp |
| 16/11 | #7 Báo cáo nội dung | Bảng `content_reports` (`reporter_id`, `target_type` comment/lesson/question, `target_id`, `reason`, `status` open/resolved/dismissed, `handled_by`, `handled_at`), unique `(reporter_id, target_type, target_id)`. `POST /reports`, `GET /admin/reports?status=` (phân trang), `PATCH /admin/reports/{id}` (xử lý; có thể ẩn comment) | Xong #5 |
| 18/11 | #9 Thống kê admin | `AdminStats` hiện thiếu tỷ lệ hoàn thành và kết quả học tập (brief §4.6). Thêm `completion` (tỷ lệ hoàn thành theo khóa và trung bình) và `learning` (điểm TB %, mastery TB theo kỹ năng). Tách `GET /admin/stats/courses` nếu response quá lớn | Phần mastery cần Hải xong #11 (17/11) |

### Võ Thái Kiệt — Frontend

Bắt đầu mỗi mục ngay khi contract được merge, mock bằng Prism; nối API thật khi backend xong.

| Deadline | Mục | Việc cụ thể | Phụ thuộc |
|---|---|---|---|
| 10/11 | #2 Rời khóa học | Nút "Leave" trên trang khóa học, hộp xác nhận, cập nhật lại My Learning | Nghĩa #2 (09/11) |
| 14/11 | #3 Khôi phục mật khẩu | `/forgot-password`: form email, luôn báo "Nếu email tồn tại, link đã được gửi". `/reset-password`: đọc token từ URL, form mật khẩu mới + xác nhận, báo token hết hạn/không hợp lệ, chuyển về đăng nhập khi thành công | Nghĩa #3 (12/11) |
| 16/11 | #8 Audit log | `/admin/audit`: bảng log, lọc theo action và người thao tác, phân trang | Nghĩa #8 (14/11) |
| 18/11 | #4 Chấm bài | `/instructor/grading`: lọc theo khóa/quiz, xem câu trả lời, viết nhận xét, sửa điểm. `/instructor/learners`: danh sách học viên + tiến độ. Learner xem nhận xét ở trang kết quả bài làm | Nghĩa #4 (16/11) |
| 19/11 | #11 Tích hợp BKT | Chuyển `RecommendationList`, `/mastery` và trạng thái khóa lesson sang endpoint mới của backend; bỏ fallback `NotAvailable` | Hải #11 (17/11) |
| 20/11 | #10 Autosave | Quiz player gọi `PUT /attempts/{id}/answers` khi đổi đáp án (debounce 1–2 giây), hiện trạng thái "Đã lưu", khôi phục câu trả lời khi tải lại trang | Nghĩa #10 (18/11) |

### Võ Hoàng Tuấn Kiệt — Frontend

| Deadline | Mục | Việc cụ thể | Phụ thuộc |
|---|---|---|---|
| 12/11 | #1 Phân trang | Bỏ phân trang phía client ở `frontend/src/app/(site)/courses/page.tsx`, admin users, admin courses, lịch sử làm bài. Gọi API với `q` / `page`, debounce ô tìm kiếm, giữ trạng thái trên URL | Phong #1 (10/11) |
| 14/11 | #6 Thông báo | `/notifications`: danh sách, đánh dấu đã đọc, đọc tất cả. Chuông trên header có số chưa đọc | Phong #6 (12/11) |
| 16/11 | #5 Thảo luận | Khung bình luận ở trang lesson: danh sách, trả lời lồng 1 cấp, sửa/xóa theo quyền, "Xem thêm" | Phong #5 (14/11) |
| 18/11 | #7 Báo cáo nội dung | Nút "Báo cáo" trên comment và nội dung + modal chọn lý do. `/admin/reports`: lọc theo trạng thái, xử lý / bỏ qua | Phong #7 (16/11) |
| 20/11 | #9 Thống kê | Hiển thị tỷ lệ hoàn thành và kết quả học tập trên dashboard admin | Phong #9 (18/11) |

### Bùi Trung Hải — BKT

| Deadline | Mục | Việc cụ thể | Phụ thuộc |
|---|---|---|---|
| 07/11 | Schema | Kiểm tra cột `quiz_attempts.mastery_changes` có đủ để vẽ tiến trình mastery không; nếu không, gửi Nghĩa đặc tả `mastery_history` | — |
| 09/11 | Quyết định | Đề xuất công thức xếp hạng, quy tắc mở khóa module tiếp theo, quyền mở bài remedial ngoài khóa đã đăng ký — để nhóm duyệt (đang "Open" trong ROADMAP) | — |
| 11/11 | Mô hình | Fit pyBKT, xuất `ml/output/bkt_params.json`; dùng bài diagnostic để khởi tạo mastery ban đầu (cold start) | — |
| 17/11 | #11 Port BKT | Port `advanced/` sang `backend/src/services/` (`bkt.ts`, `recommender.ts`, `gating.ts`), cập nhật mastery **trong transaction** của `submitAttempt`. Xóa `services/advanced-client.ts` và `ADVANCED_SERVICE_URL`. Chuyển test BKT sang backend. Mở PR sớm (~15/11) để Nghĩa review | Migration gộp (10/11); thống nhất với Nghĩa về `submitAttempt` |
| 19/11 | Hiệu năng | Test latency `GET /api/v1/recommendations`, p95 < 300 ms | Xong #11 |

### Trần Minh Tâm — DevOps

| Deadline | Mục | Việc cụ thể | Phụ thuộc |
|---|---|---|---|
| 09/11 | Mail (#3) | Tạo tài khoản **Brevo** (không cần tên miền) hoặc **Resend** (nếu có tên miền), xác minh email gửi, đưa `MAIL_API_KEY`, `MAIL_FROM` vào biến môi trường trên Render. Gọi qua API HTTP, không qua SMTP | — |
| 10/11 | Migration | Bước chạy migration khi deploy staging/prod; CI kiểm tra migrate được trên database trắng và chạy được seed | Phối hợp Nghĩa |
| 12/11 | Bảo mật | Rate limit cho `/auth/login`, `/auth/forgot-password`, `/auth/reset-password`; thêm helmet và CORS | — |
| 14/11 | Staging | Dựng môi trường deploy thử để cả nhóm test | — |
| 18/11 | CI sau khi port | Bỏ job `advanced` trong `.github/workflows/ci.yml`, bỏ service advanced trong `render.yaml`, gộp test BKT vào job backend | Hải #11 (17/11) |
| 20/11 | Demo | Seed dữ liệu demo cho cả 3 role (learner, instructor, admin) | — |

---

## Ghi chú

### Vì sao cần đổi schema

Các tính năng mới cần lưu loại dữ liệu mà bảng hiện có (chốt ở Phase 1) không chứa được:

| Mục | Dữ liệu mới |
|---|---|
| #3 | Token reset mật khẩu, hạn dùng |
| #4 | Nhận xét, điểm sửa của giảng viên |
| #5 | Bình luận, trả lời |
| #6 | Thông báo, trạng thái đã đọc |
| #7 | Báo cáo nội dung, trạng thái xử lý |
| #8 | Lịch sử thao tác của admin |
| #10 | Câu trả lời tạm, thời điểm trả lời |
| #11 | Lịch sử mastery (có thể dùng `mastery_changes` sẵn có) |

#1, #2, #9 không cần đổi schema. Tất cả thay đổi gộp vào **một** migration vì: `backend/CLAUDE.md` yêu cầu duyệt mọi thay đổi schema; bản copy schema trong `advanced/` phải đồng bộ; các bảng liên quan nhau (`content_reports` trỏ tới `lesson_comments`); giảm rủi ro schema/API lệch nhau đã nêu trong interim report.

### Điểm dễ xung đột

- `submitAttempt`: Hải (#11) merge trước 17/11, Nghĩa (#10) làm sau.
- #7 cần #5 xong; #4 cần `notify()` của #6; #8 cần helper phân trang của #1.
- Format response của các endpoint danh sách đổi ở #1 — Phong và Tuấn Kiệt merge cùng lúc.

### Định nghĩa "xong"

Contract trong `openapi.yaml` đã cập nhật, có integration test, CI xanh, đã chạy thử trên staging, và tick mục tương ứng trong `docs/ROADMAP.md`.
