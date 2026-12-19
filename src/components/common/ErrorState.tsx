import { CircleAlert } from 'lucide-react'
import { userErrorMessage } from '../../services/api/apiError'

export default function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <div role="alert" className="rounded-xl border border-red-100 bg-white p-5 text-center">
      <CircleAlert size={24} className="mx-auto text-red-600" aria-hidden="true" />
      <p className="mt-3 text-sm text-text-secondary">{userErrorMessage(error)}</p>
      {onRetry && <button type="button" onClick={onRetry} className="mt-4 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark">Thử lại</button>}
    </div>
  )
}
