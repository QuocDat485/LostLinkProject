import { Link } from 'react-router-dom'
import MemberImage from './MemberImage'
import { categoryLabels } from '../../hooks/useMember'
import { itemCategoryLabel } from '../../utils/displayLabels'

import {
  MapPin,
  Sparkles,
  Package,
  Tag
} from 'lucide-react'

import type {
  AISearchResult
} from '../../services/aiSearchService'

interface Props {
  result: AISearchResult
}

export default function AISearchResultCard({
  result
}: Props) {

  const similarity =
    typeof result.similarity === 'number'
      ? result.similarity
      : typeof result.distance === 'number'
        ? 1 - result.distance
        : null

  const member = result.member
  const reportType = member?.type || result.report_type
  const category = member?.category ? categoryLabels[member.category] : itemCategoryLabel(result.category)
  const location = member?.location || result.location
  const isFound = reportType === 'FOUND'

  return (
    <article className="overflow-hidden rounded-xl border border-border bg-white">

      <div className="flex h-36 items-center justify-center overflow-hidden bg-primary-light">
        {member?.imageIds?.[0] ? <MemberImage reportId={member.reportId} imageId={member.imageIds[0]} title={member.title} /> : <Package
          size={48}
          className="text-primary"
        />}
      </div>

      <div className="space-y-3 p-4">

        <div className="flex flex-wrap items-center gap-2">

          {reportType && (
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
              isFound
                ? 'bg-green-100 text-green-700'
                : 'bg-orange-100 text-orange-700'
            }`}>
              {isFound
                ? 'Đã nhặt được'
                : reportType === 'LOST'
                  ? 'Bị thất lạc'
                  : 'Vật phẩm'}
            </span>
          )}

          <span className="inline-flex items-center gap-1 rounded-full bg-primary-light px-2 py-1 text-xs text-primary">
            <Sparkles size={12} />
            Kết quả đề xuất
          </span>

        </div>

        <h3 className="font-bold">
          {member?.title || result.title || 'Vật phẩm chưa có tên'}
        </h3>

        {location && (
          <div className="flex items-center gap-2 text-sm text-text-secondary">
            <MapPin size={15} />
            {location}
          </div>
        )}

        {category && (
          <div className="flex items-center gap-2 text-sm text-text-secondary">
            <Tag size={15} />
            {category}
          </div>
        )}

        {(member?.description || result.caption || result.description) && (
          <p className="text-sm leading-relaxed text-text-secondary">
            {member?.description || result.caption || result.description}
          </p>
        )}

        {similarity !== null &&
          Number.isFinite(similarity) && (

          <div className="rounded-lg bg-primary-light p-3">

            <div className="flex items-center justify-between text-xs">

              <span className="font-medium text-primary">
                Mức độ tương đồng
              </span>

              <span className="font-bold text-primary">
                {similarity.toFixed(3)}
              </span>

            </div>

            <div className="mt-2 h-2 overflow-hidden rounded-full bg-white">

              <div
                className="h-full rounded-full bg-primary"
                style={{
                  width: `${
                    Math.max(
                      0,
                      Math.min(1, similarity)
                    ) * 100
                  }%`
                }}
              />

            </div>

          </div>
        )}

        <div className="break-all text-xs text-text-secondary">
          Mã bài đăng: {member?.reportId || result.report_id}
          {member && <Link to={'/reports/' + encodeURIComponent(member.reportId)} className="mt-2 block font-semibold text-primary hover:underline">Xem chi tiết</Link> }

{typeof result.fusion_score === 'number' && (

  <div className="space-y-2 rounded-lg bg-primary-light p-3">

    <p className="text-sm font-semibold text-primary">
      Kết quả tìm kiếm kết hợp
    </p>

    {typeof result.image_similarity === 'number' && (

      <div className="flex justify-between text-xs">

        <span>Hình ảnh</span>

        <span className="font-semibold">
          {result.image_similarity.toFixed(3)}
        </span>

      </div>

    )}

    {typeof result.text_similarity === 'number' && (

      <div className="flex justify-between text-xs">

        <span>Mô tả</span>

        <span className="font-semibold">
          {result.text_similarity.toFixed(3)}
        </span>

      </div>

    )}

    <div className="flex justify-between border-t border-primary/10 pt-2 text-xs">

      <span>Điểm xếp hạng kết quả</span>

      <span className="font-semibold">
        {result.fusion_score.toFixed(6)}
      </span>

    </div>

  </div>
)}

        </div>

      </div>

    </article>
  )
}
