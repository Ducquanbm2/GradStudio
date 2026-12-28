import { Link } from 'react-router-dom';

const VALID_HEADING_LEVELS = new Set([1, 2, 3, 4]);

function StateHeading({ level = 1, children }) {
  const safeLevel = VALID_HEADING_LEVELS.has(level) ? level : 1;
  const HeadingTag = `h${safeLevel}`;
  return <HeadingTag>{children}</HeadingTag>;
}

export function Loading({ message = 'Đang tải dữ liệu…', headingLevel = 1 }) {
  return (
    <div className="surface stack" role="status" aria-live="polite">
      <StateHeading level={headingLevel}>Đang tải</StateHeading>
      <p className="muted">{message}</p>
    </div>
  );
}

export function ErrorState({
  message = 'Không thể tải dữ liệu.',
  onRetry,
  isRetrying = false,
  headingLevel = 1,
}) {
  return (
    <div className="surface stack" role="alert">
      <StateHeading level={headingLevel}>Đã xảy ra lỗi</StateHeading>
      <p>{message}</p>
      {onRetry && (
        <button className="button" type="button" onClick={onRetry} disabled={isRetrying}>
          {isRetrying ? 'Đang thử lại…' : 'Thử lại'}
        </button>
      )}
    </div>
  );
}

export function EmptyState({ message = 'Chưa có dữ liệu để hiển thị.', headingLevel = 1 }) {
  return (
    <div className="surface stack" role="status">
      <StateHeading level={headingLevel}>Chưa có dữ liệu</StateHeading>
      <p className="muted">{message}</p>
    </div>
  );
}

export function NotFound() {
  return (
    <div className="surface stack">
      <p className="eyebrow">404</p>
      <h1>Không tìm thấy trang</h1>
      <p className="muted">Đường dẫn bạn mở không tồn tại hoặc đã được thay đổi.</p>
      <Link className="button" to="/">
        Về trang chủ
      </Link>
    </div>
  );
}
