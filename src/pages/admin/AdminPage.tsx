import { ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/auth-context'

export default function AdminPage() {
  const { role } = useAuth()

  return (
    <main className="mx-auto max-w-6xl px-6 py-8">

      <h1 className="text-2xl font-bold text-text-primary">
        Quản trị LostLink
      </h1>

      <div className="mt-6 rounded-2xl border border-border bg-white p-6">

        <div className="flex items-center gap-4">

          <div className="rounded-xl bg-primary-light p-4">
            <ShieldCheck
              size={28}
              className="text-primary"
            />
          </div>

          <div>
            <h2 className="text-lg font-semibold">
              Tài khoản quản trị viên
            </h2>

            <p className="mt-1 text-sm text-text-secondary">
              Quyền hiện tại: {role}
            </p>
          </div>

        </div>

        <Link
          to="/"
          className="mt-6 inline-block rounded-xl bg-primary px-5 py-3 text-sm font-medium text-white"
        >
          Về trang chủ
        </Link>

      </div>

    </main>
  )
}