import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { signOut } from 'aws-amplify/auth'
import { useAuth } from '../../context/auth-context'
import { accountRoleLabel, reportTypeLabel, reportStatusLabel, processingStatusLabel, matchStatusLabel } from '../../utils/displayLabels'
import { useAccountDisplayName } from '../../hooks/useAccountDisplayName'

import AdminUsersPanel from '../../components/admin/AdminUsersPanel'

import {
  LayoutDashboard,
  Users,
  Package,
  ScanSearch,
  Activity,
  ShieldCheck,
  LogOut,
  Search,
  Menu,
  X,
  LoaderCircle,
} from 'lucide-react'

// ================= NAVIGATION =================

const sections = [
  { id: 'overview', label: 'Tổng quan', icon: LayoutDashboard },
  { id: 'users', label: 'Người dùng', icon: Users },
  { id: 'reports', label: 'Bài đăng', icon: Package },
  { id: 'matches', label: 'Ghép cặp AI', icon: ScanSearch },
  { id: 'processing', label: 'Xử lý AI', icon: Activity },
]

// ================= MOCK DATA =================

// Dữ liệu minh họa cho các trang thống kê
// Trang quản lý người dùng sử dụng Cognito API thật.

const reports = [
  ['RPT-001', 'Balo đen', 'LOST', 'Thư viện', 'OPEN'],
  ['RPT-002', 'Tai nghe', 'FOUND', 'Khu A', 'OPEN'],
  ['RPT-003', 'Ví da', 'FOUND', 'Khu B', 'OPEN'],
  ['RPT-004', 'Bình nước', 'LOST', 'Căn tin', 'OPEN'],
  ['RPT-005', 'Thẻ sinh viên', 'FOUND', 'Thư viện', 'CLOSED'],
]

const matches = [
  ['MAT-001', 'RPT-001', 'RPT-003', '82%', 'CANDIDATE'],
  ['MAT-002', 'RPT-004', 'RPT-002', '76%', 'CANDIDATE'],
]

const processing = [
  ['RPT-001', 'Balo đen', 'READY', '3335 ms'],
  ['RPT-002', 'Tai nghe', 'READY', '4120 ms'],
  ['RPT-003', 'Ví da', 'READY', '4896 ms'],
  ['RPT-004', 'Bình nước', 'PROCESSING', '—'],
  ['RPT-005', 'Thẻ sinh viên', 'PENDING', '—'],
]

// ================= STATUS =================

const statusColors: Record<string, string> = {
  READY: 'bg-green-100 text-green-700',
  ACTIVE: 'bg-green-100 text-green-700',
  OPEN: 'bg-green-100 text-green-700',
  ADMIN: 'bg-purple-100 text-purple-700',
  USER: 'bg-gray-100 text-gray-600',
  LOST: 'bg-amber-100 text-amber-700',
  FOUND: 'bg-blue-100 text-blue-700',
  PENDING: 'bg-amber-100 text-amber-700',
  PROCESSING: 'bg-blue-100 text-blue-700',
  FAILED: 'bg-red-100 text-red-700',
  LOCKED: 'bg-red-100 text-red-700',
  CLOSED: 'bg-gray-100 text-gray-600',
  CANDIDATE: 'bg-purple-100 text-purple-700',
}

