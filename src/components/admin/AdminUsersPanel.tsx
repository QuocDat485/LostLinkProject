import { userErrorMessage } from '../../services/api/apiError'
import { accountRoleLabel } from '../../utils/displayLabels'
import {
  useState,
  useEffect,
  useCallback,
} from 'react'

import type { FormEvent } from 'react'

import {
  Users,
  UserCheck,
  UserX,
  UserPlus,
  Search,
  Lock,
  Unlock,
  RefreshCw,
  LoaderCircle,
  X,
  ShieldCheck,
} from 'lucide-react'

import {
  getAdminUsers,
  createAdminUser,
  updateAdminUserStatus,
} from '../../services/adminService'

import type {
  AdminUser,
} from '../../services/adminService'

export default function AdminUsersPanel() {

  const [users, setUsers] = useState<AdminUser[]>([])
  const [nextToken, setNextToken] = useState<string | null>(null)

  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('ALL')

  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)

  const [showCreate, setShowCreate] = useState(false)
  const [email, setEmail] = useState('')

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // ================= LOAD USERS =================

  const loadUsers = useCallback(async (token?: string) => {

    setLoading(true)
    setError('')

    try {
      const result = await getAdminUsers(token)

      if (!Array.isArray(result.users)) {
        throw new Error('Dữ liệu người dùng không hợp lệ.')
      }

      if (token) {

        setUsers(previous => {

          const merged = new Map(
            previous.map(user => [
              user.username,
              user,
            ])
          )

          result.users.forEach(user => {
            merged.set(user.username, user)
          })

          return Array.from(merged.values())
        })

      } else {
        setUsers(result.users)
      }

      setNextToken(result.next_token ?? null)

    } catch (err) {

      setError(
        userErrorMessage(err, 'Không thể tải danh sách người dùng.')
      )

    } finally {
      setLoading(false)
    }

  }, [])

  useEffect(() => {
    void loadUsers()
  }, [loadUsers])

  // ================= CREATE USER =================

  async function handleCreate(
    event: FormEvent<HTMLFormElement>
  ) {

    event.preventDefault()

    if (busy || !email.trim()) return

    setBusy(true)
    setError('')
    setSuccess('')

    try {

      await createAdminUser(email)

      setSuccess(
        'Tạo tài khoản thành công. Người dùng cần kiểm tra email mời đăng nhập.'
      )

      setEmail('')
      setShowCreate(false)

      await loadUsers()

    } catch (err) {

      setError(
        userErrorMessage(err, 'Không thể tạo tài khoản.')
      )

    } finally {
      setBusy(false)
    }
  }

  // ================= LOCK / UNLOCK =================

  async function handleStatus(user: AdminUser) {

    if (busy || user.role !== 'USER') return

    const enabled = !user.enabled

    const action = enabled
      ? 'mở khóa'
      : 'khóa'

    const confirmed = window.confirm(
      `Bạn có chắc chắn muốn ${action} tài khoản ${user.email || user.username}?`
    )

    if (!confirmed) return

    setBusy(true)
    setError('')
    setSuccess('')

    try {

      await updateAdminUserStatus(
        user.username,
        enabled
      )

      setUsers(previous =>
        previous.map(item =>
          item.username === user.username
            ? { ...item, enabled }
            : item
        )
      )

      setSuccess(
        enabled
          ? 'Đã mở khóa tài khoản.'
          : 'Đã khóa tài khoản.'
      )

    } catch (err) {

      setError(
        userErrorMessage(err, 'Không thể cập nhật trạng thái tài khoản.')
      )

    } finally {
      setBusy(false)
    }
  }

  // ================= FILTER USERS =================

  const filtered = users.filter(user => {

    const text = query.trim().toLowerCase()

    const matchesQuery =
      user.email.toLowerCase().includes(text) ||
      user.username.toLowerCase().includes(text)

    const matchesFilter =
      filter === 'ALL' ||
      (filter === 'ACTIVE' && user.enabled) ||
      (filter === 'LOCKED' && !user.enabled) ||
      (filter === 'ADMIN' && user.role === 'ADMIN')

    return matchesQuery && matchesFilter
  })

  const activeCount = users.filter(
    user => user.enabled
  ).length

  const lockedCount = users.filter(
    user => !user.enabled
  ).length

  return (
    <div className="space-y-6">

      {/* SUMMARY */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">

        <div className="rounded-xl border border-border bg-white p-5">
          <Users
            size={24}
            className="mb-3 text-primary"
          />

          <p className="text-sm text-text-secondary">
            Tài khoản đang hiển thị
          </p>

          <p className="mt-2 text-3xl font-bold">
            {users.length}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-white p-5">
          <UserCheck
            size={24}
            className="mb-3 text-green-600"
          />

          <p className="text-sm text-text-secondary">
            Đang bật
          </p>

          <p className="mt-2 text-3xl font-bold">
            {activeCount}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-white p-5">
          <UserX
            size={24}
            className="mb-3 text-red-600"
          />

          <p className="text-sm text-text-secondary">
            Đã khóa
          </p>

          <p className="mt-2 text-3xl font-bold">
            {lockedCount}
          </p>
        </div>

      </div>

      {/* NOTICES */}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700"
        >
          {success}
        </div>
      )}

      {/* TOOLBAR */}

      <div className="flex flex-wrap items-center justify-between gap-4">

        <h2 className="text-lg font-semibold">
          Danh sách người dùng
        </h2>

        <div className="flex flex-wrap items-center gap-3">

          <button
            type="button"
            disabled={loading || busy}
            onClick={() => void loadUsers()}
            className="flex items-center gap-2 rounded-lg border border-border bg-white px-4 py-2.5 text-sm disabled:opacity-50"
          >
            <RefreshCw
              size={17}
              className={loading ? 'animate-spin' : ''}
            />

            Làm mới
          </button>

          <button
            type="button"
            disabled={busy || loading}
            onClick={() => {
              setShowCreate(true)
              setError('')
              setSuccess('')
            }}
            className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-50"
          >
            <UserPlus size={18} />

            Thêm người dùng
          </button>

        </div>
      </div>

      {/* CREATE FORM */}

      {showCreate && (

        <section className="rounded-xl border border-border bg-white p-5">

          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-semibold">
              Tạo tài khoản mới
            </h3>

            <button
              type="button"
              disabled={busy}
              aria-label="Đóng form"
              onClick={() => {
                setShowCreate(false)
                setEmail('')
              }}
            >
              <X size={20} />
            </button>
          </div>

          <form
            onSubmit={handleCreate}
            className="space-y-4"
          >

            <div>
              <label
                htmlFor="new-user-email"
                className="mb-2 block text-sm font-medium"
              >
                Email người dùng
              </label>

              <input
                id="new-user-email"
                type="email"
                required
                disabled={busy}
                value={email}
                onChange={event => setEmail(event.target.value)}
                placeholder="student@example.com"
                className="w-full rounded-lg border border-border px-4 py-3 text-sm outline-none focus:border-primary"
              />
            </div>

            <p className="text-sm text-text-secondary">
              Tài khoản mới có vai trò User.
              Người dùng sẽ nhận email hướng dẫn thiết lập mật khẩu.
            </p>

            <button
              type="submit"
              disabled={busy}
              className="flex items-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
            >
              {busy && (
                <LoaderCircle
                  size={17}
                  className="animate-spin"
                />
              )}

              {busy ? 'Đang tạo...' : 'Tạo tài khoản'}
            </button>

          </form>

        </section>
      )}

      {/* SEARCH AND FILTER */}

      <div className="flex flex-wrap gap-3">

        <div className="flex min-w-0 flex-1 items-center gap-3 rounded-lg border border-border bg-white px-4 py-3">

          <Search
            size={18}
            className="text-text-muted"
          />

          <input
            value={query}
            onChange={event => setQuery(event.target.value)}
            placeholder="Tìm theo email hoặc mã tài khoản..."
            aria-label="Tìm kiếm người dùng"
            className="min-w-0 flex-1 bg-transparent text-sm outline-none"
          />
        </div>

        <select
          value={filter}
          onChange={event => setFilter(event.target.value)}
          aria-label="Lọc trạng thái"
          className="rounded-lg border border-border bg-white px-4 py-3 text-sm"
        >
          <option value="ALL">Tất cả</option>
          <option value="ACTIVE">Đang bật</option>
          <option value="LOCKED">Đã khóa</option>
          <option value="ADMIN">Admin</option>
        </select>

      </div>

      <p className="text-sm text-text-secondary">
        {filtered.length} tài khoản phù hợp trong danh sách hiện tại
      </p>

      {/* USER TABLE */}

      <div className="overflow-x-auto rounded-xl border border-border bg-white">

        <table className="w-full text-left text-sm">

          <thead className="border-b border-border bg-gray-50">

            <tr>
              <th className="px-5 py-4">Email</th>
              <th className="px-5 py-4">Vai trò</th>
              <th className="px-5 py-4">Trạng thái</th>
              <th className="px-5 py-4">Thao tác</th>
            </tr>

          </thead>

          <tbody className="divide-y divide-gray-100">

            {filtered.map(user => (

              <tr
                key={user.username}
                className="hover:bg-gray-50"
              >

                <td className="whitespace-nowrap px-5 py-4">

                  <p className="font-medium">
                    {user.email || user.username}
                  </p>

                  <p
                    title={user.username}
                    className="mt-1 max-w-52 truncate text-xs text-text-secondary"
                  >
                    {user.username}
                  </p>

                </td>

                <td className="px-5 py-4">

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-medium ${
                      user.role === 'ADMIN'
                        ? 'bg-purple-100 text-purple-700'
                        : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {accountRoleLabel(user.role)}
                  </span>

                </td>

                <td className="whitespace-nowrap px-5 py-4">

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-medium ${
                      !user.enabled
                        ? 'bg-red-100 text-red-700'
                        : user.status === 'FORCE_CHANGE_PASSWORD'
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-green-100 text-green-700'
                    }`}
                  >
                    {!user.enabled
                      ? 'Đã khóa'
                      : user.status === 'FORCE_CHANGE_PASSWORD'
                        ? 'Chờ đổi mật khẩu'
                        : 'Đang hoạt động'}
                  </span>

                </td>

                <td className="px-5 py-4">

                  {user.role !== 'USER' ? (

                    <span className="flex items-center gap-2 whitespace-nowrap text-xs text-text-secondary">

                      <ShieldCheck size={16} />

                      Được bảo vệ

                    </span>

                  ) : (

                    <button
                      type="button"
                      disabled={busy || loading}
                      onClick={() => void handleStatus(user)}
                      className={`flex items-center gap-2 whitespace-nowrap rounded-lg border px-3 py-2 text-xs font-medium disabled:opacity-50 ${
                        user.enabled
                          ? 'border-red-200 text-red-600 hover:bg-red-50'
                          : 'border-green-200 text-green-700 hover:bg-green-50'
                      }`}
                    >

                      {user.enabled ? (
                        <Lock size={15} />
                      ) : (
                        <Unlock size={15} />
                      )}

                      {user.enabled
                        ? 'Khóa'
                        : 'Mở khóa'}

                    </button>

                  )}

                </td>

              </tr>

            ))}

            {!filtered.length && !loading && (

              <tr>
                <td
                  colSpan={4}
                  className="p-10 text-center text-text-secondary"
                >
                  Không tìm thấy tài khoản.
                </td>
              </tr>

            )}

            {loading && (

              <tr>
                <td colSpan={4} className="p-6">

                  <div className="flex items-center justify-center gap-3 text-text-secondary">

                    <LoaderCircle
                      size={20}
                      className="animate-spin text-primary"
                    />

                    Đang tải người dùng...

                  </div>

                </td>
              </tr>

            )}

          </tbody>

        </table>

      </div>

      {/* PAGINATION */}

      {nextToken && (

        <button
          type="button"
          disabled={loading || busy}
          onClick={() => void loadUsers(nextToken)}
          className="rounded-lg border border-border bg-white px-5 py-2.5 text-sm font-medium text-primary disabled:opacity-50"
        >
          Tải thêm người dùng
        </button>

      )}

    </div>
  )
}
