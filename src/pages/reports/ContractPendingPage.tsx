import { Link } from 'react-router-dom'
export default function ContractPendingPage() {
  return <main className="mx-auto max-w-4xl px-4 py-8"><section className="rounded-xl border border-border bg-white p-6"><h1 className="text-xl font-bold">Chức năng chưa khả dụng</h1><p className="mt-3 text-sm text-text-secondary">Bạn có thể xem bài đăng và theo dõi hoạt động của mình trong lúc chờ tính năng này khả dụng.</p><Link to="/notifications" className="mt-4 inline-block text-primary underline">Xem hoạt động của tôi</Link></section></main>
}
