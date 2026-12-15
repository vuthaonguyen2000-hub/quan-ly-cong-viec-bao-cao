export function SetupNotice() {
  return (
    <main style={{ maxWidth: 720, margin: '60px auto', padding: '0 20px', display: 'grid', gap: 14 }}>
      <h1>Chưa kết nối cơ sở dữ liệu</h1>
      <p>Ứng dụng cần hai biến môi trường của Supabase: <code>NEXT_PUBLIC_SUPABASE_URL</code> và <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> (hoặc <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>).</p>
      <p>Xem các bước trong tệp <b>HUONG-DAN-TRIEN-KHAI.md</b> của kho mã nguồn.</p>
    </main>
  );
}
