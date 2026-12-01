import { useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import {
  BrowserRouter,
  Link,
  Outlet,
  Route,
  Routes,
  useNavigate,
} from 'react-router-dom';
import Advice from './screens/Advice.jsx';
import Review from './screens/Review.jsx';
import Services from './screens/Services.jsx';
import Icon from './components/Icon.jsx';
import Layout from './components/Layout.jsx';
import LoginPage from './components/LoginPage.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import { NotFound } from './components/StateViews.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import './styles.css';

function PublicShell() {
  return (
    <>
      <header className="site-header">
        <div className="shell site-nav">
          <Link className="wordmark" to="/" aria-label="GradStudio, trang dịch vụ">
            <span className="brand-mark"><Icon name="frame" /></span>
            <span>Grad<span className="brand-accent">Studio</span></span>
          </Link>
          <Link className="button" to="/login">Đăng nhập</Link>
        </div>
      </header>
      <main className="shell page"><Outlet /></main>
      <footer className="site-footer">
        <div className="shell footer-content">
          <strong>GradStudio</strong>
          <span>Studio ảnh tốt nghiệp và chân dung</span>
        </div>
      </footer>
    </>
  );
}

function RoleLanding({ eyebrow, title, description }) {
  return (
    <section className="surface stack" aria-labelledby="role-landing-title">
      <p className="eyebrow">{eyebrow}</p>
      <h1 id="role-landing-title">{title}</h1>
      <p className="muted">{description}</p>
    </section>
  );
}

function LegacyHashRedirect() {
  const navigate = useNavigate();

  useEffect(() => {
    const syncHashRoute = () => {
      const target = window.location.hash.slice(1);
      if (!target.startsWith('/')) return;
      navigate(target || '/', { replace: true });
    };

    syncHashRoute();
    window.addEventListener('hashchange', syncHashRoute);
    return () => window.removeEventListener('hashchange', syncHashRoute);
  }, [navigate]);

  return null;
}

function AppRoutes() {
  return (
    <>
      <LegacyHashRedirect />
      <Routes>
        <Route element={<PublicShell />}>
          <Route index element={<Services />} />
          <Route path="login" element={<LoginPage />} />
        </Route>

        <Route element={<ProtectedRoute allowedRoles="customer" />}>
          <Route element={<Layout />}>
            <Route path="review" element={<Review />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute allowedRoles="admin" />}>
          <Route element={<Layout />}>
            <Route path="advice" element={<Advice />} />
            <Route path="admin" element={<RoleLanding eyebrow="KHU VỰC ADMIN" title="Không gian điều phối Admin" description="Các màn tư vấn, kiểm tra lịch và quản lý booking của Admin sẽ được tích hợp tại đây." />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute allowedRoles="staff" />}>
          <Route element={<Layout />}>
            <Route path="staff" element={<RoleLanding eyebrow="KHU VỰC NHÂN SỰ" title="Công việc của tôi" description="Danh sách công việc được giao cho nhân sự sẽ được tích hợp tại đây." />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute allowedRoles="superadmin" />}>
          <Route element={<Layout />}>
            <Route path="superadmin" element={<RoleLanding eyebrow="QUẢN TRỊ HỆ THỐNG" title="Cấu hình hệ thống" description="Quản lý tài khoản Admin và cài đặt hệ thống sẽ được tích hợp tại đây." />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

createRoot(document.getElementById('root')).render(<App />);
