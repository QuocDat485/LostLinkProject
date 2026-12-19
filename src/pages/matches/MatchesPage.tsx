import { userErrorMessage } from '../../services/api/apiError'

import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/auth-context'
import MemberImage from '../../components/common/MemberImage'

import {
  Sparkles,
  MapPin,
  Package,
  RefreshCw,
  LoaderCircle,
  ArrowLeftRight,
} from 'lucide-react'

import { aiReports, aiMatchKey } from '../../services/aiReportService'
import type { AISource } from '../../services/aiReportService'
import { loadMatches } from '../../services/aiMatches'
import type { MatchReport } from '../../services/aiMatches'
import { memberService } from '../../services/memberService'
import { matchStatusLabel } from '../../utils/displayLabels'

function ScoreRow({
  label,
  value,
}: {
  label: string
  value: number | null
}) {
  const valid =
    typeof value === 'number' &&
    Number.isFinite(value)

  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span className="text-text-secondary">
          {label}
        </span>

        <span className="font-semibold text-primary">
          {valid ? value.toFixed(3) : '—'}
        </span>
      </div>

      <div className="h-2 overflow-hidden rounded-full bg-gray-100">
        <div
          className="h-full rounded-full bg-primary"
          style={{
            width: `${
              valid
                ? Math.max(0, Math.min(1, value)) * 100
                : 0
            }%`,
          }}
        />
      </div>
    </div>
  )
}

function ReportItem({
  report,
}: {
  report: MatchReport
}) {

  const member = report.member
  const found = (member?.type || report.report_type) === 'FOUND'

  return (
    <div className="min-w-0 rounded-xl border border-border p-4">

      <div className="flex h-24 items-center justify-center overflow-hidden rounded-lg bg-primary-light">
        {member?.imageIds?.[0] ? <MemberImage reportId={member.reportId} imageId={member.imageIds[0]} title={member.title} /> : <Package size={36} className="text-primary" />}
      </div>

      <span className={`mt-3 inline-block rounded-full px-2 py-1 text-xs font-semibold ${
        found
          ? 'bg-green-100 text-green-700'
          : 'bg-orange-100 text-orange-700'
      }`}>
        {found ? 'Đã nhặt được' : 'Bị thất lạc'}
      </span>

      <h3 className="mt-2 break-words font-semibold">
        {member?.title || report.title || 'Vật phẩm chưa có tên'}
      </h3>

      <p className="mt-2 flex items-center gap-1 text-xs text-text-secondary">
        <MapPin size={14} />
        {member?.location || report.location || 'Chưa có vị trí'}
      </p>

      <p className="mt-2 text-xs leading-relaxed text-text-secondary">
        {member?.description || report.caption}
      </p>

      {member?.occurredAt && <p className="mt-2 text-xs text-text-secondary">{new Date(member.occurredAt).toLocaleString('vi-VN')}</p>}
      <p className="mt-2 break-all text-xs text-text-secondary">
        Mã bài đăng: {member?.reportId || report.report_id}
      </p>
      {member && <Link to={'/reports/' + encodeURIComponent(member.reportId)} className="mt-2 inline-block text-xs font-semibold text-primary hover:underline">Xem chi tiết</Link>}

    </div>
  )
}

