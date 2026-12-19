import { useState } from 'react'
import type { FormEvent } from 'react'

import {
  signIn,
  confirmSignIn,
} from 'aws-amplify/auth'

import { Link } from 'react-router-dom'
import { useAuth } from '../../context/auth-context'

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
  KeyRound,
} from 'lucide-react'

export default function LoginPage() {
  const { refreshUser } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const [requiresNewPassword, setRequiresNewPassword] =
    useState(false)

  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // ================= ERROR MESSAGE =================

  function getErrorMessage(err: unknown) {
    if (!(err instanceof Error)) {
      return 'Đã xảy ra lỗi. Vui lòng thử lại.'
    }

    switch (err.name) {
      case 'NotAuthorizedException':
        return 'Thông tin đăng nhập không hợp lệ, tài khoản đã bị khóa hoặc phiên xác thực đã hết hạn.'

      case 'UserNotFoundException':
        return 'Thông tin đăng nhập không hợp lệ.'

      case 'UserNotConfirmedException':
        return 'Tài khoản chưa được xác nhận.'

      case 'InvalidPasswordException':
        return 'Mật khẩu chưa đáp ứng yêu cầu bảo mật.'

      case 'PasswordResetRequiredException':
        return 'Bạn cần đặt lại mật khẩu.'

      case 'LimitExceededException':
      case 'TooManyRequestsException':
        return 'Bạn đã thực hiện quá nhiều lần. Vui lòng thử lại sau.'

      case 'SignInException':
        return 'Phiên xác thực đã hết hạn. Vui lòng quay lại đăng nhập.'

      default:
        return 'Chưa thể đăng nhập. Vui lòng kiểm tra thông tin và thử lại.'
    }
  }

  // ================= LOGIN =================

  async function handleLogin(
    e: FormEvent<HTMLFormElement>
  ) {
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
        return
      }

      // Tài khoản được Admin tạo bằng mật khẩu tạm thời.

      if (
        result.nextStep.signInStep ===
        'CONFIRM_SIGN_IN_WITH_NEW_PASSWORD_REQUIRED'
      ) {
        setRequiresNewPassword(true)
        setPassword('')
        setShowPassword(false)
        return
      }

      setError(
        'Tài khoản cần xác minh thêm trước khi đăng nhập. Vui lòng liên hệ quản trị viên nếu cần hỗ trợ.'
      )

    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  // ================= NEW PASSWORD =================

  async function handleNewPassword(
    e: FormEvent<HTMLFormElement>
  ) {
    e.preventDefault()

    if (loading) return

    setError('')

    if (newPassword.length < 8) {
      setError('Mật khẩu phải có ít nhất 8 ký tự.')
      return
    }

    if (newPassword !== confirmPassword) {
      setError('Hai mật khẩu không khớp.')
      return
    }

    setLoading(true)

    try {
      const result = await confirmSignIn({
        challengeResponse: newPassword,
      })

      if (result.isSignedIn) {
        setNewPassword('')
        setConfirmPassword('')

        await refreshUser()

        return
      }

      setError(
        'Tài khoản cần xác minh thêm trước khi đăng nhập. Vui lòng liên hệ quản trị viên nếu cần hỗ trợ.'
      )

    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  function backToLogin() {
    setRequiresNewPassword(false)
    setNewPassword('')
    setConfirmPassword('')
    setPassword('')
    setError('')
    setShowPassword(false)
  }

  // ================= UI =================

  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-4">

      <div className="grid w-full max-w-4xl overflow-hidden rounded-2xl border border-border bg-white shadow-lg md:grid-cols-2">

        {/* BRANDING */}

        <section className="flex flex-col justify-center bg-primary-dark p-8 text-white md:p-10">

          <Link
            to="/"
            className="mb-8 flex items-center gap-3"
          >
            <div className="rounded-xl bg-white/15 p-2.5">
              <Search size={24} />
            </div>

            <span className="text-xl font-bold">
              LostLink
            </span>
          </Link>

          <p className="mb-3 text-xs font-semibold tracking-widest text-green-200">
            TÌM LẠI VẬT PHẨM THẤT LẠC
          </p>

          <h1 className="text-3xl font-bold leading-tight md:text-4xl">
            Kết nối để
            <br />
            tìm lại.
          </h1>

          <p className="mt-5 text-sm leading-relaxed text-green-100">
            Mỗi vật phẩm thất lạc đều có một cơ hội
            trở về với chủ nhân.
          </p>

          <div className="mt-8 space-y-4 text-sm">

            <div className="flex items-center gap-3">
              <ScanSearch size={20} />
              Tìm kiếm thông minh bằng AI
            </div>

            <div className="flex items-center gap-3">
              <ShieldCheck size={20} />
              Xác minh quyền sở hữu an toàn
            </div>

            <div className="flex items-center gap-3">
              <Users size={20} />
              Kết nối cộng đồng sinh viên
            </div>

          </div>
        </section>

        {/* AUTH FORM */}

        <section className="p-6 md:p-10">

          {!requiresNewPassword ? (
            <>
              <h2 className="text-2xl font-bold text-text-primary">
                Chào mừng trở lại!
              </h2>

              <p className="mt-2 text-sm text-text-secondary">
                Đăng nhập vào tài khoản LostLink.
              </p>

              <form
                onSubmit={handleLogin}
                className="mt-6 space-y-5"
              >

                {/* EMAIL */}

                <div>
                  <label
                    htmlFor="email"
                    className="mb-2 block text-sm font-medium"
                  >
                    Email
                  </label>

                  <div className="flex items-center gap-3 rounded-xl border border-border px-4 py-3 focus-within:border-primary">
                    <Mail
                      size={17}
                      className="text-text-muted"
                    />

                    <input
                      id="email"
                      type="email"
                      autoComplete="username"
                      required
                      disabled={loading}
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      placeholder="name@student.edu.vn"
                      className="min-w-0 flex-1 bg-transparent text-sm outline-none"
                    />
                  </div>
                </div>

                {/* PASSWORD */}

                <div>
                  <div className="mb-2 flex items-center justify-between">

                    <label
                      htmlFor="password"
                      className="text-sm font-medium"
                    >
                      Mật khẩu
                    </label>

                    <Link
                      to="/forgot-password"
                      className="text-xs font-medium text-primary hover:underline"
                    >
                      Quên mật khẩu?
                    </Link>
                  </div>

                  <div className="flex items-center gap-3 rounded-xl border border-border px-4 py-3 focus-within:border-primary">
                    <Lock
                      size={17}
                      className="text-text-muted"
                    />

                    <input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      required
                      disabled={loading}
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      placeholder="Nhập mật khẩu"
                      className="min-w-0 flex-1 bg-transparent text-sm outline-none"
                    />

                    <button
                      type="button"
                      aria-label={
                        showPassword
                          ? 'Ẩn mật khẩu'
                          : 'Hiện mật khẩu'
                      }
                      onClick={() => setShowPassword(v => !v)}
                      className="text-text-muted"
                    >
                      {showPassword
                        ? <EyeOff size={17} />
                        : <Eye size={17} />}
                    </button>
                  </div>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
                  >
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3 text-sm font-semibold text-white transition hover:bg-primary-dark disabled:opacity-60"
                >
                  {loading && (
                    <LoaderCircle
                      size={17}
                      className="animate-spin"
                    />
                  )}

                  {loading
                    ? 'Đang đăng nhập...'
                    : 'Đăng nhập'}
                </button>

              </form>

              <p className="mt-6 text-center text-sm text-text-secondary">
                Chưa có tài khoản?{' '}

                <Link
                  to="/register"
                  className="font-semibold text-primary hover:underline"
                >
                  Đăng ký ngay
                </Link>
              </p>

              <Link
                to="/"
                className="mt-5 block text-center text-sm text-primary hover:underline"
              >
                Quay về trang chủ
              </Link>
            </>

          ) : (

            /* FIRST LOGIN - NEW PASSWORD */

            <>
              <div className="mb-5 inline-flex rounded-xl bg-primary-light p-3 text-primary">
                <KeyRound size={26} />
              </div>

              <h2 className="text-2xl font-bold text-text-primary">
                Đặt mật khẩu mới
              </h2>

              <p className="mt-2 text-sm leading-relaxed text-text-secondary">
                Đây là lần đăng nhập đầu tiên.
                Bạn cần thay đổi mật khẩu tạm thời
                để tiếp tục sử dụng LostLink.
              </p>

              <form
                onSubmit={handleNewPassword}
                className="mt-6 space-y-5"
              >
                <div>
                  <label
                    htmlFor="newPassword"
                    className="mb-2 block text-sm font-medium"
                  >
                    Mật khẩu mới
                  </label>

                  <div className="flex items-center gap-3 rounded-xl border border-border px-4 py-3 focus-within:border-primary">

                    <Lock
                      size={17}
                      className="text-text-muted"
                    />

                    <input
                      id="newPassword"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      required
                      minLength={8}
                      disabled={loading}
                      value={newPassword}
                      onChange={e => setNewPassword(e.target.value)}
                      placeholder="Nhập mật khẩu mới"
                      className="min-w-0 flex-1 bg-transparent text-sm outline-none"
                    />

                    <button
                      type="button"
                      aria-label={
                        showPassword
                          ? 'Ẩn mật khẩu'
                          : 'Hiện mật khẩu'
                      }
                      onClick={() => setShowPassword(v => !v)}
                    >
                      {showPassword
                        ? <EyeOff size={17} />
                        : <Eye size={17} />}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="confirmPassword"
                    className="mb-2 block text-sm font-medium"
                  >
                    Xác nhận mật khẩu
                  </label>

                  <input
                    id="confirmPassword"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    disabled={loading}
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    placeholder="Nhập lại mật khẩu mới"
                    className="w-full rounded-xl border border-border px-4 py-3 text-sm outline-none focus:border-primary"
                  />
                </div>

                <div className="rounded-lg bg-primary-light p-3 text-xs leading-relaxed text-primary-dark">
                  Sử dụng mật khẩu dài ít nhất 8 ký tự,
                  kết hợp chữ hoa, chữ thường,
                  chữ số và ký tự đặc biệt.
                </div>

                {error && (
                  <div
                    role="alert"
                    className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
                  >
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-60"
                >
                  {loading && (
                    <LoaderCircle
                      size={17}
                      className="animate-spin"
                    />
                  )}

                  {loading
                    ? 'Đang cập nhật...'
                    : 'Xác nhận mật khẩu mới'}
                </button>

                <button
                  type="button"
                  disabled={loading}
                  onClick={backToLogin}
                  className="flex w-full items-center justify-center gap-2 text-sm text-primary"
                >
                  <ArrowLeft size={16} />
                  Quay lại đăng nhập
                </button>

              </form>
            </>
          )}

        </section>
      </div>
    </main>
  )
}