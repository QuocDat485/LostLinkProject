import { userErrorMessage } from '../../services/api/apiError'

import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  signUp,
  confirmSignUp,
  resendSignUpCode,
  resetPassword,
  confirmResetPassword,
} from 'aws-amplify/auth'
import {
  Search,
  ArrowLeft,
  LoaderCircle,
} from 'lucide-react'

type Props = {
  mode: 'register' | 'reset'
}

export default function AccountPage({ mode }: Props) {
  const navigate = useNavigate()
  const isRegister = mode === 'register'

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [code, setCode] = useState('')
  const [step, setStep] = useState<'initial' | 'verify'>('initial')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const inputClass =
    'mt-2 w-full rounded-xl border border-border px-4 py-3 outline-none focus:border-primary'

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    setMessage('')
    setLoading(true)

    try {
      const username = email.trim()

      if ((isRegister && step === 'initial') ||
          (!isRegister && step === 'verify')) {
        if (password !== confirmPassword) {
          throw new Error('Mật khẩu xác nhận không khớp.')
        }
      }

      if (isRegister) {
        if (step === 'initial') {
          const result = await signUp({
            username,
            password,
            options: {
              userAttributes: {
                email: username,
                name: name.trim(),
              },
            },
          })

          if (result.isSignUpComplete) {
            navigate('/login', { replace: true })
          } else if (
            result.nextStep.signUpStep === 'CONFIRM_SIGN_UP'
          ) {
            setStep('verify')
            setMessage('Mã xác minh đã được gửi. Vui lòng kiểm tra email.')
            setPassword('')
            setConfirmPassword('')
          } else {
            throw new Error('Tài khoản cần được xác minh thêm trước khi hoàn tất đăng ký.')
          }
        } else {
          const result = await confirmSignUp({
            username,
            confirmationCode: code.trim(),
          })

          if (result.isSignUpComplete) {
            navigate('/login', { replace: true })
          } else {
            throw new Error('Tài khoản chưa được xác minh hoàn tất.')
          }
        }
      } else {
        if (step === 'initial') {
          const result = await resetPassword({ username })

          if (
            result.nextStep.resetPasswordStep ===
            'CONFIRM_RESET_PASSWORD_WITH_CODE'
          ) {
            setStep('verify')
            setMessage('Vui lòng kiểm tra email để lấy mã xác minh.')
          } else {
            navigate('/login', { replace: true })
          }
        } else {
          await confirmResetPassword({
            username,
            confirmationCode: code.trim(),
            newPassword: password,
          })

          navigate('/login', { replace: true })
        }
      }
    } catch (err) {
      setError(
        userErrorMessage(err, 'Đã xảy ra lỗi. Vui lòng thử lại.')
      )
    } finally {
      setLoading(false)
    }
  }

  async function resendCode() {
    setError('')
    setMessage('')
    setLoading(true)

    try {
      if (isRegister) {
        await resendSignUpCode({
          username: email.trim(),
        })
      } else {
        await resetPassword({
          username: email.trim(),
        })
      }

      setMessage('Đã yêu cầu gửi lại mã xác minh.')
    } catch (err) {
      setError(
        userErrorMessage(err, 'Không thể gửi lại mã.')
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-6">
      <div className="w-full max-w-lg rounded-3xl border border-border bg-white p-8 shadow-xl md:p-10">

        <Link
          to="/"
          className="mb-8 flex items-center gap-3"
        >
          <div className="rounded-xl bg-primary p-3 text-white">
            <Search size={24} />
          </div>

          <span className="text-2xl font-bold">
            LostLink
          </span>
        </Link>

        <h1 className="text-3xl font-bold">
          {isRegister
            ? step === 'initial'
              ? 'Tạo tài khoản'
              : 'Xác minh email'
            : step === 'initial'
              ? 'Quên mật khẩu?'
              : 'Đặt lại mật khẩu'}
        </h1>

        <p className="mt-3 text-sm text-text-secondary">
          {isRegister
            ? step === 'initial'
              ? 'Tham gia cộng đồng sinh viên LostLink.'
              : 'Nhập mã xác minh để kích hoạt tài khoản.'
            : step === 'initial'
              ? 'Nhập email để khôi phục tài khoản.'
              : 'Nhập mã xác minh và mật khẩu mới.'}
        </p>

        <form
          onSubmit={handleSubmit}
          className="mt-8 space-y-5"
        >

          {isRegister && step === 'initial' && (
            <label className="block text-sm font-medium">
              Họ và tên
              <input
                required
                value={name}
                autoComplete="name"
                onChange={(e) => setName(e.target.value)}
                placeholder="Nhập họ và tên"
                className={inputClass}
              />
            </label>
          )}

          <label className="block text-sm font-medium">
            Email
            <input
              type="email"
              required
              readOnly={step === 'verify'}
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@student.edu.vn"
              className={inputClass}
            />
          </label>

          {step === 'verify' && (
            <label className="block text-sm font-medium">
              Mã xác minh OTP
              <input
                required
                inputMode="numeric"
                autoComplete="one-time-code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Nhập mã xác minh"
                className={inputClass}
              />
            </label>
          )}

          {((isRegister && step === 'initial') ||
            (!isRegister && step === 'verify')) && (
            <>
              <label className="block text-sm font-medium">
                {isRegister ? 'Mật khẩu' : 'Mật khẩu mới'}
                <input
                  type="password"
                  required
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Nhập mật khẩu"
                  className={inputClass}
                />
              </label>

              <label className="block text-sm font-medium">
                Xác nhận mật khẩu
                <input
                  type="password"
                  required
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) =>
                    setConfirmPassword(e.target.value)
                  }
                  placeholder="Nhập lại mật khẩu"
                  className={inputClass}
                />
              </label>
            </>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-xl bg-red-50 p-3 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          {message && (
            <div
              role="status"
              className="rounded-xl bg-primary-light p-3 text-sm text-primary-dark"
            >
              {message}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3 font-semibold text-white transition hover:bg-primary-dark disabled:opacity-60"
          >
            {loading && (
              <LoaderCircle
                size={18}
                className="animate-spin"
              />
            )}

            {loading
              ? 'Đang xử lý...'
              : isRegister
                ? step === 'initial'
                  ? 'Đăng ký'
                  : 'Xác minh tài khoản'
                : step === 'initial'
                  ? 'Gửi mã xác minh'
                  : 'Đặt lại mật khẩu'}
          </button>

          {step === 'verify' && (
            <button
              type="button"
              disabled={loading}
              onClick={resendCode}
              className="w-full text-sm font-medium text-primary hover:underline disabled:opacity-60"
            >
              Gửi lại mã xác minh
            </button>
          )}
        </form>

        <div className="mt-8 border-t border-border pt-6">
          <Link
            to="/login"
            className="flex items-center justify-center gap-2 text-sm font-medium text-primary"
          >
            <ArrowLeft size={16} />
            {isRegister
              ? 'Đã có tài khoản? Đăng nhập'
              : 'Quay về đăng nhập'}
          </Link>
        </div>

      </div>
    </main>
  )
}