function LiveMatches({ source }: { source: AISource }) {
  const { user } = useAuth()
  const userId = user?.userId || ''
  const query = useQuery({
    queryKey: [...aiMatchKey, source, userId],
    queryFn: ({ signal }) => loadMatches(aiReports.matches, memberService.detail, source, userId, signal),
    enabled: !!userId,
  })
  const matches = query.data || []
  const loading = query.isPending
  const error = query.error ? userErrorMessage(query.error, 'Chưa thể tải danh sách đề xuất. Vui lòng thử lại.') : ''

  return (

    <main className="mx-auto max-w-6xl px-4 py-6">

      <section className="rounded-2xl bg-primary-light p-6">

        <div className="flex items-center gap-2 text-xs font-semibold text-primary">
          <Sparkles size={16} />
          GỢI Ý VẬT PHẨM
        </div>

        <h1 className="mt-3 text-3xl font-bold">
          Vật phẩm có khả năng trùng khớp
        </h1>

        <p className="mt-2 text-sm text-text-secondary">
          AI kết hợp hình ảnh, văn bản, vị trí
          và thời gian để đề xuất các cặp vật phẩm.
        </p>

      </section>

      <div className="mt-5 flex items-center justify-between gap-3">

        <div>
          <h2 className="font-bold">
            Vật phẩm được đề xuất
          </h2>

          <p className="mt-1 text-xs text-text-secondary">
            {loading
              ? 'Đang tải...'
              : `${matches.length} cặp vật phẩm`}
          </p>
        </div>

        <button
          type="button"
          disabled={query.isFetching}
          onClick={() => void query.refetch()}
          className="flex items-center gap-2 rounded-lg border border-border bg-white px-4 py-2 text-sm font-medium disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={query.isFetching ? 'animate-spin' : ''}
          />
          Làm mới
        </button>

      </div>

      {loading ? (

        <div className="mt-5 rounded-xl border border-border bg-white p-10 text-center">
          <LoaderCircle
            className="mx-auto animate-spin text-primary"
            size={36}
          />
          <p className="mt-3 text-sm">
            Đang tải kết quả AI...
          </p>
        </div>

      ) : error ? (

        <div role="alert" className="mt-5 rounded-lg bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>

      ) : matches.length === 0 ? (

        <div className="mt-5 rounded-xl border border-dashed border-border p-10 text-center">
          Chưa có vật phẩm phù hợp.
        </div>

      ) : (

        <div className="mt-5 grid gap-5 lg:grid-cols-2">

          {matches.map(match => (

            <article
              key={match.match_id}
              className="space-y-4 rounded-2xl border border-border bg-white p-4"
            >

              <div className="flex items-center justify-between gap-2">

                <span className="flex items-center gap-1 rounded-full bg-primary-light px-3 py-1 text-xs font-semibold text-primary">
                  <Sparkles size={14} />
                  {matchStatusLabel(match.status)}
                </span>

                <div className="text-right">
                  <p className="text-xs text-text-secondary">
                    Mức độ phù hợp tổng thể
                  </p>

                  <p className="text-2xl font-bold text-primary">
                    {match.final_score.toFixed(3)}
                  </p>
                </div>

              </div>

              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">

                <ReportItem report={match.lost_report} />

                <ArrowLeftRight
                  size={20}
                  className="text-primary"
                />

                <ReportItem report={match.found_report} />

              </div>

              <div className="space-y-3 rounded-xl bg-background p-4">

                <h3 className="text-sm font-semibold">
                  Các điểm tương đồng
                </h3>

                <ScoreRow label="Mức độ tương đồng chung" value={match.matching_score} />
                <ScoreRow
                  label="Hình ảnh"
                  value={match.image_similarity}
                />

                <ScoreRow
                  label="Mô tả"
                  value={match.text_similarity}
                />

                <ScoreRow
                  label="Khu vực"
                  value={match.location_score}
                />

                <ScoreRow
                  label="Thời gian"
                  value={match.time_score}
                />

              </div>

              <p className="text-xs leading-relaxed text-text-secondary">
                Hãy kiểm tra thông tin vật phẩm trước khi gửi yêu cầu nhận đồ. Kết quả trên chỉ là gợi ý từ AI.
              </p>

            </article>

          ))}

        </div>

      )}

      <p className="mt-6 text-center text-xs text-text-secondary">
        {source === 'MEM2' ? 'LostLink · Đề xuất vật phẩm' : 'LostLink · Đề xuất thử nghiệm'}
      </p>

    </main>

  )
}

export default function MatchesPage({ source = 'MEM2' }: { source?: AISource }) {
  return <LiveMatches source={source} />
}
