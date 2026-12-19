import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { memberService, memberCategories } from '../../services/memberService'
import type { MemberInput, MemberReport } from '../../services/memberService'
import { memberKey, categoryLabels } from '../../hooks/useMember'
import { validateMemberImage, uploadMemberImage } from '../../services/memberUpload'
import type { UploadProgress } from '../../services/memberUpload'
import { toApiError, userErrorMessage } from '../../services/api/apiError'
import { CAMPUS_LOCATIONS } from '../../constants/report'
import MemberImage from '../../components/common/MemberImage'
import { ArrowLeft, Search, PackageCheck, ImagePlus, ShieldCheck, Sparkles, Send, LoaderCircle, X } from 'lucide-react'

const fieldClass = 'mt-1.5 w-full rounded-lg border border-border bg-white px-3 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/10'
export function MemberReportForm({ report, onCancel, onSaved }: { report?: MemberReport; onCancel?: () => void; onSaved?: () => void }) {
  const [params] = useSearchParams()
  const navigate = useNavigate(), cache = useQueryClient()
  const [input, setInput] = useState<Omit<MemberInput, 'category'> & { category: MemberInput['category'] | '' }>({ type: report?.type || (params.get('type') === 'FOUND' ? 'FOUND' : 'LOST'), title: report?.title || '', description: report?.description || '', category: report?.category || '', location: report?.location || '', occurredAt: report?.occurredAt ? localDate(report.occurredAt) : '' })
  const [customLocation, setCustomLocation] = useState(false)
  const [files, setFiles] = useState<File[]>([])
  const [createdId, setCreatedId] = useState('')
  const [confirmedCount, setConfirmedCount] = useState(0)
  const progress = useRef<UploadProgress[]>([]), locked = useRef(false)
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [conflict, setConflict] = useState(false)
  const [uncertain, setUncertain] = useState(false)
  const set = <K extends keyof typeof input>(key: K, value: (typeof input)[K]) => setInput(old => ({ ...old, [key]: value }))
  async function submit(event: FormEvent) {
    event.preventDefault()
    if (locked.current || conflict || uncertain) return
    locked.current = true; setBusy(true); setError('')
    let creating = false
    try {
      if (!createdId) {
        const occurredAt = new Date(report?.occurredAt && input.occurredAt === localDate(report.occurredAt) ? report.occurredAt : input.occurredAt)
        if (!Number.isFinite(occurredAt.getTime()) || occurredAt.getTime() > Date.now()) throw new Error('Thời gian phải hợp lệ và không ở tương lai.')
        if (files.length > 5) throw new Error('Tối đa 5 ảnh mỗi bài.')
        for (const file of files) await validateMemberImage(file)
        if (!input.category) throw new Error('Vui lòng chọn danh mục.')
        const payload = { ...input, category: input.category, title: input.title.trim(), description: input.description.trim(), location: input.location.trim(), occurredAt: occurredAt.toISOString() }
        if (payload.title.length < 5 || payload.title.length > 150 || payload.description.length < 10 || payload.description.length > 2000 || payload.location.length < 2 || payload.location.length > 200) throw new Error('Kiểm tra độ dài tên (5–150), mô tả (10–2000) và địa điểm (2–200).')
        if (report) {
          if (!report.version) throw new Error('Chưa thể cập nhật bài đăng này. Vui lòng mở lại bài đăng rồi thử lại.')
          await memberService.update(report.reportId, report.version, payload)
          await cache.invalidateQueries({ queryKey: memberKey })
          onSaved?.()
          navigate('/reports/' + report.reportId); return
        }
        creating = true
        const created = await memberService.create(payload)
        creating = false
        setCreatedId(created.reportId)
        void cache.invalidateQueries({ queryKey: [...memberKey, 'mine'] })
        // Set before starting uploads, including when any later operation fails.
        progress.current = files.map(() => ({ uploaded: false, confirmed: false }))
        for (let i = 0; i < files.length; i++) { await uploadMemberImage(created.reportId, files[i], progress.current[i]); setConfirmedCount(i + 1) }
        await cache.invalidateQueries({ queryKey: memberKey })
        navigate('/reports/' + created.reportId)
      } else {
        for (let i = 0; i < files.length; i++) { await uploadMemberImage(createdId, files[i], progress.current[i]); setConfirmedCount(i + 1) }
        await cache.invalidateQueries({ queryKey: memberKey })
        navigate('/reports/' + createdId)
      }
    } catch (err) {
      const failure = toApiError(err)
      if (report && failure.status === 409) {
        setConflict(true)
        await cache.invalidateQueries({ queryKey: [...memberKey, 'report', report.reportId] })
        setError('Bài đăng đã thay đổi hoặc không còn được phép chỉnh sửa. Vui lòng xem thông tin mới nhất trước khi sửa.')
      } else {
        if (creating && (!failure.status || failure.status >= 500)) setUncertain(true)
        setError(userErrorMessage(failure))
      }
    } finally { setBusy(false); locked.current = false }
  }
  return (
    <form onSubmit={submit} className="mt-5 space-y-5">
      <fieldset disabled={busy || !!createdId || conflict || uncertain} className="space-y-5">
        {!report && (
          <section className="rounded-xl border border-border bg-white p-4">
            <h2 className="mb-3 text-sm font-semibold">Bạn muốn đăng loại bài nào?</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {([
                ['LOST', 'Báo mất đồ', 'Tôi đang tìm vật phẩm.', Search],
                ['FOUND', 'Báo nhặt được đồ', 'Tôi đang tìm chủ sở hữu.', PackageCheck],
              ] as const).map(([type, label, description, Icon]) => (
                <button key={type} type="button" aria-pressed={input.type === type} onClick={() => set('type', type)} className={`flex items-center gap-3 rounded-xl border p-4 text-left transition ${input.type === type ? 'border-primary bg-primary-light' : 'border-border hover:bg-background'}`}>
                  <div className={`rounded-lg p-3 ${type === 'LOST' ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-700'}`}><Icon size={22} /></div>
                  <div className="flex-1"><p className="text-sm font-semibold">{label}</p><p className="mt-1 text-xs text-text-secondary">{description}</p></div>
                  <span className={`h-4 w-4 rounded-full border ${input.type === type ? 'border-4 border-primary bg-white' : 'border-border'}`} />
                </button>
              ))}
            </div>
          </section>
        )}

        <div className="grid items-start gap-5 lg:grid-cols-[1.4fr_1fr]">
          <section className="space-y-4 rounded-xl border border-border bg-white p-5">
            <h2 className="border-b border-border pb-3 text-base font-semibold">{report ? 'Chỉnh sửa thông tin vật phẩm' : 'Thông tin vật phẩm'}</h2>
            <label className="block text-sm font-medium">
              Tên vật phẩm<span className="ml-1 text-lost">*</span>
              <input required minLength={5} maxLength={150} value={input.title} onChange={e => set('title', e.target.value)} placeholder="VD: Ví da màu đen" className={fieldClass} />
            </label>
            <label className="block text-sm font-medium">
              Danh mục<span className="ml-1 text-lost">*</span>
              <select required value={input.category} onChange={e => set('category', e.target.value as MemberInput['category'] | '')} className={fieldClass}>
                <option value="">Chọn danh mục</option>
                {memberCategories.map(category => <option key={category} value={category}>{categoryLabels[category]}</option>)}
              </select>
            </label>
            <label className="block text-sm font-medium">
              Khu vực<span className="ml-1 text-lost">*</span>
              <select required value={customLocation ? '__custom' : input.location} onChange={e => {
                setCustomLocation(e.target.value === '__custom')
                set('location', e.target.value === '__custom' ? '' : e.target.value)
              }} className={fieldClass}>
                <option value="">Chọn khu vực</option>
                {Array.from(new Set([...CAMPUS_LOCATIONS, ...(report?.location ? [report.location] : [])])).map(location => <option key={location} value={location}>{location}</option>)}
                <option value="__custom">Nhập khu vực khác</option>
              </select>
              {customLocation && <input required minLength={2} maxLength={200} value={input.location} onChange={e => set('location', e.target.value)} placeholder="Nhập khu vực" className={fieldClass} />}
            </label>
            <label className="block text-sm font-medium">
              {input.type === 'LOST' ? 'Ngày mất' : 'Ngày nhặt được'}<span className="ml-1 text-lost">*</span>
              <input required type="date" max={localDate(new Date().toISOString()).slice(0, 10)} value={input.occurredAt.slice(0, 10)} onChange={e => set('occurredAt', e.target.value ? `${e.target.value}T00:00` : '')} className={fieldClass} />
            </label>
            <label className="block text-sm font-medium">
              Mô tả vật phẩm<span className="ml-1 text-lost">*</span>
              <textarea required rows={4} minLength={10} maxLength={2000} value={input.description} onChange={e => set('description', e.target.value)} placeholder="Mô tả màu sắc, kích thước, thương hiệu và thông tin nhận dạng chung..." className={`${fieldClass} resize-y`} />
              <span className="mt-1 block text-right text-xs font-normal text-text-muted">{input.description.length}/2000</span>
            </label>
          </section>

          <div className="space-y-4">
            <section className="rounded-xl border border-border bg-white p-4">
              <h2 className="text-base font-semibold">Hình ảnh vật phẩm</h2>
              <p className="mt-1 text-xs text-text-secondary">Thêm ảnh để hỗ trợ nhận diện vật phẩm.</p>
              {!report ? <>
                <input id="member-report-images" type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={e => { setFiles(Array.from(e.target.files || [])); progress.current = []; e.target.value = '' }} className="peer sr-only" />
                {files.length > 0 && <div className="mt-4 space-y-3">{files.map((file, index) => <ImagePreview key={`${file.name}:${file.lastModified}:${file.size}:${index}`} file={file} remove={() => setFiles(previous => previous.filter((_, position) => position !== index))} />)}</div>}
                <label htmlFor="member-report-images" className={files.length ? "mt-3 block cursor-pointer rounded-lg border border-border px-3 py-2 text-center text-sm font-medium text-primary hover:bg-primary-light" : "mt-4 flex min-h-40 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-primary/30 bg-background p-4 text-center transition hover:border-primary hover:bg-primary-light peer-focus-visible:ring-2 peer-focus-visible:ring-primary"}>
                  {files.length ? 'Thay đổi hình ảnh' : <>
                  <ImagePlus size={30} className="text-primary" />
                  <p className="mt-3 text-sm font-semibold text-primary">Chọn ảnh vật phẩm</p>
                  <p className="mt-1 text-xs text-text-secondary">JPG, PNG, WebP</p>
                  <p className="mt-1 text-xs text-text-muted">Tối đa 5 ảnh · 5 MB mỗi ảnh · 12 MP</p>
                  </>}
                </label>
                <p className="mt-3 text-xs text-text-muted">Hình ảnh không bắt buộc.</p>
              </> : <div className="mt-4 space-y-3">{report.imageIds?.map(imageId => <div key={imageId} className="h-40 overflow-hidden rounded-lg bg-background"><MemberImage reportId={report.reportId} imageId={imageId} title={report.title} /></div>)}{!report.imageIds?.length && <div className="flex h-40 items-center justify-center rounded-xl bg-primary-light text-primary"><ImagePlus size={30} /></div>}</div>}
            </section>
            <section className="rounded-xl border border-border bg-white p-4">
              <div className="flex items-start gap-3"><ShieldCheck size={22} className="shrink-0 text-primary" /><div><h3 className="text-sm font-semibold">Bảo vệ thông tin cá nhân</h3><p className="mt-2 text-xs leading-relaxed text-text-secondary">Không đăng ảnh giấy tờ có thông tin nhạy cảm chưa được che. Không công khai các đặc điểm bí mật dùng để xác minh quyền sở hữu.</p></div></div>
            </section>
            <section className="rounded-xl border border-primary/10 bg-primary-light p-4">
              <div className="flex items-start gap-3"><Sparkles size={22} className="shrink-0 text-primary" /><div><h3 className="text-sm font-semibold text-primary-dark">Tìm vật phẩm tương tự</h3><p className="mt-2 text-xs leading-relaxed text-text-secondary">Hình ảnh và mô tả hỗ trợ tìm kiếm vật phẩm tương đồng. Xem kết quả tại trang Đề xuất.</p></div></div>
            </section>
          </div>
        </div>
      </fieldset>

      {createdId && <p className="rounded-lg border border-primary/20 bg-primary-light p-3 text-sm">Bài đăng đã được tạo. Đã lưu {confirmedCount}/{files.length} ảnh. Vui lòng thử lại để thêm các ảnh còn thiếu. <Link className="text-primary underline" to={'/reports/' + createdId}>Xem bài</Link></p>}
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {uncertain && <p role="alert" className="text-sm">Chưa thể xác nhận bài đăng đã được tạo. Kiểm tra <Link to="/my-reports" className="text-primary underline">Bài đăng của tôi</Link> trước khi tạo lại để tránh trùng bài.</p>}
      {conflict && <Link to={'/reports/' + report!.reportId} className="text-primary underline">Xem thông tin bài đăng mới nhất</Link>}
      <div className="flex items-center justify-end gap-3 rounded-xl border border-border bg-white p-4">
        {onCancel ? <button type="button" onClick={onCancel} className="rounded-lg border border-border px-5 py-2.5 text-sm font-medium text-text-secondary hover:bg-background">Hủy</button> : <Link to={report ? '/reports/' + report.reportId : '/'} className="rounded-lg border border-border px-5 py-2.5 text-sm font-medium text-text-secondary hover:bg-background">Hủy</Link>}
        <button disabled={busy || conflict || uncertain} className="flex items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-50">
          {busy ? <LoaderCircle size={17} className="animate-spin" /> : <Send size={16} />}
          {busy ? 'Đang xử lý…' : createdId ? 'Thử lại tải ảnh' : report ? 'Lưu thay đổi' : 'Đăng bài'}
        </button>
      </div>
    </form>
  )
}

