import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { applyApiErrorToForm } from '../api/client.js';
import { updateStaffJob } from '../api/staff.js';
import { JOB_STATUSES } from './validation.js';

const SUPPORTED_JOB_STATUS_FIELDS = new Set(['status']);

export default function JobStatusForm({ job, onUpdated, disabled = false }) {
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: { status: job.status },
  });
  useEffect(() => reset({ status: job.status }), [job.id, job.status, reset]);
  const submit = async ({ status }) => {
    if (disabled) return;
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
  const hintId = `${fieldId}-hint`;
  const describedBy = [hintId, errors.status ? `${fieldId}-error` : null].filter(Boolean).join(' ');
  return (
    <form onSubmit={handleSubmit(submit)} noValidate aria-busy={isSubmitting}>
      <fieldset disabled={disabled || isSubmitting} className="m-0 min-w-0 border-0 p-0">
        <legend className="mb-3 font-bold">Cập nhật tiến độ</legend>
        {disabled && (
          <p
            className="mb-3 rounded-lg bg-[var(--red-bg)] p-3 text-sm text-[var(--red-ink)]"
            role="status"
          >
            Booking gốc đã hủy nên không thể cập nhật trạng thái công việc này.
          </p>
        )}
        {job.status === 'Hoàn thành' && (
          <p className="mb-3 rounded-lg bg-[var(--green-bg)] p-3 text-[var(--green-ink)]">
            Công việc đang ở trạng thái Hoàn thành.
          </p>
        )}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="min-w-0 flex-1">
            <label htmlFor={fieldId} className="mb-2 block">
              Trạng thái mới
            </label>
            <select
              id={fieldId}
              {...register('status', { required: 'Vui lòng chọn trạng thái.' })}
              aria-invalid={Boolean(errors.status)}
              aria-describedby={describedBy}
              className="min-h-11 w-full rounded-lg border border-solid border-[var(--field-line)] bg-white px-3 py-2 text-base"
            >
              {JOB_STATUSES.map((statusOption) => (
                <option key={statusOption} value={statusOption}>
                  {statusOption}
                </option>
              ))}
            </select>
          </div>
          <button className="button shrink-0" type="submit">
            {isSubmitting ? 'Đang cập nhật…' : 'Lưu trạng thái'}
          </button>
        </div>
        <p id={hintId} className="mt-2 text-sm text-[var(--muted)]">
          Bạn có thể chuyển tiến hoặc lùi trạng thái. Hệ thống sẽ chặn nếu công việc đang bị khóa
          theo quy định thanh toán hoặc đã gắn link ảnh cuối.
        </p>
        {errors.status && (
          <p id={`${fieldId}-error`} role="alert" className="mt-2 text-[var(--red-ink)]">
            {errors.status.message}
          </p>
        )}
        {errors.root?.server && (
          <p role="alert" className="mt-2 text-[var(--red-ink)]">
            {errors.root.server.message}
          </p>
        )}
      </fieldset>
    </form>
  );
}
