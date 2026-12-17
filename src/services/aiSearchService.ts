
import { aiClient } from './api/aiClient'

export type AISearchFilter = 'LOST' | 'FOUND'

export interface AISearchResult {
  report_id: string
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

// TEXT SEARCH

export async function searchAIText(
  query: string,
  reportType: AISearchFilter
): Promise<AISearchResult[]> {

  if (!query.trim()) return []

  const response = await aiClient.post(
    '/ui/search/text',
    {
      query: query.trim(),
      report_type: reportType
    }
  )

  return parseResults(response.data)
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

export async function searchAIImage(
  image: File,
  reportType: AISearchFilter,
  query?: string
): Promise<AISearchResult[]> {

  const text = query?.trim() || ''

  const imageBase64 = await imageToBase64(image)

  const response = await aiClient.post(
    '/ui/search/image',
    {
      mode: text ? 'combined' : 'image',
      image_base64: imageBase64,
      report_type: reportType,
      query: text
    }
  )

  return parseResults(response.data)
}