function ImagePreview({ file, remove }: { file: File; remove: () => void }) {
  const [url] = useState(() => URL.createObjectURL(file))
  useEffect(() => () => URL.revokeObjectURL(url), [url])
  return <div><div className="relative overflow-hidden rounded-xl border border-border bg-background"><img src={url} alt="Ảnh xem trước vật phẩm" className="h-52 w-full object-contain" /><button type="button" onClick={remove} aria-label={`Xóa ảnh ${file.name}`} className="absolute right-2 top-2 rounded-lg bg-white p-2 text-red-600 shadow-sm hover:bg-red-50"><X size={17} /></button></div><p className="mt-2 truncate text-xs text-text-secondary">{file.name}</p></div>
}

function localDate(value: string) { const date = new Date(value); return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0,16) }
export default function CreateReportPage() {
  return (
    <main className="bg-background">
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        <Link to="/" className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"><ArrowLeft size={16} />Quay về trang chủ</Link>
        <h1 className="mt-4 text-2xl font-bold tracking-tight">Đăng bài vật phẩm</h1>
        <p className="mt-1.5 text-sm text-text-secondary">Cung cấp thông tin để LostLink hỗ trợ tìm kiếm vật phẩm.</p>
        <MemberReportForm />
      </div>
    </main>
  )
}
