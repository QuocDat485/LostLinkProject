import { userErrorMessage } from '../../services/api/apiError'
import { useState } from 'react'
import type { FormEvent } from 'react'

import {
  Pencil,
  Save,
  X,
  CircleAlert,
  ImageIcon,
} from 'lucide-react'

import {
  REPORT_CATEGORIES,
  CAMPUS_LOCATIONS,
} from '../../constants/report'

import type {
  Report,
  ReportCategory,
  UpdateReportInput,
} from '../../types/report'

interface EditReportFormProps {
  report: Report
  onSave: (input: UpdateReportInput) => void
  onCancel: () => void
}

const inputClass =
  'mt-1.5 w-full rounded-lg border border-border bg-white px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/10'

function getToday() {
  const now = new Date()

  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-')
}

export default function EditReportForm({
  report,
  onSave,
  onCancel,
}: EditReportFormProps) {

  const [title, setTitle] =
    useState(report.title)

  const [category, setCategory] =
    useState<ReportCategory>(report.category)

  const [location, setLocation] =
    useState(report.location)

  const [description, setDescription] =
    useState(report.description)

  const [occurredDate, setOccurredDate] =
    useState(report.occurredDate || '')

  const [error, setError] =
    useState('')

  const isValid =
    title.trim().length > 0 &&
    description.trim().length > 0 &&
    !!category &&
    !!location &&
    !!occurredDate &&
    occurredDate <= getToday()

  function handleSubmit(
    e: FormEvent<HTMLFormElement>
  ) {
    e.preventDefault()
    setError('')

    if (!isValid) {
      setError(
        'Vui lòng điền đầy đủ thông tin hợp lệ.'
      )
      return
    }

    try {
      onSave({
        title: title.trim(),
        category,
        location,
        description: description.trim(),
        occurredDate,
      })
    } catch (err) {
      setError(
        userErrorMessage(err, 'Không thể cập nhật bài đăng.')
      )
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-xl border border-primary/30 bg-white p-4 sm:p-5"
    >

      {/* Header */}

      <div className="flex items-center justify-between gap-3 border-b border-border pb-3">

        <div className="flex items-center gap-2">

          <div className="rounded-lg bg-primary-light p-2 text-primary">
            <Pencil size={18} />
          </div>

          <div>

            <h2 className="text-base font-semibold">
              Chỉnh sửa bài đăng
            </h2>

            <p className="mt-1 text-xs text-text-secondary">
              {report.title}
            </p>

          </div>

        </div>

        <button
          type="button"
          onClick={onCancel}
          aria-label="Đóng form chỉnh sửa"
          className="rounded-lg p-2 text-text-secondary hover:bg-background"
        >
          <X size={18} />
        </button>

      </div>

      {/* Report type */}

      <div className="flex items-center gap-3 rounded-lg bg-background p-3">

        <span className="text-xs text-text-secondary">
          Loại bài đăng
        </span>

        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
          report.type === 'LOST'
            ? 'bg-red-50 text-red-700'
            : 'bg-emerald-50 text-emerald-700'
        }`}>
          {report.type}
        </span>

        <span className="ml-auto text-xs text-text-muted">
          Không thể thay đổi
        </span>

      </div>

      {/* Title */}

      <label className="block text-sm font-medium">

        Tên vật phẩm
        <span className="ml-1 text-lost">*</span>

        <input
          required
          maxLength={100}
          value={title}
          onChange={(e) =>
            setTitle(e.target.value)
          }
          className={inputClass}
        />

      </label>

      {/* Category and location */}

      <div className="grid gap-4 sm:grid-cols-2">

        <label className="block text-sm font-medium">

          Danh mục
          <span className="ml-1 text-lost">*</span>

          <select
            required
            value={category}
            onChange={(e) =>
              setCategory(
                e.target.value as ReportCategory
              )
            }
            className={inputClass}
          >

            {REPORT_CATEGORIES.map((item) => (
              <option
                key={item}
                value={item}
              >
                {item}
              </option>
            ))}

          </select>

        </label>

        <label className="block text-sm font-medium">

          Khu vực
          <span className="ml-1 text-lost">*</span>

          <select
            required
            value={location}
            onChange={(e) =>
              setLocation(e.target.value)
            }
            className={inputClass}
          >

            {CAMPUS_LOCATIONS.map((item) => (
              <option
                key={item}
                value={item}
              >
                {item}
              </option>
            ))}

          </select>

        </label>

      </div>

      {/* Occurred date */}

      <label className="block text-sm font-medium">

        {report.type === 'LOST'
          ? 'Ngày mất'
          : 'Ngày nhặt được'}

        <span className="ml-1 text-lost">*</span>

        <input
          type="date"
          required
          max={getToday()}
          value={occurredDate}
          onChange={(e) =>
            setOccurredDate(e.target.value)
          }
          className={inputClass}
        />

      </label>

      {/* Description */}

      <label className="block text-sm font-medium">

        Mô tả vật phẩm
        <span className="ml-1 text-lost">*</span>

        <textarea
          required
          rows={4}
          maxLength={1000}
          value={description}
          onChange={(e) =>
            setDescription(e.target.value)
          }
          className={`${inputClass} resize-y`}
        />

        <span className="mt-1 block text-right text-xs font-normal text-text-muted">
          {description.length}/1000
        </span>

      </label>

      {/* Existing image */}

      <section>

        <h3 className="text-sm font-medium">
          Hình ảnh hiện tại
        </h3>

        <div className="mt-2 flex items-center gap-3 rounded-lg border border-border bg-background p-3">

          <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-primary-light text-primary">

            {report.imageUrl ? (

              <img
                src={report.imageUrl}
                alt={report.title}
                className="h-full w-full object-contain"
              />

            ) : (

              <ImageIcon size={25} />

            )}

          </div>

          <div>

            <p className="text-sm font-medium">

              {report.imageUrl
                ? 'Giữ nguyên hình ảnh'
                : 'Chưa có hình ảnh'}

            </p>

            <p className="mt-1 text-xs text-text-secondary">
              Thay đổi ảnh sẽ được hỗ trợ khi tích hợp S3.
            </p>

          </div>

        </div>

      </section>

      {/* Error */}

      {error && (

        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700"
        >

          <CircleAlert
            size={17}
            className="shrink-0"
          />

          {error}

        </div>

      )}

      {/* Actions */}

      <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">

        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-text-secondary hover:bg-background"
        >
          Hủy
        </button>

        <button
          type="submit"
          disabled={!isValid}
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-50"
        >

          <Save size={16} />

          Lưu thay đổi

        </button>

      </div>

    </form>
  )
}
