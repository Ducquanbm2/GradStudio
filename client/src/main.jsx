import { useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
} from 'react-router-dom';
import BookingGallery from './screens/BookingGallery.jsx';
import AdminBookings from './screens/AdminBookings.jsx';
import AdminInbox from './screens/AdminInbox.jsx';
import CustomerChat from './screens/CustomerChat.jsx';
import Home from './screens/Home.jsx';
import Login from './screens/Login.jsx';
import MyBookings from './screens/MyBookings.jsx';
import PaymentResult from './screens/PaymentResult.jsx';
import StaffJobs from './screens/StaffJobs.jsx';
import SuperadminPanel from './screens/SuperadminPanel.jsx';
import TestPayment from './screens/TestPayment.jsx';
import './tailwind.css';
import Layout from './components/Layout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import { NotFound } from './components/StateViews.jsx';
import { AuthProvider } from './context/AuthContext.jsx';

function LegacyReviewRedirect() {
  const location = useLocation();
  return <Navigate to={`/my-bookings${location.search}${location.hash}`} replace />;
}

function BookingGalleryRedirect() {
  const { id } = useParams();
  const location = useLocation();
  const safeTarget = id
    ? `/bookings/${encodeURIComponent(id)}/gallery${location.search}${location.hash}`
    : '/my-bookings';
  return <Navigate to={safeTarget} replace />;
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
          <Route index element={<Home />} />
          <Route path="login" element={<Login />} />
          <Route element={<ProtectedRoute allowedRoles="customer" />}>
            <Route path="chat" element={<CustomerChat />} />
            <Route path="chat/:conversationId" element={<CustomerChat />} />
            <Route path="my-bookings" element={<MyBookings />} />
            <Route path="bookings/:id/gallery" element={<BookingGallery />} />
            <Route path="bookings/:id" element={<BookingGalleryRedirect />} />
            <Route path="thanh-toan/ket-qua" element={<PaymentResult />} />
            <Route path="test-payment" element={<TestPayment />} />
            <Route path="test-payment/:id" element={<TestPayment />} />
            <Route path="review" element={<LegacyReviewRedirect />} />
          </Route>
          <Route element={<ProtectedRoute allowedRoles="admin" />}>
            <Route path="advice" element={<AdminInbox />} />
            <Route path="advice/:conversationId" element={<AdminInbox />} />
            <Route path="admin" element={<AdminBookings />} />
            <Route path="admin/:bookingId" element={<AdminBookings />} />
          </Route>
          <Route element={<ProtectedRoute allowedRoles="staff" />}>
            <Route path="staff" element={<StaffJobs />} />
          </Route>
          <Route element={<ProtectedRoute allowedRoles="superadmin" />}>
            <Route path="superadmin" element={<SuperadminPanel />} />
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
