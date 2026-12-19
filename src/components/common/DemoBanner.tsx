import { FlaskConical } from 'lucide-react'
import { env } from '../../config/env'

export default function DemoBanner() {
  if (!env.useMock) return null

  return (
    <div className="border-b border-amber-200 bg-amber-50 px-4 py-2">

      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-2 text-xs text-amber-800">

        <FlaskConical size={15} />

        <span className="font-semibold">
          Chế độ thử nghiệm
        </span>

        <span>
          Dữ liệu nghiệp vụ thử nghiệm,
          dữ liệu chỉ dùng để minh họa.
        </span>

      </div>

    </div>
  )
}