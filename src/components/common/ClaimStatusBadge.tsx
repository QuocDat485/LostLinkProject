import {
  Clock3,
  CircleCheck,
  CircleX,
} from 'lucide-react'

import type { ClaimStatus } from '../../types/claim'

const statusConfig = {
  PENDING: {
    label: 'Chờ xét duyệt',
    icon: Clock3,
    className: 'bg-amber-50 text-amber-700',
  },
  APPROVED: {
    label: 'Đã chấp thuận',
    icon: CircleCheck,
    className: 'bg-emerald-50 text-emerald-700',
  },
  REJECTED: {
    label: 'Đã từ chối',
    icon: CircleX,
    className: 'bg-red-50 text-red-700',
  },
}

interface ClaimStatusBadgeProps {
  status: ClaimStatus
}

export default function ClaimStatusBadge({
  status,
}: ClaimStatusBadgeProps) {
  const config = statusConfig[status]
  const Icon = config.icon

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${config.className}`}
    >
      <Icon size={13} />
      {config.label}
    </span>
  )
}