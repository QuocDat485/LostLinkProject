import {
  getReports,
  getMyReports,
} from './reportService'

import type { ReportMatch } from '../types/match'

export function getMyMatches(
  userId: string
): ReportMatch[] {
  if (!userId) return []

  const myReports = getMyReports(userId).filter(
    (report) => report.status !== 'COMPLETED'
  )

  const allReports = getReports().filter(
    (report) => report.status !== 'COMPLETED'
  )

  const matches: ReportMatch[] = []

  for (const source of myReports) {
    for (const target of allReports) {

      // Không so khớp với chính bài đăng
      if (source.id === target.id) continue

      // Không so khớp với bài của cùng người dùng
      if (target.ownerId === userId) continue

      // Chỉ so khớp LOST với FOUND
      if (source.type === target.type) continue

      // Phải cùng danh mục
      if (source.category !== target.category) {
        continue
      }

      const sameLocation =
        source.location === target.location

      const reasons = [
        'Cùng danh mục vật phẩm',
      ]

      if (sameLocation) {
        reasons.push('Cùng khu vực')
      }

      matches.push({
        id: `${source.id}:${target.id}`,
        sourceReport: source,
        matchedReport: target,
        sameLocation,
        reasons,
        method: 'RULE_BASED',
      })
    }
  }

  // Ưu tiên vật phẩm cùng khu vực
  return matches.sort((a, b) =>
    Number(b.sameLocation) -
    Number(a.sameLocation)
  )
}
