export type ReportType = 'LOST' | 'FOUND'

export type ReportStatus =
  | 'OPEN'
  | 'COMPLETED'
  | 'RESERVED'
  | 'RESOLVED'
  | 'CLOSED'

export type ReportCategory =
  | 'Điện tử'
  | 'Ví & phụ kiện'
  | 'Giấy tờ'
  | 'Balo & túi'
  | 'Khác'
  | 'Chìa khóa'

export interface Report {
  id: string
  type: ReportType
  title: string
  category: ReportCategory
  location: string
  postedLabel: string
  description: string

  occurredDate?: string
  createdAt?: string
  source?: 'member2'
  imageIds?: string[]
  imageUrl?: string
  ownerId?: string

  status?: ReportStatus
  completedAt?: string
}

export interface CreateReportInput {
  type: ReportType
  title: string
  category: ReportCategory
  location: string
  description: string
  occurredDate: string
  source?: 'member2'
  imageIds?: string[]
  imageUrl?: string
  ownerId: string
}

export interface UpdateReportInput {
  title: string
  category: ReportCategory
  location: string
  description: string
  occurredDate: string
}
