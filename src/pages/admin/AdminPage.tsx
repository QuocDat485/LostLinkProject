import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { signOut } from 'aws-amplify/auth'
import { useAuth } from '../../context/auth-context'
import { reportTypeLabel, reportStatusLabel } from '../../utils/displayLabels'
import { useMemberReports } from '../../hooks/useMember'
import type { Report } from '../../types/report'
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

function ReportTable({ reports }: { reports: Report[] }) {
  const columns = ['Mã bài', 'Vật phẩm', 'Loại bài', 'Khu vực', 'Trạng thái']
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
          {reports.map(report => (
            <tr key={report.id} className="transition hover:bg-gray-50">
              <td className="whitespace-nowrap px-5 py-4">{report.id}</td>
              <td className="min-w-48 break-words px-5 py-4">{report.title}</td>
              <td className="whitespace-nowrap px-5 py-4">
                <span className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                  report.type === 'LOST' ? 'bg-amber-100 text-amber-700' : 'bg-blue-100 text-blue-700'
                }`}>
                  {reportTypeLabel(report.type)}
                </span>
              </td>
              <td className="px-5 py-4">{report.location || '—'}</td>
              <td className="whitespace-nowrap px-5 py-4">
                <span className="inline-flex rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-green-700">
                  {reportStatusLabel(report.status, report.type)}
                </span>
              </td>
            </tr>
          ))}

          {!reports.length && (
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

function ReportSection({ overview, onOpenUsers }: {
  overview: boolean
  onOpenUsers: () => void
}) {
  const feed = useMemberReports()
  const [query, setQuery] = useState('')
  const reports = feed.data.filter(report => report.status === 'OPEN')
  const term = query.trim().toLowerCase()
  const filtered = overview ? reports.slice(0, 5) : reports.filter(report =>
    [report.id, report.title, report.location, report.type, report.status,
      reportTypeLabel(report.type), reportStatusLabel(report.status, report.type)]
      .some(value => value?.toLowerCase().includes(term))
  )

  const count = (type: Report['type']) => {
    if (feed.isPending || feed.isError) return '—'
    return reports.filter(report => report.type === type).length
  }

  return (
    <div className="space-y-6">
      {overview && (
        <div className="grid gap-4 sm:grid-cols-3">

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
            value={count('LOST')}
            icon={Package}
            color="bg-amber-100 text-amber-700"
          />

          <StatCard
            title="Bài nhặt được đồ"
            value={count('FOUND')}
            icon={Package}
            color="bg-blue-100 text-blue-700"
          />

        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold">
            {overview ? 'Bài đăng gần đây' : 'Quản lý bài đăng'}
          </h2>
          <p className="mt-1 text-sm text-text-secondary">
            Bài đăng công khai đang mở.
            {feed.hasNextPage && (overview
              ? ' Thống kê chỉ tính các bài đã tải.'
              : ' Tìm kiếm trong các bài đã tải.')}
          </p>
        </div>
        {!overview && (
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
        )}
      </div>

      {feed.isPending && <p role="status">Đang tải bài đăng…</p>}
      {feed.isError && (
        <p role="alert" className="text-sm text-red-700">
          Chưa tải được đầy đủ bài đăng.
          <button className="ml-2 underline" onClick={() => void feed.refetch()}>Thử lại</button>
        </p>
      )}
      {!feed.isPending && (!feed.isError || reports.length > 0) && (
        <>
          {!overview && <p className="text-sm text-text-secondary">{filtered.length} kết quả</p>}
          <ReportTable reports={filtered} />
          {feed.hasNextPage && (
            <button
              className="rounded-lg border border-border bg-white px-4 py-2 text-sm font-medium disabled:opacity-50"
              disabled={feed.isFetchingNextPage}
              onClick={() => void feed.fetchNextPage()}
            >
              {feed.isFetchingNextPage ? 'Đang tải…' : overview ? 'Tải thêm để cập nhật thống kê' : 'Tải thêm bài đăng'}
            </button>
          )}
        </>
      )}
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

          {(currentSection.id === 'overview' || currentSection.id === 'reports') && (
            <ReportSection
              key={currentSection.id}
              overview={currentSection.id === 'overview'}
              onOpenUsers={() => navigateSection('users')}
            />
          )}

          {currentSection.id === 'users' && <AdminUsersPanel />}

          {(currentSection.id === 'matches' || currentSection.id === 'processing') && (
            <p className="rounded-xl border border-border bg-white p-6 text-sm text-text-secondary">
              Chưa có dữ liệu {currentSection.id === 'matches' ? 'ghép cặp AI' : 'xử lý AI'} cấp quản trị.
            </p>
          )}

        </main>
      </div>
    </div>
  )
}
