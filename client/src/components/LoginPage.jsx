import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { ApiError } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { ErrorState, Loading } from './StateViews.jsx';

const defaultRouteByRole = {
  customer: '/review',
  staff: '/staff',
  admin: '/advice',
  superadmin: '/superadmin',
};

function getReturnPath(from, role) {
  if (from?.pathname?.startsWith('/')) {
    return `${from.pathname}${from.search || ''}${from.hash || ''}`;
  }
  return defaultRouteByRole[role] || '/';
}

export default function LoginPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, isLoading, login, retrySession, role, sessionError } = useAuth();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: { email: '', password: '' },
  });

  if (isLoading) return <Loading message="Đang xác minh phiên đăng nhập…" />;
  if (sessionError) {
    return <ErrorState message={sessionError} onRetry={retrySession} isRetrying={isLoading} />;
  }
  if (isAuthenticated) {
    return <Navigate to={getReturnPath(location.state?.from, role)} replace />;
  }

  const onSubmit = async (values) => {
    try {
      const response = await login({ email: values.email.trim(), password: values.password });
      navigate(getReturnPath(location.state?.from, response.user.role), { replace: true });
    } catch (error) {
      if (error instanceof ApiError) {
        Object.entries(error.fields || {}).forEach(([field, message]) => {
          setError(field, { type: 'server', message });
        });
        setError('root.server', { type: 'server', message: error.message });
        return;
      }
      setError('root.server', {
        type: 'network',
        message: 'Không thể kết nối máy chủ. Vui lòng thử lại.',
      });
    }
  };

  return (
    <section className="surface stack" aria-labelledby="login-title" style={{ maxInlineSize: '32rem', marginInline: 'auto' }}>
      <div className="stack">
        <p className="eyebrow">GRADSTUDIO</p>
        <h1 id="login-title">Đăng nhập</h1>
        <p className="muted">Đăng nhập để tiếp tục theo đúng vai trò của bạn.</p>
      </div>
      {errors.root?.server?.message && <p role="alert">{errors.root.server.message}</p>}
      <form className="stack" onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="stack">
          <label htmlFor="login-email"><strong>Email</strong></label>
          <input
            id="login-email"
            type="email"
            autoComplete="username"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? 'login-email-error' : undefined}
            style={{ minBlockSize: '2.75rem', padding: '0.5rem 0.75rem', border: '1px solid #64748b', borderRadius: '0.75rem' }}
            {...register('email', {
              required: 'Vui lòng nhập email.',
              minLength: { value: 5, message: 'Email phải có từ 5 đến 120 ký tự.' },
              maxLength: { value: 120, message: 'Email phải có từ 5 đến 120 ký tự.' },
              pattern: { value: /^\S+@\S+\.\S+$/, message: 'Email không đúng định dạng.' },
            })}
          />
          {errors.email?.message && <p id="login-email-error" role="alert">{errors.email.message}</p>}
        </div>
        <div className="stack">
          <label htmlFor="login-password"><strong>Mật khẩu</strong></label>
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? 'login-password-error' : undefined}
            style={{ minBlockSize: '2.75rem', padding: '0.5rem 0.75rem', border: '1px solid #64748b', borderRadius: '0.75rem' }}
            {...register('password', {
              required: 'Vui lòng nhập mật khẩu.',
              minLength: { value: 6, message: 'Vui lòng nhập mật khẩu (tối thiểu 6 ký tự).' },
              maxLength: { value: 100, message: 'Mật khẩu không được vượt quá 100 ký tự.' },
            })}
          />
          {errors.password?.message && <p id="login-password-error" role="alert">{errors.password.message}</p>}
        </div>
        <button className="button" type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Đang đăng nhập…' : 'Đăng nhập'}
        </button>
      </form>
    </section>
  );
}
