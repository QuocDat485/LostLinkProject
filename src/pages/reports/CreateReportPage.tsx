
import { useEffect, useRef, useState } from 'react'

import type {
  FormEvent,
  ChangeEvent,
} from 'react'

import {
  Sparkles,
  ImagePlus,
  LoaderCircle,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  Package,
  Clock,
} from 'lucide-react'

import { Link } from 'react-router-dom'

import { aiClient } from '../../services/api/aiClient'

import MockCreateReportPage from './MockCreateReportPage'


type ReportType = 'LOST' | 'FOUND'

interface AIReport {
  report_id: string
  report_type: ReportType
  title: string
  location: string
  processing_status: string
  item_name?: string
  category?: string
  caption?: string
  color?: string
  visible_features?: string[]
  uncertain?: boolean
  processing_ms?: number
  attempt_count?: number
  embedding_dimension?: number
  error_type?: string
}


const MAX_IMAGE_SIZE = 3 * 1024 * 1024

const inputClass =
  'mt-2 w-full rounded-lg border border-border bg-white px-3 py-3 text-sm outline-none focus:border-primary'


function encodeImage(file: File): Promise<string> {

  return new Promise((resolve, reject) => {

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


function parseReport(data: unknown): AIReport {

  if (!data || typeof data !== 'object') {
    throw new Error('Phản hồi API không hợp lệ.')
  }

  const report = (data as { report?: AIReport }).report

  if (!report?.report_id ||
      typeof report.processing_status !== 'string') {

    throw new Error('Không tìm thấy dữ liệu Report.')
  }

  return report
}


function LiveCreateReportPage() {

  const [type, setType] =
    useState<ReportType>('LOST')

  const [title, setTitle] = useState('')

  const [description, setDescription] =
    useState('')

  const [location, setLocation] = useState('')

  const [occurredAt, setOccurredAt] =
    useState('')

  const [image, setImage] =
    useState<File | null>(null)

  const [preview, setPreview] = useState('')

  const [report, setReport] =
    useState<AIReport | null>(null)

  const [loading, setLoading] = useState(false)

  const [error, setError] = useState('')

  const [pollNotice, setPollNotice] =
    useState('')

  const [pollVersion, setPollVersion] =
    useState(0)

  const requestId = useRef('')

  const submitting = useRef(false)

  const submitController =
    useRef<AbortController | null>(null)


  useEffect(() => {

    return () => {
      submitController.current?.abort()
    }

  }, [])


  // ================= IMAGE PREVIEW =================

  useEffect(() => {

    if (!image) return

    const url = URL.createObjectURL(image)

    setPreview(url)

    return () => URL.revokeObjectURL(url)

  }, [image])


  function changed() {

    requestId.current = ''

    setError('')
  }


  function handleImage(
    e: ChangeEvent<HTMLInputElement>
  ) {

    const file = e.currentTarget.files?.[0]

    e.currentTarget.value = ''

    if (!file) return

    changed()

    setImage(null)
    setPreview('')

    if (!['image/jpeg', 'image/png'].includes(file.type)) {

      setError('Chỉ hỗ trợ JPG và PNG.')
      return
    }

    if (file.size === 0 || file.size > MAX_IMAGE_SIZE) {

      setError('Ảnh không hợp lệ hoặc vượt quá 3 MB.')
      return
    }

    setImage(file)
  }


  // ================= CREATE REPORT =================

  async function handleSubmit(
    e: FormEvent<HTMLFormElement>
  ) {

    e.preventDefault()

    if (submitting.current || report) return

    setError('')

    if (
      !title.trim() ||
      !description.trim() ||
      !location.trim() ||
      !occurredAt ||
      !image
    ) {

      setError('Vui lòng nhập đầy đủ thông tin và chọn ảnh.')
      return
    }

    const date = new Date(occurredAt)

    if (Number.isNaN(date.getTime())) {

      setError('Thời gian không hợp lệ.')
      return
    }

    submitting.current = true

    setLoading(true)

    const controller = new AbortController()

    submitController.current = controller

    try {

      if (!requestId.current) {

        requestId.current = crypto.randomUUID()
      }

      const imageBase64 =
        await encodeImage(image)

      const response = await aiClient.post(
        '/ui/reports',
        {
          request_id: requestId.current,
          report_type: type,
          title: title.trim(),
          description: description.trim(),
          location: location.trim(),
          occurred_at: date.toISOString(),
          image_base64: imageBase64,
        },
        {
          signal: controller.signal,
        }
      )

      if (controller.signal.aborted) return

      setReport(parseReport(response.data))

      setPollNotice('')

    } catch (err) {

      if (controller.signal.aborted) return

      setError(
        err instanceof Error
          ? err.message
          : 'Không thể tạo Report.'
      )

    } finally {

      submitting.current = false

      if (!controller.signal.aborted) {
        setLoading(false)
      }
    }
  }


  // ================= POLLING AI STATUS =================

  const reportId = report?.report_id

  const processingStatus = report?.processing_status

  useEffect(() => {

    if (!reportId) return

    const controller = new AbortController()

    let timer: ReturnType<typeof setTimeout>

    let attempts = 0

    async function loadStatus() {

      try {

        const response = await aiClient.get(
          `/ui/reports/${reportId}`,
          { signal: controller.signal }
        )

        if (controller.signal.aborted) return

        const next = parseReport(response.data)

        setReport(next)
        setPollNotice('')

        attempts += 1

        if (
          next.processing_status === 'READY' ||
          next.processing_status === 'FAILED'
        ) {

          return
        }

        if (attempts >= 30) {

          setPollNotice(
            'AI vẫn đang xử lý. Bạn có thể kiểm tra lại trạng thái.'
          )

          return
        }

        timer = setTimeout(loadStatus, 3000)

      } catch {

        if (!controller.signal.aborted) {

          setPollNotice(
            'Không thể cập nhật trạng thái. Vui lòng thử lại.'
          )
        }
      }
    }

    if (
      processingStatus === 'READY' ||
      processingStatus === 'FAILED'
    ) {

      // Avoid unnecessary automatic requests
      // for completed reports.
      if (pollVersion === 0) {

        return () => controller.abort()
      }
    }

    void loadStatus()

    return () => {

      controller.abort()

      clearTimeout(timer)
    }

  }, [reportId, processingStatus, pollVersion])


  function resetForm() {

    setReport(null)

    setType('LOST')

    setTitle('')

    setDescription('')

    setLocation('')

    setOccurredAt('')

    setImage(null)

    setPreview('')

    setError('')

    setPollNotice('')

    setPollVersion(0)

    requestId.current = ''
  }


  const ready =
    report?.processing_status === 'READY'

  const failed =
    report?.processing_status === 'FAILED'

  return (

    <main className="mx-auto max-w-4xl px-4 py-6">

      <section className="rounded-2xl bg-primary-light p-6">

        <div className="flex items-center gap-2 text-xs font-semibold text-primary">
          <Sparkles size={16} />
          AI REPORT PROCESSING
        </div>

        <h1 className="mt-3 text-3xl font-bold">
          Đăng tin vật phẩm
        </h1>

        <p className="mt-2 text-sm text-text-secondary">
          AI tự động phân tích hình ảnh và tìm kiếm
          vật phẩm tương tự.
        </p>

      </section>

      {!report ? (

        <form
          onSubmit={handleSubmit}
          className="mt-5 rounded-xl border border-border bg-white p-5"
        >

          <fieldset
            disabled={loading}
            className="space-y-5"
          >

            <section>

              <h2 className="text-sm font-semibold">
                Loại tin
              </h2>

              <div className="mt-2 grid grid-cols-2 gap-3">

                {([
                  ['LOST', 'Tôi bị mất đồ'],
                  ['FOUND', 'Tôi nhặt được đồ'],
                ] as const).map(([value, label]) => (

                  <button
                    key={value}
                    type="button"
                    onClick={() => {
                      setType(value)
                      changed()
                    }}
                    className={`rounded-lg border p-3 text-sm font-semibold ${
                      type === value
                        ? 'border-primary bg-primary-light text-primary'
                        : 'border-border'
                    }`}
                  >

                    {label}

                  </button>

                ))}

              </div>

            </section>

            <label className="block text-sm font-semibold">

              Tên vật phẩm

              <input
                required
                maxLength={100}
                value={title}
                onChange={e => {
                  setTitle(e.target.value)
                  changed()
                }}
                className={inputClass}
                placeholder="Ví da màu đen"
              />

            </label>

            <label className="block text-sm font-semibold">

              Mô tả vật phẩm

              <textarea
                required
                rows={4}
                maxLength={500}
                value={description}
                onChange={e => {
                  setDescription(e.target.value)
                  changed()
                }}
                className={inputClass}
                placeholder="Mô tả màu sắc và đặc điểm nhận biết..."
              />

            </label>

            <label className="block text-sm font-semibold">

              Vị trí mất hoặc nhặt được

              <input
                required
                maxLength={100}
                value={location}
                onChange={e => {
                  setLocation(e.target.value)
                  changed()
                }}
                className={inputClass}
                placeholder="Thu vien"
              />

            </label>

            <label className="block text-sm font-semibold">

              Thời gian xảy ra

              <input
                required
                type="datetime-local"
                value={occurredAt}
                onChange={e => {
                  setOccurredAt(e.target.value)
                  changed()
                }}
                className={inputClass}
              />

            </label>

            <section>

              <h2 className="text-sm font-semibold">
                Hình ảnh vật phẩm
              </h2>

              <input
                id="report-image"
                type="file"
                accept="image/jpeg,image/png"
                onChange={handleImage}
                className="sr-only"
              />

              <label
                htmlFor="report-image"
                className="mt-3 flex cursor-pointer flex-col items-center rounded-xl border border-dashed border-primary/30 bg-background p-6"
              >

                {image && preview ? (

                  <img
                    src={preview}
                    alt="Ảnh vật phẩm"
                    className="h-40 rounded-lg object-contain"
                  />

                ) : (

                  <ImagePlus
                    size={36}
                    className="text-primary"
                  />

                )}

                <p className="mt-3 text-sm font-semibold text-primary">

                  {image
                    ? 'Thay đổi hình ảnh'
                    : 'Chọn hình ảnh'}

                </p>

                <p className="mt-1 text-xs text-text-secondary">
                  JPG, PNG · Tối đa 3 MB
                </p>

              </label>

            </section>

            {error && (

              <p
                role="alert"
                className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
              >
                {error}
              </p>

            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary p-3 text-sm font-semibold text-white disabled:opacity-50"
            >

              {loading
                ? <LoaderCircle size={18} className="animate-spin" />
                : <Sparkles size={18} />
              }

              {loading
                ? 'Đang gửi thông tin...'
                : 'Đăng tin và phân tích AI'}

            </button>

          </fieldset>

        </form>

      ) : (

        <section className="mt-5 space-y-5 rounded-xl border border-border bg-white p-5">

          <div className="flex items-center gap-3">

            {ready ? (

              <CheckCircle
                size={36}
                className="text-green-600"
              />

            ) : failed ? (

              <AlertCircle
                size={36}
                className="text-red-600"
              />

            ) : (

              <LoaderCircle
                size={36}
                className="animate-spin text-primary"
              />

            )}

            <div>

              <h2 className="text-lg font-bold">

                {ready
                  ? 'AI đã phân tích xong'
                  : failed
                    ? 'AI xử lý thất bại'
                    : 'Đã tiếp nhận tin, AI đang xử lý'}

              </h2>

              <p className="mt-1 text-xs text-text-secondary">
                {report.processing_status}
              </p>

            </div>

          </div>

          {/* Processing lifecycle */}

          <div className="grid grid-cols-3 gap-2">

            {['PENDING', 'PROCESSING', 'READY'].map(
              (status, index) => {

                const active = (
                  ready ||
                  report.processing_status === status ||
                  (
                    report.processing_status === 'PROCESSING'
                    && index === 0
                  )
                )

                return (

                  <div
                    key={status}
                    className={`rounded-lg p-3 text-center text-xs font-semibold ${
                      active
                        ? 'bg-primary-light text-primary'
                        : 'bg-gray-100 text-gray-500'
                    }`}
                  >
                    {status}
                  </div>

                )
              }
            )}

          </div>

          <div className="rounded-xl bg-background p-4">

            {image && preview && (

              <img
                src={preview}
                alt="Ảnh vật phẩm đã gửi"
                className="mb-4 h-40 w-full rounded-lg object-contain"
              />

            )}

            <h3 className="font-bold">
              {report.title}
            </h3>

            <p className="mt-2 text-sm text-text-secondary">
              {report.location}
            </p>

            <p className="mt-2 break-all text-xs text-text-secondary">
              ID: {report.report_id}
            </p>

          </div>

          {ready && (

            <div className="space-y-4 rounded-xl border border-primary/20 bg-primary-light p-4">

              <h3 className="flex items-center gap-2 font-bold text-primary">
                <Sparkles size={18} />
                Kết quả phân tích AI
              </h3>

              <div className="grid grid-cols-2 gap-3">

                {[
                  ['Tên vật phẩm', report.item_name],
                  ['Danh mục', report.category],
                  ['Màu sắc', report.color],
                  [
                    'Embedding',
                    report.embedding_dimension
                      ? `${report.embedding_dimension} chiều`
                      : undefined
                  ],
                ].map(([label, value]) => (

                  <div
                    key={label}
                    className="rounded-lg bg-white p-3"
                  >

                    <p className="text-xs text-text-secondary">
                      {label}
                    </p>

                    <p className="mt-1 text-sm font-semibold">
                      {value || 'Chưa xác định'}
                    </p>

                  </div>

                ))}

              </div>

              <div>

                <p className="text-sm font-semibold">
                  AI Caption
                </p>

                <p className="mt-2 text-sm leading-relaxed">
                  {report.caption}
                </p>

              </div>

              {Array.isArray(report.visible_features) && (

                <div className="flex flex-wrap gap-2">

                  {report.visible_features.map((feature, index) => (

                    <span
                      key={index}
                      className="rounded-full bg-white px-3 py-1 text-xs"
                    >
                      {feature}
                    </span>

                  ))}

                </div>

              )}

              {report.uncertain && (

                <p className="text-xs text-amber-700">
                  AI chưa chắc chắn về một số đặc điểm.
                  Vui lòng kiểm tra lại.
                </p>

              )}

              {typeof report.processing_ms === 'number' && (

                <p className="flex items-center gap-2 text-xs text-primary">

                  <Clock size={15} />

                  Thời gian xử lý: {report.processing_ms} ms

                </p>

              )}

            </div>

          )}

          {failed && (

            <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {report.error_type || 'AI Processing Failed'}.
              Có thể kiểm tra lại trạng thái hoặc yêu cầu phục hồi.
            </p>

          )}

          {pollNotice && (

            <p className="text-sm text-amber-700">
              {pollNotice}
            </p>

          )}

          <div className="flex flex-wrap gap-3">

            <button
              type="button"
              onClick={() => setPollVersion(v => v + 1)}
              className="flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm"
            >

              <RefreshCw size={16} />

              Kiểm tra trạng thái

            </button>

            {ready && (

              <Link
                to="/search"
                className="rounded-lg border border-primary px-4 py-2 text-sm font-semibold text-primary"
              >
                Tìm kiếm vật phẩm
              </Link>

            )}

            <button
              type="button"
              onClick={resetForm}
              className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white"
            >
              Tạo tin khác
            </button>

          </div>

        </section>

      )}

      <p className="mt-6 flex items-center justify-center gap-2 text-xs text-text-secondary">

        <Package size={14} />

        LostLink AI Lab · Amazon Web Services

      </p>

    </main>

  )
}


export default function CreateReportPage() {

  const [source, setSource] =
    useState<'live' | 'mock'>('live')

  return (

    <>

      <div className="mx-auto flex max-w-4xl gap-2 px-4 pt-4">

        <button
          type="button"
          onClick={() => setSource('live')}
          className={`rounded-lg px-4 py-2 text-sm font-semibold ${
            source === 'live'
              ? 'bg-primary text-white'
              : 'border border-border'
          }`}
        >
          Đăng tin AI
        </button>

        <button
          type="button"
          onClick={() => setSource('mock')}
          className={`rounded-lg px-4 py-2 text-sm font-semibold ${
            source === 'mock'
              ? 'bg-primary text-white'
              : 'border border-border'
          }`}
        >
          Dữ liệu mẫu
        </button>

      </div>

      {source === 'live'
        ? <LiveCreateReportPage />
        : <MockCreateReportPage />
      }

    </>

  )
}
