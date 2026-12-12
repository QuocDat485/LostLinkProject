import { getReports } from './reportService'
import { matchesSearch } from '../utils/search'

import type {
  Report,
  ReportType,
} from '../types/report'

export type SearchMode = 'text' | 'image' | 'combined'

export type SearchFilter = ReportType | 'ALL'

// Lưu ảnh tạm khi chuyển từ HomePage sang SearchPage
let pendingImage: File | null = null

export function setSearchImage(file: File) {
  pendingImage = file
}

export function getSearchImage() {
  return pendingImage
}

export function clearSearchImage() {
  pendingImage = null
}

// Tìm kiếm văn bản bằng mock data
export function searchReports(
  query: string,
  type: SearchFilter = 'ALL'
): Report[] {
  if (!query.trim()) return []

  return getReports().filter((report) => {
    const typeMatched =
      type === 'ALL' || report.type === type

    const textMatched = matchesSearch(query, [
      report.title,
      report.description,
      report.category,
      report.location,
    ])

    return typeMatched && textMatched
  })
}