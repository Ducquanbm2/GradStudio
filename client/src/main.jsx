import { useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import {
  BrowserRouter,
  Route,
  Routes,
  useNavigate,
} from 'react-router-dom';
import Advice from './screens/Advice.jsx';
import Review from './screens/Review.jsx';
import Services from './screens/Services.jsx';
import Layout from './components/Layout.jsx';
import LoginPage from './components/LoginPage.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import { NotFound } from './components/StateViews.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import './styles.css';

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
        <Route element={<Layout />}>
          <Route index element={<Services />} />
          <Route path="login" element={<LoginPage />} />
          <Route element={<ProtectedRoute allowedRoles="customer" />}>
            <Route path="review" element={<Review />} />
          </Route>
          <Route element={<ProtectedRoute allowedRoles="admin" />}>
            <Route path="advice" element={<Advice />} />
            <Route path="admin" element={<RoleLanding eyebrow="KHU VỰC ADMIN" title="Không gian điều phối Admin" description="Các màn tư vấn, kiểm tra lịch và quản lý booking của Admin sẽ được tích hợp tại đây." />} />
          </Route>
          <Route element={<ProtectedRoute allowedRoles="staff" />}>
            <Route path="staff" element={<RoleLanding eyebrow="KHU VỰC NHÂN SỰ" title="Công việc của tôi" description="Danh sách công việc được giao cho nhân sự sẽ được tích hợp tại đây." />} />
          </Route>
          <Route element={<ProtectedRoute allowedRoles="superadmin" />}>
            <Route path="superadmin" element={<RoleLanding eyebrow="QUẢN TRỊ HỆ THỐNG" title="Cấu hình hệ thống" description="Quản lý tài khoản Admin và cài đặt hệ thống sẽ được tích hợp tại đây." />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Route>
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
