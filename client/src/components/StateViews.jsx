import { Link } from 'react-router-dom';

export function Loading({ message = 'Đang tải dữ liệu…' }) {
  return (
    <div className="surface stack" role="status" aria-live="polite">
      <h1>Đang tải</h1>
      <p className="muted">{message}</p>
    </div>
  );
}

export function ErrorState({ message = 'Không thể tải dữ liệu.', onRetry, isRetrying = false }) {
  return (
    <div className="surface stack" role="alert">
      <h1>Đã xảy ra lỗi</h1>
      <p>{message}</p>
      {onRetry && (
        <button className="button" type="button" onClick={onRetry} disabled={isRetrying}>
          {isRetrying ? 'Đang thử lại…' : 'Thử lại'}
        </button>
      )}
    </div>
  );
}

export function EmptyState({ message = 'Chưa có dữ liệu để hiển thị.' }) {
  return (
    <div className="surface stack" role="status">
      <h1>Chưa có dữ liệu</h1>
      <p className="muted">{message}</p>
    </div>
  );
}

export function NotFound() {
  return (
    <div className="surface stack" role="main">
      <p className="eyebrow">404</p>
      <h1>Không tìm thấy trang</h1>
      <p className="muted">Đường dẫn bạn mở không tồn tại hoặc đã được thay đổi.</p>
      <Link className="button" to="/">Về trang chủ</Link>
    </div>
  );
}
