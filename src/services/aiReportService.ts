import type { AxiosInstance } from 'axios'
import { aiClient } from './api/aiClient'

export type AISource = 'MEM2' | 'LAB'
export const aiMatchKey = ['lostlink', 'ai', 'matches'] as const

export interface AIReportInput {
  request_id: string
  report_type: 'LOST' | 'FOUND'
  title: string
  description: string
  location: string
  occurred_at: string
  image_base64: string
}
export function createAIReportService(client: AxiosInstance) {
  return {
    create: (input: AIReportInput, signal?: AbortSignal) => client.post('/ui/reports', input, { signal }),
    detail: (id: string, signal?: AbortSignal) => client.get('/ui/reports/' + encodeURIComponent(id), { signal }),
    list: (signal?: AbortSignal) => client.get('/ui/reports', { signal, params: { source_system: 'LAB' } }),
    matches: (source: AISource, signal?: AbortSignal) => client.get('/ui/matches', { signal, params: { source_system: source } }),
  }
}
export const aiReports = createAIReportService(aiClient)
