import {
  Search,
  Package,
  Clock3,
  ShieldCheck,
  CircleCheck,
} from 'lucide-react'

import type { Report } from '../../types/report'
import type { Claim } from '../../types/claim'

interface ReportStatusBadgeProps {
  report: Report
  claims?: Claim[]
}

export default function ReportStatusBadge({
  report,
  claims = [],
}: ReportStatusBadgeProps) {

  const completed =
    report.status === 'COMPLETED'

  const approved = claims.find(
    (claim) => claim.status === 'APPROVED'
  )

  const pending = claims.some(
    (claim) => claim.status === 'PENDING'
  )

  const config = completed
    ? {
        label: 'Đã bàn giao',
        icon: CircleCheck,
        color: 'bg-primary-light text-primary',
      }
    : approved
      ? {
          label: 'Chờ bàn giao',
          icon: ShieldCheck,
          color: 'bg-blue-50 text-blue-700',
        }
      : pending
        ? {
            label: 'Chờ xét duyệt',
            icon: Clock3,
            color: 'bg-amber-50 text-amber-700',
          }
        : report.type === 'LOST'
          ? {
              label: 'Đang tìm đồ',
              icon: Search,
              color: 'bg-red-50 text-red-700',
            }
          : {
              label: 'Đang tìm chủ',
              icon: Package,
              color: 'bg-emerald-50 text-emerald-700',
            }

  const Icon = config.icon

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${config.color}`}
    >
      <Icon size={13} />
      {config.label}
    </span>
  )
}
