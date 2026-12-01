import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ApiError } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Loading } from './StateViews.jsx';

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

function validate(values) {
  const fields = {};
  const email = values.email.trim();
  if (email.length < 5 || email.length > 120 || !/^\S+@\S+\.\S+$/.test(email)) {
    fields.email = 'Email không đúng định dạng.';
  }
  if (values.password.length < 6 || values.password.length > 100) {
    fields.password = 'Vui lòng nhập mật khẩu (tối thiểu 6 ký tự).';
  }
  return fields;
}

export default function LoginPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { login, isLoading } = useAuth();
  const [values, setValues] = useState({ email: '', password: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (isLoading) return <Loading message="Đang xác minh phiên đăng nhập…" />;

  const updateField = (event) => {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => ({ ...current, [name]: '' }));
    setGeneralError('');
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    const validationErrors = validate(values);
    if (Object.keys(validationErrors).length) {
      setFieldErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);
    setFieldErrors({});
    setGeneralError('');
    try {
      const response = await login({ email: values.email.trim(), password: values.password });
      navigate(getReturnPath(location.state?.from, response.user.role), { replace: true });
    } catch (error) {
      if (error instanceof ApiError) {
        setFieldErrors(error.fields || {});
        setGeneralError(error.message);
      } else {
        setGeneralError('Không thể kết nối máy chủ. Vui lòng thử lại.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="surface stack" aria-labelledby="login-title" style={{ maxInlineSize: '32rem', marginInline: 'auto' }}>
      <div className="stack">
        <p className="eyebrow">GRADSTUDIO</p>
        <h1 id="login-title">Đăng nhập</h1>
        <p className="muted">Đăng nhập để tiếp tục theo đúng vai trò của bạn.</p>
      </div>
      {generalError && <p role="alert">{generalError}</p>}
      <form className="stack" onSubmit={onSubmit} noValidate>
        <div className="stack">
          <label htmlFor="login-email"><strong>Email</strong></label>
          <input
            id="login-email"
            name="email"
            type="email"
            value={values.email}
            onChange={updateField}
            autoComplete="username"
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? 'login-email-error' : undefined}
            required
            style={{ minBlockSize: '2.75rem', padding: '0.5rem 0.75rem', border: '1px solid #64748b', borderRadius: '0.75rem' }}
          />
          {fieldErrors.email && <p id="login-email-error" role="alert">{fieldErrors.email}</p>}
        </div>
        <div className="stack">
          <label htmlFor="login-password"><strong>Mật khẩu</strong></label>
          <input
            id="login-password"
            name="password"
            type="password"
            value={values.password}
            onChange={updateField}
            autoComplete="current-password"
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby={fieldErrors.password ? 'login-password-error' : undefined}
            required
            style={{ minBlockSize: '2.75rem', padding: '0.5rem 0.75rem', border: '1px solid #64748b', borderRadius: '0.75rem' }}
          />
          {fieldErrors.password && <p id="login-password-error" role="alert">{fieldErrors.password}</p>}
        </div>
        <button className="button" type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Đang đăng nhập…' : 'Đăng nhập'}
        </button>
      </form>
    </section>
  );
}
