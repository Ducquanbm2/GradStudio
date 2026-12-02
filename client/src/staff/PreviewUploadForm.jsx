import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { uploadStaffPreview } from '../api/staff.js';
import { validatePreviewFiles } from './validation.js';

export default function PreviewUploadForm({ job }) {
  const [preview, setPreview] = useState(null);
  const { register, handleSubmit, reset, setError, clearErrors, formState: { errors, isSubmitting } } = useForm({ mode: 'onChange' });
  const fieldId = `preview-${job.id}`;
  const submit = async ({ file }) => {
    try {
      const response = await uploadStaffPreview(job.bookingId, file[0]);
      setPreview(response.preview);
      reset();
    } catch (error) {
      if (error.fields?.file) setError('file', { type: 'server', message: error.fields.file });
      setError('root.server', { message: error.status ? error.message : 'Kết nối bị gián đoạn. Kiểm tra booking trước khi gửi lại để tránh trùng ảnh.' });
    }
  };
  return (
    <div className="border-0 border-t border-solid border-[var(--neutral-line)] pt-5">
      <form onSubmit={handleSubmit(submit)} noValidate aria-busy={isSubmitting}>
        <fieldset disabled={isSubmitting} className="m-0 min-w-0 border-0 p-0">
          <legend className="mb-3 font-bold">Thêm ảnh preview</legend>
          <label htmlFor={fieldId} className="mb-2 block">Ảnh cho booking {job.bookingId}</label>
          <p id={`${fieldId}-hint`} className="mb-3 text-[var(--muted)]">Một ảnh JPEG hoặc PNG, tối đa 5 MiB. Booking phải đã cọc và hoàn thành công việc chụp.</p>
          <input id={fieldId} type="file" accept=".jpg,.jpeg,.png,image/jpeg,image/png"
            {...register('file', { validate: validatePreviewFiles, onChange: () => clearErrors('root.server') })}
            aria-invalid={Boolean(errors.file)} aria-describedby={`${fieldId}-hint${errors.file ? ` ${fieldId}-error` : ''}`}
            className="block min-h-11 w-full min-w-0 rounded-lg border border-solid border-[var(--field-line)] bg-white p-2 text-base file:mr-3 file:min-h-11 file:rounded-md file:border-0 file:bg-[var(--blue-light)] file:px-3 file:text-[var(--blue-ink)]" />
          {errors.file && <p id={`${fieldId}-error`} role="alert" className="mt-2 text-[var(--red-ink)]">{errors.file.message}</p>}
          {errors.root?.server && <p role="alert" className="mt-2 text-[var(--red-ink)]">{errors.root.server.message}</p>}
          <button className="button mt-3" type="submit">{isSubmitting ? 'Đang gửi ảnh…' : 'Gửi ảnh preview'}</button>
        </fieldset>
      </form>
      {preview && (
        <figure className="mt-4 rounded-lg bg-[var(--blue-light)] p-3">
          <p role="status" className="mb-3 font-bold text-[var(--blue-ink)]">Đã thêm ảnh vào booking {preview.bookingId}.</p>
          <img src={preview.imageUrl} alt={`Ảnh preview ${preview.fileName} của booking ${preview.bookingId}`} width="320" height="240" className="block h-auto w-full max-w-sm rounded-lg" />
          <figcaption className="mt-2 [overflow-wrap:anywhere]">{preview.fileName} · {new Intl.NumberFormat('vi-VN').format(preview.size)} byte</figcaption>
        </figure>
      )}
    </div>
  );
}
