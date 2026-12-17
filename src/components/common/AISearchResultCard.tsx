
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

  const isFound = result.report_type === 'FOUND'

  return (
    <article className="overflow-hidden rounded-xl border border-border bg-white">

      <div className="flex h-36 items-center justify-center bg-primary-light">
        <Package
          size={48}
          className="text-primary"
        />
      </div>

      <div className="space-y-3 p-4">

        <div className="flex flex-wrap items-center gap-2">

          {result.report_type && (
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
              isFound
                ? 'bg-green-100 text-green-700'
                : 'bg-orange-100 text-orange-700'
            }`}>
              {isFound
                ? 'Đã nhặt được'
                : result.report_type === 'LOST'
                  ? 'Bị thất lạc'
                  : result.report_type}
            </span>
          )}

          <span className="inline-flex items-center gap-1 rounded-full bg-primary-light px-2 py-1 text-xs text-primary">
            <Sparkles size={12} />
            AI Search
          </span>

        </div>

        <h3 className="font-bold">
          {result.title || result.report_id}
        </h3>

        {result.location && (
          <div className="flex items-center gap-2 text-sm text-text-secondary">
            <MapPin size={15} />
            {result.location}
          </div>
        )}

        {result.category && (
          <div className="flex items-center gap-2 text-sm text-text-secondary">
            <Tag size={15} />
            {result.category}
          </div>
        )}

        {(result.caption || result.description) && (
          <p className="text-sm leading-relaxed text-text-secondary">
            {result.caption || result.description}
          </p>
        )}

        {similarity !== null &&
          Number.isFinite(similarity) && (

          <div className="rounded-lg bg-primary-light p-3">

            <div className="flex items-center justify-between text-xs">

              <span className="font-medium text-primary">
                Cosine similarity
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

        <p className="break-all text-xs text-text-secondary">
          ID: {result.report_id}

{typeof result.fusion_score === 'number' && (

  <div className="space-y-2 rounded-lg bg-primary-light p-3">

    <p className="text-sm font-semibold text-primary">
      Kết quả tìm kiếm kết hợp
    </p>

    {typeof result.image_similarity === 'number' && (

      <div className="flex justify-between text-xs">

        <span>Image similarity</span>

        <span className="font-semibold">
          {result.image_similarity.toFixed(3)}
        </span>

      </div>

    )}

    {typeof result.text_similarity === 'number' && (

      <div className="flex justify-between text-xs">

        <span>Text similarity</span>

        <span className="font-semibold">
          {result.text_similarity.toFixed(3)}
        </span>

      </div>

    )}

    <div className="flex justify-between border-t border-primary/10 pt-2 text-xs">

      <span>Fusion score (RRF)</span>

      <span className="font-semibold">
        {result.fusion_score.toFixed(6)}
      </span>

    </div>

  </div>
)}

        </p>

      </div>

    </article>
  )
}
