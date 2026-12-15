# Hướng dẫn đưa ứng dụng lên mạng

Bạn cần 2 tài khoản miễn phí: **Supabase** (lưu dữ liệu và đăng nhập) và **Vercel** (chạy trang web). Đăng nhập cả hai bằng tài khoản GitHub là nhanh nhất.

## Bước 1. Tạo cơ sở dữ liệu trên Supabase

1. Vào https://supabase.com/dashboard, bấm **New project**. Đặt tên (ví dụ `cong-viec-bao-cao`), đặt mật khẩu cơ sở dữ liệu, chọn vùng **Southeast Asia (Singapore)**.
2. Khi dự án tạo xong, mở **SQL Editor** ở thanh bên trái, bấm **New query**.
3. Mở file [`supabase/schema.sql`](supabase/schema.sql) trong kho GitHub, bấm nút sao chép (Copy raw file), dán vào ô truy vấn và bấm **Run**. Thấy "Success" là xong.
4. Vào **Project Settings → API** (hoặc **Connect**), chép lại:
   - **Project URL** (dạng `https://xxxx.supabase.co`)
   - **Publishable key** (dạng `sb_publishable_...`; nếu dự án cũ thì dùng **anon public key**)
   - **Secret / service_role key**: chỉ cần nếu muốn báo cáo tự động. Khóa này tuyệt đối không chia sẻ.

## Bước 2. Đưa trang web lên Vercel

1. Vào https://vercel.com/new, chọn kho GitHub **quan-ly-cong-viec-bao-cao**, bấm **Import**.
2. Mở mục **Environment Variables** và thêm:

| Tên | Giá trị | Bắt buộc |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL ở bước 1 | Có |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key ở bước 1 | Có |
| `ANTHROPIC_API_KEY` | Khóa API Anthropic, để bật nút "AI viết nhận định" | Không |
| `SUPABASE_SERVICE_ROLE_KEY` | Secret key, cho báo cáo tự động | Không |
| `CRON_SECRET` | Một chuỗi ngẫu nhiên dài bất kỳ, cho báo cáo tự động | Không |
| `APP_URL` | Địa chỉ trang, ví dụ `https://ten-cua-ban.vercel.app` | Không |
| `RESEND_API_KEY`, `REPORT_EMAIL_FROM` | Để gửi báo cáo tự động qua email (dịch vụ resend.com) | Không |

3. Bấm **Deploy**. Khoảng 1–2 phút sau bạn có địa chỉ dạng `https://ten-cua-ban.vercel.app`.

Muốn dùng tên miền riêng (ví dụ `baocao.tencongty.vn`): trong Vercel mở **Settings → Domains**, thêm tên miền và làm theo hướng dẫn trỏ DNS.

## Bước 3. Nối Supabase với địa chỉ trang web

Trong Supabase mở **Authentication → URL Configuration**:

- **Site URL**: địa chỉ Vercel (hoặc tên miền riêng) của bạn.
- **Redirect URLs**: thêm `https://ten-cua-ban.vercel.app/**`.

Việc này giúp email xác nhận tài khoản và email đặt lại mật khẩu dẫn về đúng trang.

## Bước 4. Bắt đầu dùng

1. Mở trang web, chọn **Tạo tài khoản**, xác nhận qua email.
2. Lần đầu đăng nhập, ứng dụng tự tạo một không gian làm việc và bạn là **Chủ sở hữu**. Bấm **Nạp dữ liệu mẫu** nếu muốn xem thử, sau đó xóa đi.
3. Mời đồng nghiệp: **Cài đặt & nhóm → Thành viên → Mời**, nhập email và chọn vai trò. Khi họ tạo tài khoản bằng đúng email đó, họ tự vào nhóm.

### Các vai trò

| Vai trò | Được làm gì |
|---|---|
| Chủ sở hữu | Mọi việc, kể cả đổi vai trò và xóa thành viên |
| Quản lý | Thêm, sửa, xóa dự án/công việc; mời người; sửa báo cáo của người khác |
| Thành viên | Thêm và sửa dự án, công việc, mục tiêu; tạo báo cáo; xóa những gì mình tạo |
| Người xem | Chỉ xem và xuất báo cáo |

Quyền được kiểm tra ngay trong cơ sở dữ liệu (Row Level Security), nên dù ai đó tự sửa trình duyệt cũng không vượt quyền được.

## Báo cáo tự động

Khi đã điền `SUPABASE_SERVICE_ROLE_KEY` và `CRON_SECRET`, Vercel chạy kiểm tra mỗi ngày lúc 8 giờ sáng (giờ Việt Nam). Mỗi người tự đặt lịch trong **Cài đặt & nhóm → Báo cáo tự động** (tuần, tháng, quý...). Khi một kỳ vừa kết thúc, hệ thống tạo sẵn báo cáo vào **Lịch sử báo cáo**, và gửi email nếu đã cấu hình Resend.

## Cập nhật sau này

Mỗi lần mã nguồn trên GitHub thay đổi, Vercel tự triển khai lại. Nếu bản cập nhật có thay đổi cơ sở dữ liệu, chạy lại `supabase/schema.sql` trong SQL Editor (chạy lại nhiều lần vẫn an toàn, không mất dữ liệu).
