import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import Icon from './Icon.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const roleLabels = {
  customer: 'Khách hàng',
  staff: 'Nhân sự',
  admin: 'Admin',
  superadmin: 'Quản trị viên cấp cao',
};

const navigationByRole = {
  customer: [
    { to: '/chat', label: 'Tư vấn & Đặt lịch' },
    { to: '/my-bookings', label: 'Lịch chụp của tôi' },
  ],
  staff: [{ to: '/staff', label: 'Công việc của tôi' }],
  admin: [
    { to: '/advice', label: 'Tư vấn và lịch' },
    { to: '/admin', label: 'Quản lý Booking' },
  ],
  superadmin: [{ to: '/superadmin', label: 'Quản trị hệ thống' }],
};

export default function Layout() {
  const { isAuthenticated, isLoading, retrySession, sessionError, user, logout } = useAuth();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const navItems = isAuthenticated ? navigationByRole[user?.role] || [] : [];

  const handleLogout = async () => {
    if (isSigningOut) return;
    setIsSigningOut(true);
    try {
      await logout();
    } catch {
      // Defensive guard: logout already clears local session on server/network failures.
    } finally {
      setIsSigningOut(false);
    }
  };

  return (
    <>
      <header className="site-header">
        <div className="shell site-nav">
          <Link className="wordmark" to="/" aria-label="GradStudio, trang dịch vụ">
            <span className="brand-mark">
              <Icon name="frame" />
            </span>
            <span>
              Grad<span className="brand-accent">Studio</span>
            </span>
          </Link>
          <nav
            aria-label="Điều hướng chính"
            style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}
          >
            {isLoading && (
              <span className="role-label" role="status" aria-live="polite">
                Đang xác minh phiên…
              </span>
            )}
            {!isLoading && sessionError && (
              <>
                <span className="role-label" role="alert">
                  Lỗi xác minh phiên
                </span>
                <button
                  className="button"
                  type="button"
                  onClick={retrySession}
                  disabled={isLoading}
                >
                  Thử lại
                </button>
                <button
                  className="button"
                  type="button"
                  onClick={handleLogout}
                  disabled={isSigningOut}
                >
                  {isSigningOut ? 'Đang đăng xuất…' : 'Đăng xuất'}
                </button>
              </>
            )}
            {!isLoading && !sessionError && !isAuthenticated && (
              <Link className="button" to="/login">
                Đăng nhập
              </Link>
            )}
            {!isLoading && !sessionError && isAuthenticated && (
              <>
                {navItems.map(({ to, label }) => (
                  <NavLink key={to} className="button" to={to}>
                    {label}
                  </NavLink>
                ))}
                <span className="role-label">
                  <span className="role-dot" aria-hidden="true" />
                  {user.name} · {roleLabels[user.role]}
                </span>
                <button
                  className="button"
                  type="button"
                  onClick={handleLogout}
                  disabled={isSigningOut}
                >
                  {isSigningOut ? 'Đang đăng xuất…' : 'Đăng xuất'}
                </button>
              </>
            )}
          </nav>
        </div>
      </header>
      <main className="shell page">
        <Outlet />
      </main>
      <footer className="site-footer">
        <div className="shell footer-content">
          <strong>GradStudio</strong>
          <span>Studio ảnh tốt nghiệp và chân dung</span>
        </div>
      </footer>
    </>
  );
}
