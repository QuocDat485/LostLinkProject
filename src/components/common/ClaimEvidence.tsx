import { useEffect, useRef } from 'react'
import { ImageIcon } from 'lucide-react'

interface ClaimEvidenceProps {
  file?: File
}

export default function ClaimEvidence({
  file,
}: ClaimEvidenceProps) {
  const imageRef = useRef<HTMLImageElement>(null)

  useEffect(() => {
    const image = imageRef.current

    if (!file || !image) return

    const url = URL.createObjectURL(file)

    image.src = url

    return () => {
      URL.revokeObjectURL(url)
    }
  }, [file])

  if (!file) {
    return (
      <div className="rounded-lg border border-dashed border-border bg-background p-4 text-center">
        <ImageIcon
          size={24}
          className="mx-auto text-text-muted"
        />

        <p className="mt-2 text-xs text-text-secondary">
          Không có bằng chứng hình ảnh.
        </p>
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-background">

      <img
        ref={imageRef}
        alt="Bằng chứng xác minh quyền sở hữu"
        className="max-h-64 w-full object-contain"
      />

      <div className="border-t border-border p-3">

        <p className="truncate text-xs font-semibold">
          {file.name}
        </p>

        <p className="mt-1 text-xs text-text-secondary">
          {(file.size / 1024).toFixed(1)} KB
        </p>

      </div>

    </div>
  )
}