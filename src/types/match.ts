import type { Report } from './report'

export interface ReportMatch {
  id: string

  // Bài đăng của người dùng
  sourceReport: Report

  // Bài đăng được đề xuất
  matchedReport: Report

  reasons: string[]

  sameLocation: boolean

  method: 'RULE_BASED'
}
