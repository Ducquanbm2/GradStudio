import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Loading } from './StateViews.jsx';

export default function ProtectedRoute({ allowedRoles }) {
  const { isAuthenticated, isLoading, role } = useAuth();
  const location = useLocation();
  const roles = allowedRoles ? (Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles]) : null;

  if (isLoading) return <Loading message="Đang xác minh phiên đăng nhập…" />;

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: {
            pathname: location.pathname,
            search: location.search,
            hash: location.hash,
          },
        }}
      />
    );
  }

  if (roles && !roles.includes(role)) {
    return (
      <div className="surface stack" role="alert">
        <p className="eyebrow">403</p>
        <h1>Không có quyền truy cập</h1>
        <p className="muted">Tài khoản hiện tại không được phép mở khu vực này.</p>
      </div>
    );
  }

  return <Outlet />;
}
