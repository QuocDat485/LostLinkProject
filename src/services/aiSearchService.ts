
import { aiClient } from './api/aiClient'
import type { AISource } from './aiReportService'
import { businessReportId } from './aiMatches'
import { memberService } from './memberService'
import type { MemberReport } from './memberService'
import { ApiError } from './api/apiError'

export type AISearchFilter = 'LOST' | 'FOUND'

export interface AISearchResult {
  report_id: string
  source_system?: string
  source_report_id?: string
  member?: MemberReport
  title?: string
  report_type?: string
  category?: string
  location?: string
  caption?: string
  description?: string
  distance?: number
  similarity?: number
  image_similarity?: number
  text_similarity?: number
  fusion_score?: number
}

function parseResults(data: any): AISearchResult[] {

  const rows = data?.matches ?? data?.results

  if (!Array.isArray(rows)) {
    throw new Error(
      'Cấu trúc kết quả AI không hợp lệ.'
    )
  }

  return rows.map((item: AISearchResult) => {

    if (typeof item?.report_id !== 'string') {
      throw new Error(
        'Kết quả AI thiếu report_id.'
      )
    }

    return item
  })
}

export function createAISearchService(client: typeof aiClient, detail = memberService.detail) {
  async function resolveResults(data: unknown, source: AISource, reportType: AISearchFilter, signal?: AbortSignal) {
    const rows = parseResults(data).filter(row => !row.source_system || row.source_system === source)
    if (source === 'LAB') return rows.filter(row => !row.report_id.startsWith('mem2-'))
    const resolved = await Promise.all(rows.map(async row => {
      let member: MemberReport
      try {
        member = await detail(businessReportId(row), signal)
      } catch (error) {
        if (error instanceof ApiError && (error.status === 403 || error.status === 404)) return null
        throw error
      }
      if (member.type !== reportType || member.status !== 'OPEN') return null
      return { ...row, member }
    }))
    signal?.throwIfAborted()
    return resolved.filter((row): row is AISearchResult & { member: MemberReport } => row !== null)
  }
// TEXT SEARCH

async function searchAIText(
  query: string,
  reportType: AISearchFilter,
  source: AISource = 'MEM2',
  signal?: AbortSignal,
): Promise<AISearchResult[]> {

  if (!query.trim()) return []

  const response = await client.post(
    '/ui/search/text',
    {
      query: query.trim(),
      report_type: reportType,
      source_system: source,
    }, { signal }
  )

  return resolveResults(response.data, source, reportType, signal)
}

// IMAGE TO BASE64

function imageToBase64(file: File): Promise<string> {

  return new Promise((resolve, reject) => {

    if (!['image/jpeg', 'image/png'].includes(file.type)) {

      reject(new Error('Chỉ hỗ trợ ảnh JPG và PNG.'))

      return
    }

    if (file.size > 3 * 1024 * 1024 || file.size === 0) {

      reject(new Error('Dung lượng ảnh không hợp lệ.'))

      return
    }

    const reader = new FileReader()

    reader.onload = () => {

      if (typeof reader.result !== 'string') {

        reject(new Error('Không thể đọc ảnh.'))

        return
      }

      resolve(reader.result.split(',')[1])
    }

    reader.onerror = () => {

      reject(new Error('Không thể đọc ảnh.'))
    }

    reader.readAsDataURL(file)
  })
}

// IMAGE & COMBINED SEARCH

async function searchAIImage(
  image: File,
  reportType: AISearchFilter,
  query?: string,
  source: AISource = 'MEM2',
  signal?: AbortSignal,
): Promise<AISearchResult[]> {

  const text = query?.trim() || ''

  const imageBase64 = await imageToBase64(image)

  const response = await client.post(
    '/ui/search/image',
    {
      mode: text ? 'combined' : 'image',
      image_base64: imageBase64,
      report_type: reportType,
      query: text,
      source_system: source,
    }, { signal }
  )

  return resolveResults(response.data, source, reportType, signal)
}

return { searchAIText, searchAIImage }
}
export const { searchAIText, searchAIImage } = createAISearchService(aiClient)
