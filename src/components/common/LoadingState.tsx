import { LoaderCircle } from 'lucide-react'

export default function LoadingState() {
  return (
    <div role="status" className="flex items-center justify-center gap-2 rounded-xl border border-border bg-white p-6 text-sm text-text-secondary">
      <LoaderCircle size={20} className="animate-spin text-primary" aria-hidden="true" />
      Đang tải dữ liệu...
    </div>
  )
}
