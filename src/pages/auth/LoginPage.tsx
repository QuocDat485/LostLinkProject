import { useState } from 'react'
import type { FormEvent } from 'react'
import { signIn } from 'aws-amplify/auth'
import { useAuth } from '../../context/auth-context'
import { Link } from 'react-router-dom'
import {
  Search,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ShieldCheck,
  ScanSearch,
  Users,
  LoaderCircle,
  ArrowLeft,
  CircleAlert,
} from 'lucide-react'

export default function LoginPage() {
  const { refreshUser } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // Đăng nhập AWS Cognito
  async function handleLogin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()

    if (loading) return

    setLoading(true)
    setError('')

    try {
      const result = await signIn({
        username: email.trim(),
        password,
      })

      if (result.isSignedIn) {
        setPassword('')
        await refreshUser()
      } else {
        setError(
          `Cognito yêu cầu bước xác thực tiếp theo: ${result.nextStep.signInStep}`
        )
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Đăng nhập thất bại. Vui lòng thử lại.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-6 sm:px-6">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-2xl border border-border bg-white shadow-lg md:grid-cols-2">

        {/* ================= BRANDING ================= */}

        <section className="relative flex flex-col justify-center overflow-hidden bg-primary-dark p-6 text-white md:p-8">

          {/* Background decoration */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-white/5"
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-white/5"
          />

          <div className="relative z-10">

            {/* Logo */}
            <Link
              to="/"
              className="mb-6 flex w-fit items-center gap-2.5 md:mb-8"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/15">
                <Search size={20} />
              </div>

              <span className="text-lg font-bold">
                LostLink
              </span>
            </Link>

            {/* Introduction */}
            <div className="mb-4 inline-flex rounded-full bg-white/10 px-3 py-1.5">
              <span className="text-xs font-semibold tracking-widest text-green-100">
                AI-POWERED LOST & FOUND
              </span>
            </div>

            <h1 className="text-3xl font-bold leading-tight md:text-4xl">
              Kết nối để
              <br />
              tìm lại.
            </h1>

            <p className="mt-4 text-sm leading-relaxed text-green-100">
              Mỗi vật phẩm thất lạc đều có một cơ hội
              trở về với chủ nhân.
            </p>

            {/* Features */}
            <div className="mt-6 space-y-4">

              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-white/10 p-2.5">
                  <ScanSearch size={20} />
                </div>

                <div>
                  <p className="font-semibold">
                    Tìm kiếm thông minh
                  </p>

                  <p className="mt-1 text-sm text-green-100">
                    Tìm vật phẩm bằng hình ảnh và AI.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-white/10 p-2.5">
                  <ShieldCheck size={20} />
                </div>

                <div>
                  <p className="font-semibold">
                    Xác minh an toàn
                  </p>

                  <p className="mt-1 text-sm text-green-100">
                    Bảo vệ quyền sở hữu vật phẩm.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-white/10 p-2.5">
                  <Users size={20} />
                </div>

                <div>
                  <p className="font-semibold">
                    Kết nối cộng đồng
                  </p>

                  <p className="mt-1 text-sm text-green-100">
                    Cùng sinh viên tìm lại đồ thất lạc.
                  </p>
                </div>
              </div>

            </div>
          </div>
        </section>

        {/* ================= LOGIN FORM ================= */}

        <section className="flex flex-col justify-center p-6 sm:p-7 md:p-8">

          {/* Heading */}
          <div>
            <span className="rounded-full bg-primary-light px-3 py-1.5 text-xs font-semibold text-primary">
              CHÀO MỪNG BẠN
            </span>

            <h2 className="mt-4 text-2xl font-bold tracking-tight text-text-primary">
              Chào mừng trở lại!
            </h2>

            <p className="mt-2 text-sm leading-relaxed text-text-secondary">
              Đăng nhập vào tài khoản LostLink để tiếp tục
              hành trình tìm lại vật phẩm của bạn.
            </p>
          </div>

          <form
            onSubmit={handleLogin}
            className="mt-6 space-y-4"
          >

            {/* Email */}
            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-medium text-text-primary"
              >
                Email
              </label>

              <div className="flex items-center gap-3 rounded-xl border border-border bg-background/40 px-3 py-2.5 transition focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/10">

                <Mail
                  size={19}
                  className="shrink-0 text-text-muted"
                />

                <input
                  id="email"
                  type="email"
                  autoComplete="username"
                  required
                  disabled={loading}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@student.edu.vn"
                  className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-text-muted disabled:opacity-60"
                />

              </div>
            </div>

            {/* Password */}
            <div>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">

                <label
                  htmlFor="password"
                  className="text-sm font-medium text-text-primary"
                >
                  Mật khẩu
                </label>

                <Link
                  to="/forgot-password"
                  className="text-sm font-medium text-primary transition hover:text-primary-dark hover:underline"
                >
                  Quên mật khẩu?
                </Link>

              </div>

              <div className="flex items-center gap-3 rounded-xl border border-border bg-background/40 px-3 py-2.5 transition focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/10">

                <Lock
                  size={19}
                  className="shrink-0 text-text-muted"
                />

                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  disabled={loading}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Nhập mật khẩu"
                  className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-text-muted disabled:opacity-60"
                />

                <button
                  type="button"
                  aria-label={
                    showPassword
                      ? 'Ẩn mật khẩu'
                      : 'Hiện mật khẩu'
                  }
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword(!showPassword)}
                  className="shrink-0 text-text-muted transition hover:text-primary"
                >
                  {showPassword
                    ? <EyeOff size={19} />
                    : <Eye size={19} />
                  }
                </button>

              </div>
            </div>

            {/* Error message */}
            {error && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700"
              >
                <CircleAlert
                  size={18}
                  className="mt-0.5 shrink-0"
                />

                <span>{error}</span>
              </div>
            )}

            {/* Login button */}
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading && (
                <LoaderCircle
                  size={19}
                  className="animate-spin"
                />
              )}

              {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
            </button>

          </form>

          {/* ================= REGISTER ================= */}

          <div className="mt-5 text-center text-sm">

            <span className="text-text-secondary">
              Chưa có tài khoản?{' '}
            </span>

            <Link
              to="/register"
              className="font-semibold text-primary transition hover:text-primary-dark hover:underline"
            >
              Đăng ký ngay
            </Link>

          </div>

          {/* Divider */}
          <div className="my-5 border-t border-border" />

          {/* Back to homepage */}
          <Link
            to="/"
            className="flex items-center justify-center gap-2 text-sm font-medium text-text-secondary transition hover:text-primary"
          >
            <ArrowLeft size={16} />
            Quay về trang chủ
          </Link>

          <p className="mt-4 text-center text-xs text-text-muted">
            LostLink · Campus Community
          </p>

        </section>
      </div>
    </main>
  )
}