function StatusBadge({ value }: { value: string }) {
  const color = statusColors[value]

  if (!color) {
    return <span>{value}</span>
  }

  const label = ['READY', 'PENDING', 'PROCESSING', 'FAILED'].includes(value)
    ? processingStatusLabel(value)
    : ['LOST', 'FOUND'].includes(value)
      ? reportTypeLabel(value)
      : ['ADMIN', 'USER'].includes(value)
        ? accountRoleLabel(value)
        : value === 'ACTIVE' ? 'Đang hoạt động'
          : value === 'LOCKED' ? 'Đã khóa'
            : value === 'CANDIDATE' ? matchStatusLabel(value) : reportStatusLabel(value)

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${color}`}
    >
      {label}
    </span>
  )
}

// ================= DATA TABLE =================

function DataTable({
  columns,
  rows,
}: {
  columns: string[]
  rows: string[][]
}) {
  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-white">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-border bg-gray-50">
          <tr>
            {columns.map(column => (
              <th
                key={column}
                className="whitespace-nowrap px-5 py-4 font-semibold text-text-secondary"
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>

        <tbody className="divide-y divide-gray-100">
          {rows.map(row => (
            <tr
              key={row[0]}
              className="transition hover:bg-gray-50"
            >
              {row.map((value, index) => (
                <td
                  key={index}
                  className="whitespace-nowrap px-5 py-4"
                >
                  <StatusBadge value={value} />
                </td>
              ))}
            </tr>
          ))}

          {!rows.length && (
            <tr>
              <td
                colSpan={columns.length}
                className="px-5 py-10 text-center text-text-secondary"
              >
                Không tìm thấy dữ liệu phù hợp.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}

// ================= STAT CARD =================

function StatCard({
  title,
  value,
  icon: Icon,
  color,
}: {
  title: string
  value: number | string
  icon: typeof Users
  color: string
}) {
  return (
    <article className="rounded-xl border border-border bg-white p-5">
      <div className={`mb-4 inline-flex rounded-xl p-3 ${color}`}>
        <Icon size={21} />
      </div>

      <p className="text-sm text-text-secondary">
        {title}
      </p>

      <h3 className="mt-2 text-3xl font-bold text-text-primary">
        {value}
      </h3>
    </article>
  )
}

// ================= OVERVIEW =================

function OverviewPage({
  onOpenUsers,
}: {
  onOpenUsers: () => void
}) {
  const statuses = [
    { name: 'READY', color: 'bg-green-600' },
    { name: 'PROCESSING', color: 'bg-blue-500' },
    { name: 'PENDING', color: 'bg-amber-500' },
    { name: 'FAILED', color: 'bg-red-500' },
  ]

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">

        <button
          type="button"
          onClick={onOpenUsers}
          className="text-left"
        >
          <StatCard
            title="Quản lý người dùng"
            value="Xem"
            icon={Users}
            color="bg-green-100 text-green-700"
          />
        </button>

        <StatCard
          title="Bài báo mất đồ"
          value={reports.filter(row => row[2] === 'LOST').length}
          icon={Package}
          color="bg-amber-100 text-amber-700"
        />

        <StatCard
          title="Bài nhặt được đồ"
          value={reports.filter(row => row[2] === 'FOUND').length}
          icon={Package}
          color="bg-blue-100 text-blue-700"
        />

        <StatCard
          title="Cặp AI đề xuất"
          value={matches.length}
          icon={ScanSearch}
          color="bg-purple-100 text-purple-700"
        />
      </div>

      <section className="rounded-xl border border-border bg-white p-6">
        <h2 className="text-lg font-semibold">
          Trạng thái xử lý AI
        </h2>

        <div className="mt-6 space-y-5">
          {statuses.map(status => {
            const count = processing.filter(
              row => row[2] === status.name
            ).length

            const percentage = processing.length
              ? count / processing.length * 100
              : 0

            return (
              <div
                key={status.name}
                className="flex items-center gap-4"
              >
                <span className="w-24 text-xs font-medium">
                  {processingStatusLabel(status.name)}
                </span>

                <div className="h-2 flex-1 overflow-hidden rounded-full bg-gray-100">
                  <div
                    className={`h-full rounded-full ${status.color}`}
                    style={{ width: `${percentage}%` }}
                  />
                </div>

                <span className="w-8 text-right text-sm font-semibold">
                  {count}
                </span>
              </div>
            )
          })}
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-lg font-semibold">
          Bài đăng gần đây
        </h2>

        <DataTable
          columns={[
            'Mã bài',
            'Vật phẩm',
            'Loại bài',
            'Khu vực',
            'Trạng thái',
          ]}
          rows={reports}
        />
      </section>
    </div>
  )
}

// ================= MANAGEMENT PAGE =================

function ManagementPage({
  title,
  description,
  columns,
  rows,
}: {
  title: string
  description: string
  columns: string[]
  rows: string[][]
}) {
  const [query, setQuery] = useState('')

  const filtered = rows.filter(row =>
    row.some(value =>
      value.toLowerCase().includes(
        query.trim().toLowerCase()
      )
    )
  )

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">

        <div>
          <h2 className="text-lg font-semibold">
            {title}
          </h2>

          <p className="mt-1 text-sm text-text-secondary">
            {description}
          </p>
        </div>

        <div className="flex w-full max-w-xs items-center gap-2 rounded-lg border border-border bg-white px-4 py-2.5">
          <Search
            size={17}
            className="text-gray-400"
          />

          <input
            value={query}
            onChange={event => setQuery(event.target.value)}
            placeholder="Tìm kiếm..."
            aria-label="Tìm kiếm dữ liệu quản trị"
            className="min-w-0 flex-1 bg-transparent text-sm outline-none"
          />
        </div>
      </div>

      <p className="mb-3 text-sm text-text-secondary">
        {filtered.length} kết quả
      </p>

      <DataTable
        columns={columns}
        rows={filtered}
      />
    </div>
  )
}

// ================= ADMIN PAGE =================

export default function AdminPage() {
  const [params, setParams] = useSearchParams()

  const navigate = useNavigate()
  const { refreshUser } = useAuth()
  const accountName = useAccountDisplayName()

  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [error, setError] = useState('')

  const currentSection =
    sections.find(
      section => section.id === params.get('tab')
    ) ?? sections[0]

  function navigateSection(section: string) {
    setParams(
      section === 'overview'
        ? {}
        : { tab: section }
    )

    setSidebarOpen(false)
  }

  // ================= LOGOUT =================

  async function handleLogout() {
    if (signingOut) return

    setSigningOut(true)
    setError('')

    try {
      await signOut()
      await refreshUser()

      navigate('/login', {
        replace: true,
      })
    } catch {
      setError(
        'Không thể đăng xuất. Vui lòng thử lại.'
      )
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 text-text-primary">

      {/* MOBILE HEADER */}

      <header className="flex items-center justify-between border-b border-border bg-white px-5 py-4 lg:hidden">
        <div className="flex items-center gap-3">
          <ShieldCheck
            size={23}
            className="text-primary"
          />

          <span className="font-bold">
            LostLink Admin
          </span>
        </div>

        <button
          type="button"
          aria-label="Menu quản trị"
          aria-expanded={sidebarOpen}
          onClick={() => setSidebarOpen(!sidebarOpen)}
        >
          {sidebarOpen ? <X /> : <Menu />}
        </button>
      </header>

      <div className="mx-auto flex min-h-screen max-w-[1600px]">

        {/* ADMIN SIDEBAR */}

        <aside
          className={`${
            sidebarOpen ? 'block' : 'hidden'
          } w-full shrink-0 border-r border-border bg-white lg:sticky lg:top-0 lg:block lg:h-screen lg:w-64`}
        >

          {/* BRANDING */}

          <div className="hidden border-b border-border p-6 lg:block">
            <div className="flex items-center gap-3">

              <div className="rounded-xl bg-primary-light p-3 text-primary">
                <ShieldCheck size={23} />
              </div>

              <div>
                <h1 className="font-bold">
                  LostLink
                </h1>

                <p className="text-xs text-text-secondary">
                  Quản trị hệ thống
                </p>
              </div>
            </div>
          </div>

          {/* NAVIGATION */}

          <nav
            aria-label="Menu quản trị"
            className="space-y-2 p-4"
          >
            {sections.map(section => {
              const Icon = section.icon

              const active =
                currentSection.id === section.id

              return (
                <button
                  key={section.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => navigateSection(section.id)}
                  className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium transition ${
                    active
                      ? 'bg-primary-light text-primary'
                      : 'text-text-secondary hover:bg-gray-100'
                  }`}
                >
                  <Icon size={19} />
                  {section.label}
                </button>
              )
            })}

            {/* LOGOUT */}

            <div className="mt-8 border-t border-border pt-4">
              <button
                type="button"
                disabled={signingOut}
                onClick={handleLogout}
                className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {signingOut ? (
                  <LoaderCircle
                    size={18}
                    className="animate-spin"
                  />
                ) : (
                  <LogOut size={18} />
                )}

                {signingOut
                  ? 'Đang đăng xuất...'
                  : 'Đăng xuất'}
              </button>

              {error && (
                <p
                  role="alert"
                  className="mt-2 px-4 text-xs text-red-600"
                >
                  {error}
                </p>
              )}
            </div>
          </nav>
        </aside>

        {/* ADMIN CONTENT */}

        <main
          className={`min-w-0 flex-1 p-5 lg:block lg:p-8 ${
            sidebarOpen ? 'hidden' : 'block'
          }`}
        >

          {/* HEADER */}

          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold">
                {currentSection.label}
              </h1>

              <p className="mt-1 text-sm text-text-secondary">
                Quản trị hệ thống LostLink
              </p>
            </div>

            <div title={accountName} className="flex max-w-full items-center gap-2 rounded-full bg-primary-light px-4 py-2 text-xs font-semibold text-primary">
              <span className="max-w-[180px] truncate">{accountName}</span>
              <span className="shrink-0 font-medium">· Quản trị viên</span>
            </div>
          </div>

          {/* Chỉ hiển thị cảnh báo tại các trang còn dùng mock */}

          {currentSection.id !== 'users' && (
            <div className="mb-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              Số liệu minh họa, chưa phải thống kê thực tế.
            </div>
          )}

          {/* OVERVIEW */}

          {currentSection.id === 'overview' && (
            <OverviewPage
              onOpenUsers={() => navigateSection('users')}
            />
          )}

          {/* REAL COGNITO USER MANAGEMENT */}

          {currentSection.id === 'users' && (
            <AdminUsersPanel />
          )}

          {/* REPORTS */}

          {currentSection.id === 'reports' && (
            <ManagementPage
              key="reports"
              title="Quản lý bài đăng"
              description="Theo dõi các bài báo mất đồ và nhặt được đồ."
              columns={[
                'Mã bài',
                'Vật phẩm',
                'Loại bài',
                'Khu vực',
                'Trạng thái',
              ]}
              rows={reports}
            />
          )}

          {/* AI MATCHING */}

          {currentSection.id === 'matches' && (
            <ManagementPage
              key="matches"
              title="Kết quả AI Matching"
              description="Theo dõi các cặp vật phẩm được đề xuất."
              columns={[
                'Mã ghép cặp',
                'Bài báo mất đồ',
                'Bài nhặt được đồ',
                'Mức độ tương đồng',
                'Trạng thái',
              ]}
              rows={matches}
            />
          )}

          {/* AI PROCESSING */}

          {currentSection.id === 'processing' && (
            <ManagementPage
              key="processing"
              title="Tiến trình xử lý AI"
              description="Theo dõi tiến độ phân tích hình ảnh vật phẩm."
              columns={[
                'Mã bài',
                'Vật phẩm',
                'Trạng thái',
                'Thời gian xử lý',
              ]}
              rows={processing}
            />
          )}

        </main>
      </div>
    </div>
  )
}
