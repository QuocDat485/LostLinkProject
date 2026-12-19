import { validateImage, uploadToS3 } from './api/s3Upload'
import { memberService } from './memberService'
import type { UploadTicket } from './memberService'

export async function validateMemberImage(file: File) {
  validateImage(file)
  const bytes = new Uint8Array(await file.arrayBuffer())
  const text = new TextDecoder('latin1').decode(bytes)
  if ((file.type === 'image/png' && text.includes('acTL')) || (file.type === 'image/webp' && text.includes('ANIM'))) throw new Error('Chỉ hỗ trợ ảnh tĩnh.')
  const bitmap = await createImageBitmap(file)
  try { if (bitmap.width * bitmap.height > 12_000_000) throw new Error('Ảnh vượt quá 12 megapixel.') }
  finally { bitmap.close() }
}
export interface UploadProgress { ticket?: UploadTicket; uploaded: boolean; confirmed: boolean }
// Keep this progress with the created report so a failed confirmation never creates another report.
export function createMemberUploader(service: Pick<typeof memberService, 'uploadTicket' | 'confirm'>, put = uploadToS3) {
return async function uploadMemberImage(reportId: string, file: File, progress: UploadProgress) {
  if (progress.confirmed) return
  if (!progress.uploaded) {
    progress.ticket = await service.uploadTicket(reportId, file)
    await put(file, { uploadUrl: progress.ticket.uploadUrl, objectKey: progress.ticket.objectKey, headers: progress.ticket.requiredHeaders })
    progress.uploaded = true
  }
  await service.confirm(reportId, progress.ticket!.imageId)
  progress.confirmed = true
}

}
export const uploadMemberImage = createMemberUploader(memberService)
