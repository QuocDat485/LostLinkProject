export type ReportType = 'LOST' | 'FOUND'

export type ReportStatus =
  | 'OPEN'
  | 'COMPLETED'

export type ReportCategory =
  | 'Điện tử'
  | 'Ví & phụ kiện'
  | 'Giấy tờ'
  | 'Balo & túi'
  | 'Khác'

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
