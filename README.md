# Công việc & Báo cáo

Ứng dụng web quản lý dự án, công việc, mục tiêu/KPI và xuất báo cáo định kỳ (tuần, tháng, quý, 6 tháng, năm, tùy chọn) để trình lãnh đạo. Có nhiều người dùng, phân quyền theo nhóm và trang portfolio cá nhân công khai.

## Tính năng chính

- **Dự án và công việc tách bạch**: dự án là "thư mục" có màu riêng, tiến độ, trang chi tiết; công việc là đầu việc cụ thể nằm trong một dự án hoặc là việc chung.
- **Nhiều cách xem**: Tổng quan (của tôi / cả nhóm), danh sách, bảng Kanban kéo thả, biểu đồ Gantt, lịch tháng.
- **Mục tiêu & KPI** theo dự án hoặc theo năm, tự đánh giá Vượt / Đạt / Chưa đạt.
- **Trình tạo báo cáo**: chọn kỳ, phạm vi, các mục; so sánh với kỳ trước; biểu đồ; hai phong cách Hành chính (Times, trắng đen) và Hiện đại (vàng kim). Xuất PDF (in A4) và Word (.docx). Lưu bản chính thức, xem lại lịch sử.
- **Báo cáo tự động** theo lịch, có thể gửi email.
- **AI viết nhận định chung** (tùy chọn, cần khóa Anthropic).
- **Nhóm và phân quyền**: Chủ sở hữu, Quản lý, Thành viên, Người xem; mời qua email.
- **Portfolio công khai** tại `/p/<ten-cua-ban>`.

## Công nghệ

Next.js 16 (App Router), React 19, TypeScript, Supabase (Postgres + Auth + Realtime, bảo mật bằng Row Level Security), triển khai trên Vercel.

## Triển khai

Xem **[HUONG-DAN-TRIEN-KHAI.md](HUONG-DAN-TRIEN-KHAI.md)** (khoảng 15 phút, không cần cài gì trên máy).

## Chạy trên máy (cho lập trình viên)

```bash
cp .env.example .env.local   # điền URL và khóa Supabase
npm install
npm run dev                  # http://localhost:3000
```

Cơ sở dữ liệu: chạy `supabase/schema.sql` trong SQL Editor của Supabase (chạy lại nhiều lần vẫn an toàn).
