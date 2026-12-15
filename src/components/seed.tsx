'use client';
import { useState } from 'react';
import { useData } from './data';
import { addDays, today } from '@/lib/dates';
import { PCOLORS, type Project, type Task } from '@/lib/types';

export function Seed() {
  const { save, toast, session, can } = useData(); const [busy, setBusy] = useState(false);
  if (!can('member')) return null;
  async function run() {
    setBusy(true); const D = (n: number) => addDays(today(), n); const uid = session?.user.id || null; const y = new Date().getFullYear();
    const ps: [string, string, string, string, Project['status'], Project['priority'], number, number, string, string, string, boolean][] = [
      ['a', 'Số hóa quy trình phê duyệt hồ sơ', 'Khối Vận hành', 'Chủ trì', 'doing', 'high', -75, 45, 'Chuyển toàn bộ quy trình phê duyệt giấy sang hệ thống điện tử.', 'Rút ngắn thời gian phê duyệt từ 5 ngày xuống 2 ngày (thí điểm)\n3 phòng ban đã chuyển sang ký số', 'Chuyển đổi số, Quản lý dự án', true],
      ['b', 'Báo cáo phân tích thị trường năm ' + y, 'Ban Chiến lược', 'Tác giả chính', 'done', 'mid', -120, -40, 'Phân tích xu hướng thị trường và đề xuất định hướng sản phẩm.', 'Báo cáo 48 trang được Ban Giám đốc thông qua\n2 đề xuất sản phẩm mới đưa vào kế hoạch năm sau', 'Phân tích dữ liệu, Nghiên cứu thị trường', true],
      ['c', 'Triển khai CRM cho khối kinh doanh', 'Khối Kinh doanh', 'Điều phối', 'doing', 'high', -40, 80, 'Chuẩn hóa dữ liệu khách hàng và quy trình bán hàng trên CRM.', '', 'CRM, Quản trị thay đổi', false],
      ['d', 'Kế hoạch đào tạo nội bộ quý I/' + (y + 1), 'Phòng Nhân sự', 'Thành viên', 'todo', 'low', 10, 100, '', '', 'Đào tạo', false]];
    const id: Record<string, string> = {};
    for (const [k, name, unit, my_role, status, priority, s, e, description, outcomes, tags, in_portfolio] of ps) {
      const r = await save<Project>('projects', { name, unit, my_role, status, priority, start_date: D(s), end_date: D(e), description, outcomes, tags, in_portfolio, owner_id: uid, progress: status === 'done' ? 100 : 0, color: PCOLORS[Object.keys(id).length] });
      if (r) id[k] = r.id;
    }
    const T: [string, string, Task['status'], Task['priority'], number, number, number | null, number, number, string, string, string][] = [
      ['a', 'Khảo sát hiện trạng quy trình tại 5 phòng ban', 'done', 'mid', -70, -50, -52, 100, 24, 'Bản đồ 23 quy trình, xác định 7 điểm nghẽn chính', '', ''],
      ['a', 'Viết đặc tả yêu cầu phân hệ phê duyệt', 'done', 'high', -48, -30, -28, 100, 32, 'Tài liệu đặc tả 32 trang được nghiệm thu', '', ''],
      ['a', 'Thí điểm ký số tại phòng Kế toán', 'done', 'high', -25, -8, -9, 100, 18, 'Xử lý 146 hồ sơ thí điểm, thời gian trung bình giảm còn 2 ngày', '', ''],
      ['a', 'Mở rộng ký số sang phòng Hành chính và Pháp chế', 'doing', 'high', -5, 12, null, 60, 10, '', 'Phòng Pháp chế chưa có chứng thư số cho 4 nhân sự', 'Hoàn tất cấp chứng thư số và đào tạo người dùng'],
      ['a', 'Đào tạo người dùng cuối đợt 2', 'todo', 'mid', 8, 20, null, 0, 0, '', '', ''],
      ['b', 'Thu thập và làm sạch dữ liệu thị trường', 'done', 'mid', -115, -90, -92, 100, 40, 'Bộ dữ liệu 3 năm, 12 phân khúc', '', ''],
      ['b', 'Hoàn thiện và trình bày báo cáo với Ban Giám đốc', 'done', 'high', -60, -40, -41, 100, 16, 'Báo cáo được thông qua tại cuộc họp giao ban', '', ''],
      ['c', 'Chuẩn hóa dữ liệu 12.000 khách hàng', 'doing', 'high', -30, -3, null, 75, 30, '', 'Dữ liệu trùng lặp nhiều hơn ước tính (khoảng 18%)', 'Hoàn tất loại trùng và nhập dữ liệu lên CRM'],
      ['c', 'Thiết kế phễu bán hàng chuẩn', 'done', 'mid', -28, -12, -10, 100, 12, 'Phễu 6 bước được Khối Kinh doanh thống nhất', '', ''],
      ['c', 'Lựa chọn đối tác triển khai', 'done', 'high', -38, -1, -2, 100, 20, 'Chọn được đối tác, tiết kiệm 15% so với dự toán', '', ''],
      ['c', 'Cấu hình CRM giai đoạn 1', 'doing', 'mid', 0, 30, null, 20, 6, '', '', 'Cấu hình danh mục, phân quyền và báo cáo cơ bản'],
      ['d', 'Khảo sát nhu cầu đào tạo', 'todo', 'low', 10, 25, null, 0, 0, '', '', ''],
      ['', 'Tổng hợp báo cáo giao ban tuần', 'done', 'mid', -3, -1, -1, 100, 3, 'Báo cáo giao ban gửi đúng hạn', '', ''],
      ['', 'Rà soát KPI cá nhân cuối năm', 'doing', 'mid', -7, 5, null, 40, 4, '', '', 'Hoàn thiện tự đánh giá và gửi quản lý trực tiếp']];
    for (const [k, title, status, priority, s, e, dd, progress, hours, result, issue, next_step] of T)
      await save<Task>('tasks', { project_id: k ? id[k] : null, title, status, priority, start_date: D(s), due_date: D(e), done_date: dd === null ? null : D(dd), progress, hours, result, issue, next_step, assignee_id: uid });
    await save('goals', { name: 'Số hồ sơ được xử lý điện tử', unit: 'hồ sơ', target: 1200, actual: 980, direction: 'up', start_date: `${y}-01-01`, end_date: `${y}-12-31`, owner_id: uid, project_id: id.a });
    await save('goals', { name: 'Thời gian phê duyệt trung bình', unit: 'ngày', target: 2.5, actual: 2, direction: 'down', start_date: `${y}-01-01`, end_date: `${y}-12-31`, owner_id: uid, project_id: id.a });
    await save('goals', { name: 'Tỷ lệ dữ liệu khách hàng chuẩn hóa', unit: '%', target: 100, actual: 75, direction: 'up', start_date: `${y}-07-01`, end_date: `${y + 1}-03-31`, owner_id: uid, project_id: id.c });
    setBusy(false); toast('Đã nạp dữ liệu mẫu. Bạn có thể xóa từng mục bất cứ lúc nào.');
  }
  return <button type="button" className="btn" disabled={busy} onClick={run}>{busy ? 'Đang nạp…' : 'Nạp dữ liệu mẫu'}</button>;
}
