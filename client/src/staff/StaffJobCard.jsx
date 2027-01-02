import Icon from '../components/Icon.jsx';
import JobStatusForm from './JobStatusForm.jsx';
import PreviewUploadForm from './PreviewUploadForm.jsx';
import { getTaskTypeLabel } from './validation.js';

export default function StaffJobCard({ job, onUpdated }) {
  const isCancelledBooking = job.bookingStatus === 'Đã hủy';
  const date = new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${job.date}T00:00:00Z`));
  return (
    <li className="min-w-0" data-job-id={job.id}>
      <article
        aria-labelledby={`title-${job.id}`}
        className="grid min-w-0 gap-6 rounded-2xl border border-solid border-[var(--line)] bg-white p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,0.9fr)]"
      >
        <div className="min-w-0">
          <p className="mb-3 flex items-center gap-2 font-bold text-[var(--blue-ink)]">
            <Icon name="calendar" />
            <time dateTime={job.date}>{date}</time> · {job.start}–{job.end}
          </p>
          <h2 id={`title-${job.id}`} className="mb-3">
            {job.title}
          </h2>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <p
              className="inline-flex rounded-lg bg-[var(--blue-light)] px-3 py-2 font-bold text-[var(--blue-ink)]"
              data-job-status
            >
              {job.status}
            </p>
            {isCancelledBooking && (
              <p
                className="inline-flex rounded-lg bg-[var(--red-bg)] px-3 py-2 font-bold text-[var(--red-ink)]"
                data-booking-cancelled-badge
              >
                Booking đã hủy
              </p>
            )}
          </div>
          {isCancelledBooking && (
            <p
              className="mb-5 rounded-lg bg-[var(--red-bg)] p-3 text-sm text-[var(--red-ink)]"
              role="status"
            >
              Công việc chỉ để theo dõi, không thể cập nhật và không tính vào lịch bận.
            </p>
          )}
          <dl className="grid grid-cols-[max-content_minmax(0,1fr)] gap-x-4 gap-y-3">
            <dt className="text-[var(--muted)]">Loại việc</dt>
            <dd className="font-semibold">{getTaskTypeLabel(job.taskType)}</dd>
            <dt className="text-[var(--muted)]">Khách hàng</dt>
            <dd className="font-semibold">{job.customerName}</dd>
            <dt className="text-[var(--muted)]">Địa điểm</dt>
            <dd className="font-semibold">{job.location}</dd>
            <dt className="text-[var(--muted)]">Nhân sự</dt>
            <dd>{job.staffName}</dd>
            <dt className="text-[var(--muted)]">Booking</dt>
            <dd className="[overflow-wrap:anywhere]">{job.bookingId}</dd>
          </dl>
        </div>
        <div className="grid min-w-0 content-start gap-5">
          <JobStatusForm job={job} onUpdated={onUpdated} disabled={isCancelledBooking} />
          <PreviewUploadForm job={job} disabled={isCancelledBooking} />
        </div>
      </article>
    </li>
  );
}
