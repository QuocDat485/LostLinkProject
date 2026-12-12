import { mockReports } from '../mocks/reports'

import type {
  Report,
  CreateReportInput,
  UpdateReportInput,
} from '../types/report'

let reports: Report[] = mockReports.map((report) => ({
  ...report,
  status: report.status || 'OPEN',
}))

// ================= GET REPORTS =================

export function getReports(): Report[] {
  return [...reports]
}

export function getReportById(
  id: string
): Report | undefined {
  return reports.find(
    (report) => report.id === id
  )
}

// ================= CREATE REPORT =================

export function createReport(
  input: CreateReportInput
): Report {
  if (import.meta.env.VITE_USE_MOCK !== 'true') {
    throw new Error('API đăng bài chưa được tích hợp.')
  }

  const newReport: Report = {
    ...input,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    postedLabel: 'Vừa xong',
    status: 'OPEN',
  }

  reports = [newReport, ...reports]

  return newReport
}

// ================= MY REPORTS =================

export function getMyReports(
  ownerId: string
): Report[] {
  if (!ownerId) return []

  return reports.filter(
    (report) => report.ownerId === ownerId
  )
}

// ================= COMPLETE REPORT =================

export function markReportCompleted(
  reportId: string,
  ownerId: string,
  completedAt: string
): Report {
  if (import.meta.env.VITE_USE_MOCK !== 'true') {
    throw new Error('API bàn giao chưa được tích hợp.')
  }

  const report = getReportById(reportId)

  if (!report) {
    throw new Error('Bài đăng không tồn tại.')
  }

  if (
    !ownerId ||
    report.ownerId !== ownerId ||
    report.type !== 'FOUND'
  ) {
    throw new Error(
      'Không thể hoàn tất bàn giao vật phẩm này.'
    )
  }

  if (report.status === 'COMPLETED') {
    return report
  }

  const updatedReport: Report = {
    ...report,
    status: 'COMPLETED',
    completedAt,
  }

  reports = reports.map((item) =>
    item.id === reportId
      ? updatedReport
      : item
  )

  return updatedReport
}

// ================= OWNERSHIP VALIDATION =================

function requireEditableReport(
  reportId: string,
  ownerId: string
): Report {
  if (import.meta.env.VITE_USE_MOCK !== 'true') {
    throw new Error('API quản lý bài đăng chưa được tích hợp.')
  }

  const report = getReportById(reportId)

  if (!report) {
    throw new Error('Bài đăng không tồn tại.')
  }

  if (!ownerId || report.ownerId !== ownerId) {
    throw new Error(
      'Bạn không có quyền quản lý bài đăng này.'
    )
  }

  if (report.status === 'COMPLETED') {
    throw new Error(
      'Không thể thay đổi bài đăng đã hoàn tất.'
    )
  }

  return report
}

// ================= UPDATE REPORT =================

export function updateReport(
  reportId: string,
  ownerId: string,
  input: UpdateReportInput
): Report {
  const report = requireEditableReport(
    reportId,
    ownerId
  )

  if (
    !input.title.trim() ||
    !input.description.trim() ||
    !input.category ||
    !input.location ||
    !input.occurredDate
  ) {
    throw new Error(
      'Vui lòng điền đầy đủ thông tin.'
    )
  }

  if (input.title.trim().length > 100) {
    throw new Error(
      'Tên vật phẩm không được vượt quá 100 ký tự.'
    )
  }

  if (input.description.trim().length > 1000) {
    throw new Error(
      'Mô tả không được vượt quá 1000 ký tự.'
    )
  }

  const updatedReport: Report = {
    ...report,
    title: input.title.trim(),
    category: input.category,
    location: input.location,
    description: input.description.trim(),
    occurredDate: input.occurredDate,
  }

  reports = reports.map((item) =>
    item.id === reportId
      ? updatedReport
      : item
  )

  return updatedReport
}

// ================= DELETE REPORT =================

export function deleteReport(
  reportId: string,
  ownerId: string
): void {
  requireEditableReport(
    reportId,
    ownerId
  )

  reports = reports.filter(
    (report) => report.id !== reportId
  )
}
