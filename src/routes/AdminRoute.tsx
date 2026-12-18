import {
  Outlet,
  Link,
} from 'react-router-dom'

import {
  LoaderCircle,
  ShieldAlert,
} from 'lucide-react'

import { useAuth } from '../context/auth-context'

export default function AdminRoute() {
  const { isLoading, isAdmin } = useAuth()

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <LoaderCircle
          size={32}
          className="animate-spin text-primary"
        />
      </div>
    )
  }

  if (!isAdmin) {
    return (
      <main className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-6 text-center">

        <ShieldAlert
          size={56}
          className="mb-5 text-primary"
        />

        <h1 className="text-2xl font-bold">
          Không có quyền truy cập
        </h1>

        <p className="mt-3 text-text-secondary">
          Chức năng này chỉ dành cho quản trị viên LostLink.
        </p>

        <Link
          to="/"
          className="mt-6 rounded-xl bg-primary px-6 py-3 font-medium text-white"
        >
          Quay về trang chủ
        </Link>

      </main>
    )
  }

  return <Outlet />
}