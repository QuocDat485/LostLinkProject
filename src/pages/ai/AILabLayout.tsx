import { NavLink, Outlet } from 'react-router-dom'

export default function AILabLayout() {
  return <>
    <section className="mx-auto max-w-7xl px-4 pt-5">
      <div className="rounded-xl border border-primary/20 bg-primary-light p-4">
        <h1 className="font-bold text-primary">Khu vực thử nghiệm AI</h1>
        <p className="mt-2 text-sm text-text-secondary">Các bài đăng ở khu vực này chỉ dùng để thử nghiệm. Để tìm đồ thực tế, hãy sử dụng mục Tìm kiếm AI hoặc Đề xuất trên LostLink.</p>
        <nav aria-label="Khu vực thử nghiệm AI" className="mt-4 flex flex-wrap gap-4 text-sm text-primary">
          {[
            ['/ai-lab/create', 'Tạo bài thử nghiệm'],
            ['/ai-lab/reports', 'Bài đăng & phân tích ảnh'],
            ['/ai-lab/search', 'Tìm kiếm AI'],
            ['/ai-lab/matches', 'Đề xuất ghép cặp'],
            ['/ai-lab/notifications', 'Thông báo'],
          ].map(([to, label]) => <NavLink key={to} to={to} className={({ isActive }) => isActive ? 'font-bold underline' : ''}>{label}</NavLink>)}
        </nav>
      </div>
    </section>
    <Outlet />
  </>
}
