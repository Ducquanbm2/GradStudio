import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { applyApiErrorToForm } from '../api/client.js';
import { updateStaffJob } from '../api/staff.js';
import { nextJobStatus } from './validation.js';

const SUPPORTED_JOB_STATUS_FIELDS = new Set(['status']);

export default function JobStatusForm({ job, onUpdated }) {
  const next = nextJobStatus(job.status);
  const { register, handleSubmit, reset, setError, formState: { errors, isSubmitting } } = useForm({
    defaultValues: { status: next || job.status },
  });
  useEffect(() => reset({ status: next || job.status }), [job.status, next, reset]);
  if (!next) return <p className="rounded-lg bg-[var(--green-bg)] p-3 text-[var(--green-ink)]">Công việc đã hoàn thành. Bạn có thể thêm ảnh khi booking đủ điều kiện.</p>;
  const submit = async ({ status }) => {
    try {
      const response = await updateStaffJob(job.id, status);
      onUpdated(response.job);
    } catch (error) {
      const fallbackMessage =
        error instanceof TypeError
          ? 'Không thể kết nối để cập nhật công việc. Kiểm tra mạng rồi thử lại.'
          : error?.message || 'Chưa cập nhật được công việc. Vui lòng thử lại.';
      applyApiErrorToForm(error, {
        setError,
        supportedFields: SUPPORTED_JOB_STATUS_FIELDS,
        fallbackMessage,
      });
    }
  };
  const fieldId = `status-${job.id}`;
  return (
    <form onSubmit={handleSubmit(submit)} noValidate aria-busy={isSubmitting}>
      <fieldset disabled={isSubmitting} className="m-0 min-w-0 border-0 p-0">
        <legend className="mb-3 font-bold">Cập nhật tiến độ</legend>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="min-w-0 flex-1">
            <label htmlFor={fieldId} className="mb-2 block">Trạng thái mới</label>
            <select id={fieldId} {...register('status', { required: 'Vui lòng chọn trạng thái.' })}
              aria-invalid={Boolean(errors.status)} aria-describedby={errors.status ? `${fieldId}-error` : undefined}
              className="min-h-11 w-full rounded-lg border border-solid border-[var(--field-line)] bg-white px-3 py-2 text-base">
              <option value={job.status}>{job.status}</option>
              <option value={next}>{next}</option>
            </select>
          </div>
          <button className="button shrink-0" type="submit">{isSubmitting ? 'Đang cập nhật…' : 'Lưu trạng thái'}</button>
        </div>
        {errors.status && <p id={`${fieldId}-error`} role="alert" className="mt-2 text-[var(--red-ink)]">{errors.status.message}</p>}
        {errors.root?.server && <p role="alert" className="mt-2 text-[var(--red-ink)]">{errors.root.server.message}</p>}
      </fieldset>
    </form>
  );
}
