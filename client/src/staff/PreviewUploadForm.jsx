import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { applyApiErrorToForm } from '../api/client.js';
import { uploadStaffPreview } from '../api/staff.js';
import ProtectedImage from '../components/ProtectedImage.jsx';
import { validatePreviewFiles } from './validation.js';

const SUPPORTED_UPLOAD_FIELDS = new Set(['file']);
const UPLOAD_NETWORK_ERROR =
  'Kết nối bị gián đoạn. Kiểm tra booking trước khi gửi lại để tránh trùng ảnh.';

export default function PreviewUploadForm({ job, disabled = false }) {
  const [preview, setPreview] = useState(null);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm({ mode: 'onChange' });
  const fieldId = `preview-${job.id}`;
  const submit = async ({ file }) => {
    if (disabled) return;
    try {
      const response = await uploadStaffPreview(job.bookingId, file[0]);
      setPreview(response.preview);
      reset();
    } catch (error) {
      applyApiErrorToForm(error, {
        setError,
        supportedFields: SUPPORTED_UPLOAD_FIELDS,
        fallbackMessage: UPLOAD_NETWORK_ERROR,
      });
    }
  };
  return (
    <div className="border-0 border-t border-solid border-[var(--neutral-line)] pt-5">
      <form onSubmit={handleSubmit(submit)} noValidate aria-busy={isSubmitting}>
        <fieldset disabled={disabled || isSubmitting} className="m-0 min-w-0 border-0 p-0">
          <legend className="mb-3 font-bold">Thêm ảnh preview</legend>
          {disabled && (
            <p
              className="mb-3 rounded-lg bg-[var(--red-bg)] p-3 text-sm text-[var(--red-ink)]"
              role="status"
            >
              Booking gốc đã hủy nên không thể tải thêm ảnh preview.
            </p>
          )}
          <label htmlFor={fieldId} className="mb-2 block">
            Ảnh cho booking {job.bookingId}
          </label>
          <p id={`${fieldId}-hint`} className="mb-3 text-[var(--muted)]">
            Một ảnh JPEG hoặc PNG, tối đa 5 MiB. Booking phải đã cọc và hoàn thành công việc chụp.
          </p>
          <input
            id={fieldId}
            type="file"
            accept=".jpg,.jpeg,.png,image/jpeg,image/png"
            {...register('file', {
              validate: validatePreviewFiles,
              onChange: () => clearErrors('root.server'),
            })}
            aria-invalid={Boolean(errors.file)}
            aria-describedby={`${fieldId}-hint${errors.file ? ` ${fieldId}-error` : ''}`}
            className="block min-h-11 w-full min-w-0 rounded-lg border border-solid border-[var(--field-line)] bg-white p-2 text-base file:mr-3 file:min-h-11 file:rounded-md file:border-0 file:bg-[var(--blue-light)] file:px-3 file:text-[var(--blue-ink)]"
          />
          {errors.file && (
            <p id={`${fieldId}-error`} role="alert" className="mt-2 text-[var(--red-ink)]">
              {errors.file.message}
            </p>
          )}
          {errors.root?.server && (
            <p role="alert" className="mt-2 text-[var(--red-ink)]">
              {errors.root.server.message}
            </p>
          )}
          <button className="button mt-3" type="submit">
            {isSubmitting ? 'Đang gửi ảnh…' : 'Gửi ảnh preview'}
          </button>
        </fieldset>
      </form>
      {preview && (
        <figure className="mt-4 rounded-lg bg-[var(--blue-light)] p-3">
          <p role="status" className="mb-3 font-bold text-[var(--blue-ink)]">
            Đã thêm ảnh vào booking {preview.bookingId}.
          </p>
          <ProtectedImage
            src={preview.imageUrl}
            alt={`Ảnh preview ${preview.fileName} của booking ${preview.bookingId}`}
            width="320"
            height="240"
            className="block h-auto w-full max-w-sm rounded-lg"
            fallbackMessage={`Không thể tải ảnh preview ${preview.fileName}.`}
          />
          <figcaption className="mt-2 [overflow-wrap:anywhere]">
            {preview.fileName} · {new Intl.NumberFormat('vi-VN').format(preview.size)} byte
          </figcaption>
        </figure>
      )}
    </div>
  );
}
