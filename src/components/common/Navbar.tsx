
import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { signOut } from 'aws-amplify/auth'

import {
  Search,
  UserRound,
  LogOut,
  LoaderCircle,
} from 'lucide-react'

import { useAuth } from '../../context/auth-context'
import NotificationBell from './NotificationBell'
import { useAccountDisplayName } from '../../hooks/useAccountDisplayName'

export default function Navbar() {
  const { isAuthenticated, isLoading } = useAuth()
  const accountName = useAccountDisplayName()
  const navigate = useNavigate()

  const [loggingOut, setLoggingOut] = useState(false)
  const [error, setError] = useState('')

  async function handleLogout() {
    setLoggingOut(true)
    setError('')

    try {
      await signOut()
      navigate('/login', { replace: true })
    } catch {
      setError('Đăng xuất thất bại. Vui lòng thử lại.')
    } finally {
      setLoggingOut(false)
    }
  }

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium transition ${
      isActive
        ? 'text-primary'
        : 'text-text-secondary hover:text-primary'
    }`

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-white/95 backdrop-blur-md">

      <div className="mx-auto flex min-h-16 max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2 sm:px-6">

        {/* Logo */}
        <Link to="/" className="flex items-center gap-3">

          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-white">
            <Search size={20} />
          </div>

          <span className="text-lg font-bold text-text-primary">
            LostLink
          </span>

        </Link>

        {/* Navigation */}
        <nav className="flex flex-wrap items-center gap-3 lg:gap-4">

          <NavLink to="/" end className={navClass}>
            Trang chủ
          </NavLink>

          <NavLink to="/lost" className={navClass}>
            Đồ bị mất
          </NavLink>

          <NavLink to="/found" className={navClass}>
            Đồ nhặt được
          </NavLink>

          <NavLink to="/search" className={navClass}>
            Tìm kiếm AI
          </NavLink>

          {isAuthenticated && (
            <>

              <NavLink
                to="/matches"
                className={navClass}
              >
                Đề xuất
              </NavLink>

              <NavLink
                to="/claims"
                className={navClass}
              >
                Yêu cầu nhận đồ
              </NavLink>

              <NavLink
                to="/my-reports"
                className={navClass}
              >
                Bài đăng của tôi
              </NavLink>

            </>
          )}

        </nav>


        {/* Authentication */}
        <div className="flex items-center gap-3">

          {isLoading ? (

            <LoaderCircle
              size={20}
              className="animate-spin text-primary"
            />

          ) : isAuthenticated ? (

            <>
              <NotificationBell />
              <div title={accountName} className="flex min-w-0 items-center gap-2 rounded-xl bg-primary-light px-3 py-2 text-primary-dark">

                <UserRound size={19} className="shrink-0" aria-hidden="true" />

                <span className="max-w-[100px] truncate text-sm font-medium sm:max-w-[150px]">
                  {accountName}
                </span>

              </div>

              <button
                type="button"
                disabled={loggingOut}
                onClick={handleLogout}
                aria-label="Đăng xuất"
                title="Đăng xuất"
                className="rounded-xl border border-border p-2.5 text-text-secondary transition hover:bg-primary-light hover:text-primary disabled:opacity-60"
              >
                {loggingOut ? (
                  <LoaderCircle
                    size={19}
                    className="animate-spin"
                  />
                ) : (
                  <LogOut size={19} />
                )}
              </button>
            </>

          ) : (

            <>
              <Link
                to="/login"
                className="rounded-xl px-4 py-2.5 text-sm font-semibold text-primary transition hover:bg-primary-light"
              >
                Đăng nhập
              </Link>

              <Link
                to="/register"
                className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark"
              >
                Đăng ký
              </Link>
            </>
          )}

        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="px-6 pb-3 text-sm text-red-600"
        >
          {error}
        </p>
      )}

    </header>
  )
}
