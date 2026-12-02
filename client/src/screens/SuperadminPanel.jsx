import { useCallback, useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { ApiError } from '../api/client.js';
import {
  createAdminAccountApi,
  getAdminSettingsApi,
  listAdminAccountsApi,
  updateAdminSettingsApi,
} from '../api/admin.js';
import { EmptyState, ErrorState, Loading } from '../components/StateViews.jsx';
import { formatDateVi } from '../utils/formatters.js';
import {
  validateAdminEmail,
  validateAdminName,
  validateAdminPassword,
  validateOpeningHoursPair,
  validateReminderHours,
} from '../utils/adminValidation.js';

const NETWORK_ERROR_MESSAGE = 'Không thể kết nối máy chủ. Vui lòng thử lại.';
const ACCOUNT_FIELDS = new Set(['name', 'email', 'password']);

export default function SuperadminPanel() {
  const [accounts, setAccounts] = useState([]);
  const [isAccountsLoading, setIsAccountsLoading] = useState(true);
  const [isAccountsRetrying, setIsAccountsRetrying] = useState(false);
  const [accountsError, setAccountsError] = useState(null);
  const [accountNotice, setAccountNotice] = useState('');

  const [settings, setSettings] = useState(null);
  const [isSettingsLoading, setIsSettingsLoading] = useState(true);
  const [isSettingsRetrying, setIsSettingsRetrying] = useState(false);
  const [settingsError, setSettingsError] = useState(null);
  const [settingsNotice, setSettingsNotice] = useState('');

  const accountsReqIdRef = useRef(0);
  const settingsReqIdRef = useRef(0);
  const createAccountInFlightRef = useRef(false);
  const updateSettingsInFlightRef = useRef(false);

  const accountAlertRef = useRef(null);
  const settingsAlertRef = useRef(null);
  const startInputRef = useRef(null);
  const endInputRef = useRef(null);
  const reminderInputRef = useRef(null);

  const {
    register: registerAccount,
    handleSubmit: handleSubmitAccount,
    reset: resetAccountForm,
    setError: setAccountError,
    clearErrors: clearAccountErrors,
    setFocus: setAccountFocus,
    formState: { errors: accountErrors, isSubmitting: isCreatingAccount },
  } = useForm({
    defaultValues: {
      name: '',
      email: '',
      password: '',
    },
  });

  const {
    register: registerSettings,
    handleSubmit: handleSubmitSettings,
    reset: resetSettingsForm,
    getValues: getSettingsValues,
    setError: setSettingsErrorField,
    clearErrors: clearSettingsErrors,
    setFocus: setSettingsFocus,
    formState: { errors: settingsFormErrors, isSubmitting: isSavingSettings },
  } = useForm({
    defaultValues: {
      openingStart: '08:00',
      openingEnd: '20:00',
      reminderHoursBefore: '24',
    },
  });

  const loadAccounts = useCallback(async ({ isRetry = false, signal } = {}) => {
    const reqId = ++accountsReqIdRef.current;
    setAccountsError(null);
    setIsAccountsLoading(true);
    setIsAccountsRetrying(isRetry);

    try {
      const data = await listAdminAccountsApi({ signal });
      if (reqId !== accountsReqIdRef.current) return;
      setAccounts(Array.isArray(data?.accounts) ? data.accounts : []);
    } catch (err) {
      if (err?.name === 'AbortError' || reqId !== accountsReqIdRef.current) return;
      setAccountsError(err instanceof ApiError ? err.message : NETWORK_ERROR_MESSAGE);
    } finally {
      if (reqId === accountsReqIdRef.current) {
        setIsAccountsLoading(false);
        setIsAccountsRetrying(false);
      }
    }
  }, []);

  const loadSettings = useCallback(
    async ({ isRetry = false, signal } = {}) => {
      const reqId = ++settingsReqIdRef.current;
      setSettingsError(null);
      setIsSettingsLoading(true);
      setIsSettingsRetrying(isRetry);

      try {
        const data = await getAdminSettingsApi({ signal });
        if (reqId !== settingsReqIdRef.current) return;
        const loaded = data?.settings || null;
        setSettings(loaded);
        if (loaded) {
          resetSettingsForm({
            openingStart: loaded.openingHours?.start || '08:00',
            openingEnd: loaded.openingHours?.end || '20:00',
            reminderHoursBefore: String(loaded.reminderHoursBefore ?? 24),
          });
        }
      } catch (err) {
        if (err?.name === 'AbortError' || reqId !== settingsReqIdRef.current) return;
        setSettingsError(err instanceof ApiError ? err.message : NETWORK_ERROR_MESSAGE);
      } finally {
        if (reqId === settingsReqIdRef.current) {
          setIsSettingsLoading(false);
          setIsSettingsRetrying(false);
        }
      }
    },
    [resetSettingsForm],
  );

  useEffect(() => {
    const controller = new AbortController();
    loadAccounts({ isRetry: false, signal: controller.signal });
    loadSettings({ isRetry: false, signal: controller.signal });
    return () => controller.abort();
  }, [loadAccounts, loadSettings]);

  const onCreateAdminAccount = async (values) => {
    if (createAccountInFlightRef.current) return;
    createAccountInFlightRef.current = true;
    clearAccountErrors('root.server');
    setAccountNotice('');

    try {
      const data = await createAdminAccountApi({
        name: values.name.trim(),
        email: values.email.trim(),
        password: values.password,
      });
      const created = data?.account;
      if (created) {
        setAccounts((prev) => [...prev, created]);
        resetAccountForm({ name: '', email: '', password: '' });
        setAccountNotice(`Đã tạo tài khoản Admin mới cho ${created.name} (${created.email}).`);
      }
    } catch (err) {
      if (err instanceof ApiError) {
        let firstField = null;
        const extra = [];
        Object.entries(err.fields || {}).forEach(([field, msg]) => {
          if (ACCOUNT_FIELDS.has(field)) {
            setAccountError(field, { type: 'server', message: msg });
            if (!firstField) firstField = field;
          } else if (msg) {
            extra.push(msg);
          }
        });
        setAccountError('root.server', {
          type: 'server',
          message: [err.message, ...extra].filter(Boolean).join(' '),
        });
        if (firstField) {
          setAccountFocus(firstField);
        } else {
          setTimeout(() => accountAlertRef.current?.focus(), 0);
        }
      } else {
        setAccountError('root.server', { type: 'network', message: NETWORK_ERROR_MESSAGE });
        setTimeout(() => accountAlertRef.current?.focus(), 0);
      }
    } finally {
      createAccountInFlightRef.current = false;
    }
  };

  const onSaveSystemSettings = async () => {
    if (updateSettingsInFlightRef.current) return;
    clearSettingsErrors();
    setSettingsNotice('');

    const values = getSettingsValues();
    const hoursErrors = validateOpeningHoursPair(
      values.openingStart,
      values.openingEnd,
      startInputRef.current?.validity?.badInput === true,
      endInputRef.current?.validity?.badInput === true,
    );
    const reminderCheck = validateReminderHours(
      values.reminderHoursBefore,
      reminderInputRef.current?.validity?.badInput === true,
    );

    const manualErrors = { ...hoursErrors };
    if (reminderCheck !== true) {
      manualErrors.reminderHoursBefore = reminderCheck;
    }

    const manualEntries = Object.entries(manualErrors);
    if (manualEntries.length > 0) {
      manualEntries.forEach(([field, msg]) => {
        setSettingsErrorField(field, { type: 'manual', message: msg });
      });
      setSettingsFocus(manualEntries[0][0]);
      return;
    }

    updateSettingsInFlightRef.current = true;
    try {
      const data = await updateAdminSettingsApi({
        openingHours: {
          start: values.openingStart.trim(),
          end: values.openingEnd.trim(),
        },
        reminderHoursBefore: Number(String(values.reminderHoursBefore).trim()),
      });
      if (data?.settings) {
        setSettings(data.settings);
        setSettingsNotice(
          `Đã cập nhật giờ mở cửa ${data.settings.openingHours.start}–${data.settings.openingHours.end} và thời gian nhắc lịch trước ${data.settings.reminderHoursBefore} giờ.`,
        );
      }
    } catch (err) {
      if (err instanceof ApiError) {
        let firstField = null;
        const extra = [];
        Object.entries(err.fields || {}).forEach(([field, msg]) => {
          if (field === 'openingHours') {
            setSettingsErrorField('openingEnd', { type: 'server', message: msg });
            if (!firstField) firstField = 'openingEnd';
          } else if (field === 'reminderHoursBefore') {
            setSettingsErrorField('reminderHoursBefore', { type: 'server', message: msg });
            if (!firstField) firstField = 'reminderHoursBefore';
          } else if (msg) {
            extra.push(msg);
          }
        });
        setSettingsErrorField('root.server', {
          type: 'server',
          message: [err.message, ...extra].filter(Boolean).join(' '),
        });
        if (firstField) {
          setSettingsFocus(firstField);
        } else {
          setTimeout(() => settingsAlertRef.current?.focus(), 0);
        }
      } else {
        setSettingsErrorField('root.server', { type: 'network', message: NETWORK_ERROR_MESSAGE });
        setTimeout(() => settingsAlertRef.current?.focus(), 0);
      }
    } finally {
      updateSettingsInFlightRef.current = false;
    }
  };

  const openingStartField = registerSettings('openingStart');
  const openingEndField = registerSettings('openingEnd');
  const reminderField = registerSettings('reminderHoursBefore');

  return (
    <div className="chat-page">
      <header className="surface stack chat-page-header">
        <p className="eyebrow">QUẢN TRỊ HỆ THỐNG CẤP CAO (G11)</p>
        <h1 id="superadmin-title">Tài khoản Admin &amp; Cấu hình hệ thống</h1>
        <p className="muted">
          Quản lý danh sách điều phối viên Admin, khởi tạo tài khoản Admin mới và cấu hình khung giờ
          mở cửa studio cùng thời gian nhắc lịch trước buổi chụp.
        </p>
      </header>

      <div className="superadmin-grid">
        <section className="surface stack" aria-labelledby="superadmin-accounts-title">
          <div className="panel-heading">
            <div className="stack" style={{ gap: '0.25rem' }}>
              <p className="eyebrow">NHÂN SỰ ĐIỀU PHỐI</p>
              <h2 id="superadmin-accounts-title">Danh sách tài khoản Admin</h2>
            </div>
            <span className="record-code">{accounts.length} tài khoản</span>
          </div>

          {accountNotice && (
            <p className="demo-announcement" role="status" aria-live="polite">
              {accountNotice}
            </p>
          )}

          {isAccountsLoading && (
            <Loading
              headingLevel={3}
              message={
                isAccountsRetrying
                  ? 'Đang thử lại danh sách tài khoản Admin…'
                  : 'Đang tải danh sách tài khoản Admin…'
              }
            />
          )}

          {!isAccountsLoading && accountsError && (
            <ErrorState
              headingLevel={3}
              message={accountsError}
              onRetry={() => loadAccounts({ isRetry: true })}
              isRetrying={isAccountsRetrying}
            />
          )}

          {!isAccountsLoading && !accountsError && accounts.length === 0 && (
            <EmptyState
              headingLevel={3}
              message="Hiện chưa có tài khoản Admin nào trong hệ thống. Hãy tạo tài khoản Admin đầu tiên ở biểu mẫu bên dưới."
            />
          )}

          {!isAccountsLoading && !accountsError && accounts.length > 0 && (
            <ul className="clash-resource-list" aria-label="Danh sách tài khoản Admin hiện có">
              {accounts.map((acc) => (
                <li key={acc.id} className="clash-resource-item">
                  <div className="clash-resource-header">
                    <strong>{acc.name}</strong>
                    <span className="status agreed">{acc.role}</span>
                  </div>
                  <p className="muted">
                    Email: <strong>{acc.email}</strong> · Ngày tạo: {formatDateVi(acc.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}

          <div className="stack chat-composer-form">
            <h3>Tạo tài khoản Admin mới</h3>
            <form
              className="stack"
              onSubmit={handleSubmitAccount(onCreateAdminAccount)}
              noValidate
            >
              {accountErrors.root?.server?.message && (
                <div ref={accountAlertRef} className="form-alert" role="alert" tabIndex={-1}>
                  <p>{accountErrors.root.server.message}</p>
                </div>
              )}

              <div className="form-field">
                <label htmlFor="admin-acc-name">
                  <strong>Tên hiển thị</strong>
                </label>
                <input
                  id="admin-acc-name"
                  type="text"
                  className="form-input"
                  placeholder="Ví dụ: Minh"
                  aria-invalid={Boolean(accountErrors.name)}
                  aria-describedby={accountErrors.name ? 'admin-acc-name-error' : undefined}
                  {...registerAccount('name', { validate: validateAdminName })}
                />
                {accountErrors.name?.message && (
                  <p id="admin-acc-name-error" className="field-error" role="alert">
                    {accountErrors.name.message}
                  </p>
                )}
              </div>

              <div className="form-field">
                <label htmlFor="admin-acc-email">
                  <strong>Email đăng nhập</strong>
                </label>
                <input
                  id="admin-acc-email"
                  type="email"
                  className="form-input"
                  placeholder="minh@gradstudio.test"
                  aria-invalid={Boolean(accountErrors.email)}
                  aria-describedby={accountErrors.email ? 'admin-acc-email-error' : undefined}
                  {...registerAccount('email', { validate: validateAdminEmail })}
                />
                {accountErrors.email?.message && (
                  <p id="admin-acc-email-error" className="field-error" role="alert">
                    {accountErrors.email.message}
                  </p>
                )}
              </div>

              <div className="form-field">
                <label htmlFor="admin-acc-password">
                  <strong>Mật khẩu khởi tạo</strong>
                </label>
                <input
                  id="admin-acc-password"
                  type="password"
                  className="form-input"
                  placeholder="Tối thiểu 6 ký tự"
                  aria-invalid={Boolean(accountErrors.password)}
                  aria-describedby={
                    accountErrors.password ? 'admin-acc-password-error' : undefined
                  }
                  {...registerAccount('password', { validate: validateAdminPassword })}
                />
                {accountErrors.password?.message && (
                  <p id="admin-acc-password-error" className="field-error" role="alert">
                    {accountErrors.password.message}
                  </p>
                )}
              </div>

              <div className="chat-form-actions">
                <button className="button" type="submit" disabled={isCreatingAccount}>
                  {isCreatingAccount ? 'Đang tạo tài khoản…' : 'Tạo tài khoản Admin'}
                </button>
              </div>
            </form>
          </div>
        </section>

        <section className="surface stack" aria-labelledby="superadmin-settings-title">
          <div className="panel-heading">
            <div className="stack" style={{ gap: '0.25rem' }}>
              <p className="eyebrow">THÔNG SỐ VẬN HÀNH STUDIO</p>
              <h2 id="superadmin-settings-title">Cấu hình hệ thống</h2>
            </div>
            {settings && (
              <span className="status agreed">
                Mở cửa {settings.openingHours?.start}–{settings.openingHours?.end}
              </span>
            )}
          </div>

          {settingsNotice && (
            <p className="demo-announcement" role="status" aria-live="polite">
              {settingsNotice}
            </p>
          )}

          {isSettingsLoading && (
            <Loading
              headingLevel={3}
              message={
                isSettingsRetrying
                  ? 'Đang thử lại cấu hình hệ thống…'
                  : 'Đang tải cấu hình hệ thống…'
              }
            />
          )}

          {!isSettingsLoading && settingsError && (
            <ErrorState
              headingLevel={3}
              message={settingsError}
              onRetry={() => loadSettings({ isRetry: true })}
              isRetrying={isSettingsRetrying}
            />
          )}

          {!isSettingsLoading && !settingsError && !settings && (
            <EmptyState
              headingLevel={3}
              message="Hiện chưa có cấu hình hệ thống nào được trả về từ máy chủ."
            />
          )}

          {!isSettingsLoading && !settingsError && settings && (
            <>
              <dl className="facts">
                <div className="fact">
                  <dt>Giờ mở cửa hiện tại</dt>
                  <dd>
                    {settings.openingHours?.start}–{settings.openingHours?.end}
                  </dd>
                </div>
                <div className="fact">
                  <dt>Nhắc lịch trước buổi chụp</dt>
                  <dd>{settings.reminderHoursBefore} giờ</dd>
                </div>
              </dl>

              <p className="muted">
                Khi thay đổi số giờ nhắc lịch trước buổi chụp, hệ thống tự động tính lại thời điểm{' '}
                <strong>remindAt</strong> cho toàn bộ nhắc lịch đang ở trạng thái chờ gửi (pending).
              </p>

              <form
                className="stack chat-composer-form"
                onSubmit={handleSubmitSettings(onSaveSystemSettings)}
                noValidate
              >
                {settingsFormErrors.root?.server?.message && (
                  <div ref={settingsAlertRef} className="form-alert" role="alert" tabIndex={-1}>
                    <p>{settingsFormErrors.root.server.message}</p>
                  </div>
                )}

                <fieldset className="chat-fieldset">
                  <legend className="chat-legend">Khung giờ mở cửa Studio</legend>
                  <div className="chat-date-time-grid">
                    <div className="form-field">
                      <label htmlFor="settings-opening-start">
                        <strong>Giờ mở cửa</strong>
                      </label>
                      <input
                        id="settings-opening-start"
                        type="time"
                        className="form-input"
                        {...openingStartField}
                        ref={(node) => {
                          startInputRef.current = node;
                          openingStartField.ref(node);
                        }}
                        aria-invalid={Boolean(settingsFormErrors.openingStart)}
                        aria-describedby={
                          settingsFormErrors.openingStart
                            ? 'settings-opening-start-error'
                            : undefined
                        }
                      />
                      {settingsFormErrors.openingStart?.message && (
                        <p
                          id="settings-opening-start-error"
                          className="field-error"
                          role="alert"
                        >
                          {settingsFormErrors.openingStart.message}
                        </p>
                      )}
                    </div>

                    <div className="form-field">
                      <label htmlFor="settings-opening-end">
                        <strong>Giờ đóng cửa</strong>
                      </label>
                      <input
                        id="settings-opening-end"
                        type="time"
                        className="form-input"
                        {...openingEndField}
                        ref={(node) => {
                          endInputRef.current = node;
                          openingEndField.ref(node);
                        }}
                        aria-invalid={Boolean(settingsFormErrors.openingEnd)}
                        aria-describedby={
                          settingsFormErrors.openingEnd ? 'settings-opening-end-error' : undefined
                        }
                      />
                      {settingsFormErrors.openingEnd?.message && (
                        <p id="settings-opening-end-error" className="field-error" role="alert">
                          {settingsFormErrors.openingEnd.message}
                        </p>
                      )}
                    </div>
                  </div>
                </fieldset>

                <div className="form-field">
                  <label htmlFor="settings-reminder-hours">
                    <strong>Thời gian nhắc lịch trước buổi chụp (1–168 giờ)</strong>
                  </label>
                  <input
                    id="settings-reminder-hours"
                    type="number"
                    min={1}
                    max={168}
                    step={1}
                    className="form-input"
                    {...reminderField}
                    ref={(node) => {
                      reminderInputRef.current = node;
                      reminderField.ref(node);
                    }}
                    aria-invalid={Boolean(settingsFormErrors.reminderHoursBefore)}
                    aria-describedby={
                      settingsFormErrors.reminderHoursBefore
                        ? 'settings-reminder-hours-error'
                        : undefined
                    }
                  />
                  {settingsFormErrors.reminderHoursBefore?.message && (
                    <p id="settings-reminder-hours-error" className="field-error" role="alert">
                      {settingsFormErrors.reminderHoursBefore.message}
                    </p>
                  )}
                </div>

                <div className="chat-form-actions">
                  <button className="button" type="submit" disabled={isSavingSettings}>
                    {isSavingSettings ? 'Đang lưu cấu hình…' : 'Lưu cấu hình hệ thống'}
                  </button>
                </div>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
