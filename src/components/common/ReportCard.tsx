
import {
  Backpack,
  KeyRound,
  Clock3,
  CreditCard,
  FileText,
  MapPin,
  Package,
  Smartphone,
  ArrowUpRight,
} from 'lucide-react'

import type {
  Report,
  ReportCategory,
} from '../../types/report'

import { Link } from 'react-router-dom'
import MemberImage from './MemberImage'
import { reportStatusLabel } from '../../utils/displayLabels'

const categoryIcons = {
  'Điện tử': Smartphone,
  'Ví & phụ kiện': CreditCard,
  'Giấy tờ': FileText,
  'Balo & túi': Backpack,
  'Khác': Package,
  'Chìa khóa': KeyRound,
} satisfies Record<ReportCategory, typeof Package>

const categoryColors: Record<ReportCategory, string> = {
  'Điện tử': 'bg-[#E5F3EF] text-[#267A60]',
  'Ví & phụ kiện': 'bg-[#F1EDE3] text-[#876D44]',
  'Giấy tờ': 'bg-[#EAEFF6] text-[#45648B]',
  'Balo & túi': 'bg-[#E9EEE7] text-[#486C54]',
  'Khác': 'bg-[#E7F4EA] text-[#33734E]',
  'Chìa khóa': 'bg-[#F1EDE3] text-[#876D44]',
}

interface ReportCardProps {
  report: Report
}

export default function ReportCard({
  report,
}: ReportCardProps) {
  const Icon = categoryIcons[report.category]
  const isLost = report.type === 'LOST'
  const isCompleted = report.status === 'COMPLETED' || report.status === 'RESOLVED'
  const isInactive = isCompleted || report.status === 'RESERVED' || report.status === 'CLOSED'

  return (
    <article className="group overflow-hidden rounded-xl border border-border bg-white transition hover:-translate-y-0.5 hover:shadow-md">

      {/* Image */}
      <div
        className={`relative flex h-32 items-center justify-center overflow-hidden ${
          categoryColors[report.category]
        }`}
      >

        {report.source === 'member2' && report.imageIds?.[0] ? <MemberImage reportId={report.id} imageId={report.imageIds[0]} title={report.title} /> : report.imageUrl ? (
          <img
            src={report.imageUrl}
            alt={report.title}
            loading="lazy"
            className="h-full w-full object-contain"
          />
        ) : (
          <>
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/60">
              <Icon size={32} strokeWidth={1.5} />
            </div>

            <span className="absolute bottom-2 right-3 text-[10px]">
              Ảnh minh họa
            </span>
          </>
        )}

        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-medium text-text-primary">
          {report.category}
        </span>

      </div>

      {/* Content */}
      <div className="p-3.5">

        <span
          className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${
            isInactive
              ? 'bg-primary-light text-primary'
              : isLost
              ? 'bg-red-50 text-red-700'
              : 'bg-emerald-50 text-emerald-800'
          }`}
        >
          {reportStatusLabel(report.status || 'OPEN', report.type)}
        </span>

        <h3 className="mt-2 line-clamp-2 text-base font-semibold">
          {report.title}
        </h3>

        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-text-secondary">

          <span className="flex items-center gap-1">
            <MapPin size={14} />
            {report.location}
          </span>

          <span className="flex items-center gap-1">
            <Clock3 size={14} />
            {report.postedLabel}
          </span>

        </div>

        <div className="mt-3 border-t border-border pt-2.5">

  <Link
    to={`/reports/${report.id}`}
    className="flex items-center justify-between text-xs font-semibold text-primary transition hover:text-primary-dark hover:underline"
  >
    Xem chi tiết
    <ArrowUpRight size={15} />
  </Link>

</div>

      </div>
    </article>
  )
}
