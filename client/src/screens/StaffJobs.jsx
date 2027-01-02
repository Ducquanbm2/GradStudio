import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useAuth } from '../context/AuthContext.jsx';
import { useStaffJobs } from '../staff/useStaffJobs.js';
import { validateJobDate } from '../staff/validation.js';
import StaffJobCard from '../staff/StaffJobCard.jsx';

export default function StaffJobs() {
  const { user } = useAuth();
  const [date, setDate] = useState('');
  const [announcement, setAnnouncement] = useState('');
  const dateInput = useRef(null);
  const { jobs, phase, error, reload, replaceJob } = useStaffJobs(date);
  const {
    register,
    handleSubmit,
    setValue,
    setError: setFieldError,
    clearErrors,
    formState: { errors },
  } = useForm({ defaultValues: { date: '' } });
  useEffect(() => {
    if (error?.status === 400 && error.fields?.date) {
      setFieldError('date', { type: 'server', message: error.fields.date }, { shouldFocus: true });
    } else if (!error) {
      clearErrors('date');
    }
  }, [error, setFieldError, clearErrors]);
  const dateField = register('date', {
    validate: (value) => validateJobDate(value, dateInput.current?.validity.badInput === true),
  });
  const applyDate = ({ date: value }) => {
    clearErrors('date');
    setAnnouncement('');
    if (value === date) reload();
    else setDate(value);
  };
  const updated = (job) => {
    replaceJob(job);
    setAnnouncement(`${job.title}: ${job.status}.`);
  };
  return (
    <div className="grid gap-6">
      <header className="grid gap-3 border-0 border-b border-solid border-[var(--line)] pb-6">
        <p className="eyebrow">LỊCH LÀM VIỆC</p>
        <h1>Công việc được giao</h1>
        <p className="max-w-3xl text-[var(--muted)]">
          {user.name}, xem thời gian, địa điểm và cập nhật tiến độ từng công việc. Ảnh preview được
          gửi vào booking tương ứng.
        </p>
      </header>
      <form onSubmit={handleSubmit(applyDate)} noValidate aria-busy={phase === 'loading'}>
        <fieldset disabled={phase === 'loading'} className="m-0 min-w-0 border-0 p-0">
          <legend className="mb-3 font-bold">Lọc công việc</legend>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="min-w-0 sm:w-72">
              <label htmlFor="staff-date" className="mb-2 block">
                Ngày làm việc <span className="text-[var(--muted)]">(không bắt buộc)</span>
              </label>
              <input
                id="staff-date"
                type="date"
                {...dateField}
                ref={(node) => {
                  dateInput.current = node;
                  dateField.ref(node);
                }}
                aria-invalid={Boolean(errors.date)}
                aria-describedby={`staff-date-hint${errors.date ? ' staff-date-error' : ''}`}
                className="block min-h-11 w-full min-w-0 rounded-lg border border-solid border-[var(--field-line)] bg-white px-3 py-2 text-base focus-within:outline-2 focus-within:outline-solid focus-within:outline-[var(--blue-ink)] focus-within:outline-offset-2"
              />
            </div>
            <button type="submit" className="button">
              Áp dụng ngày
            </button>
            <button
              type="button"
              className="button"
              onClick={() => {
                setValue('date', '', { shouldValidate: true });
                applyDate({ date: '' });
              }}
            >
              Xem tất cả
            </button>
          </div>
          <p id="staff-date-hint" className="mt-2 text-[var(--muted)]">
            Để trống ngày để xem toàn bộ công việc của bạn.
          </p>
          {errors.date && (
            <p id="staff-date-error" role="alert" className="mt-2 text-[var(--red-ink)]">
              {errors.date.message}
            </p>
          )}
        </fieldset>
      </form>
      <p role="status" aria-live="polite" className="font-semibold text-[var(--green-ink)]">
        {announcement}
      </p>
      {phase === 'loading' && (
        <section
          role="status"
          aria-live="polite"
          aria-busy="true"
          className="grid gap-3 rounded-xl bg-[var(--neutral)] p-6"
        >
          <h2>Đang tải công việc…</h2>
          <div
            aria-hidden="true"
            className="h-4 w-2/3 animate-pulse rounded bg-[var(--line)] motion-reduce:animate-none"
          />
          <p>Vui lòng chờ trong giây lát.</p>
        </section>
      )}
      {phase === 'error' && (
        <section
          role="alert"
          className="grid gap-3 rounded-xl bg-[var(--red-bg)] p-6 text-[var(--red-ink)]"
        >
          <h2>Không thể tải công việc</h2>
          <p>{error?.message || 'Không thể kết nối để tải công việc.'}</p>
          <button className="button justify-self-start" type="button" onClick={reload}>
            Thử lại
          </button>
        </section>
      )}
      {phase === 'ready' && jobs.length === 0 && (
        <section role="status" className="grid gap-3 rounded-xl bg-[var(--neutral)] p-6">
          <h2>Chưa có công việc</h2>
          <p>
            {date
              ? 'Không có công việc trong ngày đã chọn. Bạn có thể đổi ngày hoặc xem tất cả.'
              : 'Bạn chưa được phân công công việc. Hãy quay lại khi lịch đã được studio xác nhận.'}
          </p>
        </section>
      )}
      {phase === 'ready' && jobs.length > 0 && (
        <ul
          role="list"
          aria-label="Danh sách công việc được giao"
          className="m-0 grid list-none gap-5 p-0"
        >
          {jobs.map((job) => (
            <StaffJobCard key={job.id} job={job} onUpdated={updated} />
          ))}
        </ul>
      )}
    </div>
  );
}
