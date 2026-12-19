import type { AISource } from './aiReportService'
import type { MemberReport } from './memberService'
import { ApiError } from './api/apiError'

export interface MatchReport {
  report_id: string
  source_report_id?: string
  source_system?: string
  title: string
  report_type: string
  category: string
  location: string
  caption: string
  member?: MemberReport
}

export interface AIMatch {
  match_id: string
  source_system?: string
  status: string
  lost_report: MatchReport
  found_report: MatchReport
  image_similarity: number | null
  text_similarity: number | null
  matching_score: number | null
  location_score: number | null
  time_score: number | null
  final_score: number
}

export function businessReportId(report: { source_report_id?: string }) {
  const id = report.source_report_id
  if (typeof id !== 'string' || !id.trim() || id.startsWith('mem2-')) {
    throw new Error('Kết quả AI thiếu mã bài đăng nghiệp vụ hợp lệ.')
  }
  return id
}

export async function loadMatches(
  request: (source: AISource, signal?: AbortSignal) => Promise<{ data: unknown }>,
  detail: (id: string, signal?: AbortSignal) => Promise<MemberReport>,
  source: AISource,
  userId: string,
  signal?: AbortSignal,
): Promise<AIMatch[]> {
  const { data } = await request(source, signal)
  const rows = (data as { matches?: unknown })?.matches
  if (!Array.isArray(rows)) throw new Error('Dữ liệu Matching không hợp lệ.')

  const details = new Map<string, Promise<MemberReport>>()
  function getDetail(id: string) {
    if (!details.has(id)) details.set(id, detail(id, signal))
    return details.get(id)!
  }

  const matches = await Promise.all(rows.map(async (match: AIMatch) => {
    if (!match || typeof match.match_id !== 'string' || typeof match.status !== 'string' ||
        !Number.isFinite(match.final_score) || typeof match.lost_report?.report_id !== 'string' ||
        typeof match.found_report?.report_id !== 'string') {
      throw new Error('Cấu trúc kết quả Matching không hợp lệ.')
    }
    if ([match, match.lost_report, match.found_report].some(row => row.source_system && row.source_system !== source)) return null
    if (source === 'LAB') {
      if ([match.lost_report, match.found_report].some(report => report.report_id.startsWith('mem2-'))) return null
      return match
    }
    const lostId = businessReportId(match.lost_report)
    const foundId = businessReportId(match.found_report)
    let lost: MemberReport, found: MemberReport
    try {
      [lost, found] = await Promise.all([getDetail(lostId), getDetail(foundId)])
    } catch (error) {
      if (error instanceof ApiError && (error.status === 403 || error.status === 404)) return null
      throw error
    }
    if (lost.type !== 'LOST' || found.type !== 'FOUND' || (!lost.ownerId && !found.ownerId)) {
      throw new Error('Không thể xác minh chủ sở hữu của cặp vật phẩm.')
    }
    if (lost.ownerId !== userId && found.ownerId !== userId) return null
    return { ...match, lost_report: { ...match.lost_report, member: lost }, found_report: { ...match.found_report, member: found } }
  }))
  signal?.throwIfAborted()
  return [...new Map(matches.filter((match): match is AIMatch => match !== null).map(match => [match.match_id, match])).values()]
}
