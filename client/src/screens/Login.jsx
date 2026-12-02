import { useRef, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { ApiError } from '../api/client.js';
import { DEMO_ACCOUNTS } from '../constants/demoAccounts.js';
import { useAuth } from '../context/AuthContext.jsx';
import { getReturnPath } from '../utils/authRouting.js';
import { ErrorState, Loading } from '../components/StateViews.jsx';

const LOGIN_NETWORK_ERROR = 'Không thể kết nối máy chủ. Vui lòng thử lại.';
const SUPPORTED_LOGIN_FIELDS = new Set(['email', 'password']);

export default function Login() {
  const location = useLocation();
  const { isAuthenticated, isLoading, login, retrySession, role, sessionError } = useAuth();
  const [selectedDemoId, setSelectedDemoId] = useState('');
  const [demoAnnouncement, setDemoAnnouncement] = useState('');
  const inFlightSubmitRef = useRef(false);
  const serverErrorRef = useRef(null);

  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    setValue,
    setFocus,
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

  const handleFillDemoAccount = (account) => {
    if (inFlightSubmitRef.current || isSubmitting) return;
    setValue('email', account.email, { shouldDirty: true, shouldTouch: true, shouldValidate: false });
    setValue('password', account.password, { shouldDirty: true, shouldTouch: true, shouldValidate: false });
    clearErrors();
    setSelectedDemoId(account.id);
    setDemoAnnouncement(`Đã điền sẵn thông tin cho ${account.label}. Bấm Đăng nhập để tiếp tục.`);
  };

  const onSubmit = async (values) => {
    if (inFlightSubmitRef.current) return;
    inFlightSubmitRef.current = true;
    clearErrors('root.server');

    try {
      await login({
        email: values.email,
        password: values.password,
      });
    } catch (error) {
      if (error instanceof ApiError) {
        const extraFieldMessages = [];
        let firstFocusedField = null;

        Object.entries(error.fields || {}).forEach(([field, message]) => {
          if (SUPPORTED_LOGIN_FIELDS.has(field)) {
            setError(field, { type: 'server', message });
            if (!firstFocusedField) firstFocusedField = field;
          } else if (message) {
            extraFieldMessages.push(message);
          }
        });

        const combinedMessage = [error.message, ...extraFieldMessages].filter(Boolean).join(' ');
        setError('root.server', { type: 'server', message: combinedMessage });

        if (firstFocusedField) {
          setFocus(firstFocusedField);
        } else {
          setTimeout(() => serverErrorRef.current?.focus(), 0);
        }
        return;
      }

      setError('root.server', {
        type: 'network',
        message: LOGIN_NETWORK_ERROR,
      });
      setTimeout(() => serverErrorRef.current?.focus(), 0);
    } finally {
      inFlightSubmitRef.current = false;
    }
  };

  return (
    <div className="login-layout">
      <section className="surface stack login-card" aria-labelledby="login-title">
        <div className="stack">
          <p className="eyebrow">GRADSTUDIO</p>
          <h1 id="login-title">Đăng nhập</h1>
          <p className="muted">Đăng nhập để tiếp tục theo đúng vai trò của bạn.</p>
        </div>

        {errors.root?.server?.message && (
          <div
            ref={serverErrorRef}
            className="form-alert"
            role="alert"
            tabIndex={-1}
          >
            <p>{errors.root.server.message}</p>
          </div>
        )}

        <form className="stack" onSubmit={handleSubmit(onSubmit)} noValidate>
          <div className="form-field">
            <label htmlFor="login-email">
              <strong>Email</strong>
            </label>
            <input
              id="login-email"
              className="form-input"
              type="email"
              autoComplete="username"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'login-email-error' : undefined}
              {...register('email', {
                setValueAs: (value) => (typeof value === 'string' ? value.trim() : ''),
                required: 'Vui lòng nhập email.',
                minLength: { value: 5, message: 'Email phải có từ 5 đến 120 ký tự.' },
                maxLength: { value: 120, message: 'Email phải có từ 5 đến 120 ký tự.' },
                pattern: { value: /^\S+@\S+\.\S+$/, message: 'Email không đúng định dạng.' },
              })}
            />
            {errors.email?.message && (
              <p id="login-email-error" className="field-error" role="alert">
                {errors.email.message}
              </p>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="login-password">
              <strong>Mật khẩu</strong>
            </label>
            <input
              id="login-password"
              className="form-input"
              type="password"
              autoComplete="current-password"
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? 'login-password-error' : undefined}
              {...register('password', {
                required: 'Vui lòng nhập mật khẩu.',
                minLength: { value: 6, message: 'Vui lòng nhập mật khẩu (tối thiểu 6 ký tự).' },
                maxLength: { value: 100, message: 'Mật khẩu không được vượt quá 100 ký tự.' },
              })}
            />
            {errors.password?.message && (
              <p id="login-password-error" className="field-error" role="alert">
                {errors.password.message}
              </p>
            )}
          </div>

          <button className="button" type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Đang đăng nhập…' : 'Đăng nhập'}
          </button>
        </form>
      </section>

      <section className="surface stack demo-panel" aria-labelledby="demo-accounts-title">
        <div className="stack">
          <p className="eyebrow">TÀI KHOẢN MẪU</p>
          <h2 id="demo-accounts-title">Gợi ý đăng nhập demo</h2>
          <p className="muted">
            Chọn một tài khoản bên dưới để điền sẵn email và mật khẩu vào biểu mẫu, sau đó bấm{' '}
            <strong>Đăng nhập</strong>. Muốn đổi vai trò, hãy đăng xuất trước.
          </p>
        </div>

        {demoAnnouncement && (
          <p className="demo-announcement" role="status" aria-live="polite">
            {demoAnnouncement}
          </p>
        )}

        <ul className="demo-account-list">
          {DEMO_ACCOUNTS.map((account) => {
            const isSelected = selectedDemoId === account.id;
            return (
              <li
                key={account.id}
                className={`demo-account-item ${isSelected ? 'is-selected' : ''}`}
              >
                <div className="demo-account-meta">
                  <strong>{account.label}</strong>
                  <span className="muted">{account.email}</span>
                </div>
                <button
                  className="button button-secondary"
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleFillDemoAccount(account)}
                >
                  Điền tài khoản {account.label}
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
