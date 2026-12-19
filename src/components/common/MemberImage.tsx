import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { memberService } from '../../services/memberService'
import { memberKey } from '../../hooks/useMember'

export default function MemberImage({ reportId, imageId, title, className = 'h-full w-full object-contain' }: { reportId: string; imageId: string; title: string; className?: string }) {
  const [failed, setFailed] = useState(false)
  const image = useQuery({ queryKey: [...memberKey, 'image', reportId, imageId], queryFn: ({ signal }) => memberService.imageUrl(reportId, imageId, signal), staleTime: 240_000, refetchInterval: 240_000, refetchOnWindowFocus: true })
  if (image.isError || failed) return <button className="text-sm text-primary underline" onClick={() => { setFailed(false); void image.refetch() }}>Không tải được ảnh. Thử lại</button>
  if (!image.data) return <p className="text-sm">Đang tải ảnh…</p>
  return <img src={image.data} alt={title} className={className} onError={() => setFailed(true)} />
}
