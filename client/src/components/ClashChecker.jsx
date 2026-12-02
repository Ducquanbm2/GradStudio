import { useCallback, useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { ApiError } from '../api/client.js';
import { checkScheduleClashApi, getScheduleResourcesApi } from '../api/schedule.js';
import { EmptyState, ErrorState, Loading } from './StateViews.jsx';
import { formatDateVi } from '../utils/formatters.js';
import { isValidCalendarDate } from '../utils/chatValidation.js';
import {
  buildSchedulePayload,
  validateScheduleDate,
  validateSchedulePayload,
} from '../utils/scheduleValidation.js';

const NETWORK_ERROR_MESSAGE = 'Không thể kết nối máy chủ. Vui lòng thử lại.';
const SCHEDULE_FIELDS = new Set([
  'date',
  'makeupStart',
  'makeupEnd',
  'makeupStaffId',
  'shootStart',
  'shootEnd',
  'photographerId',
  'roomId',
  'note',
]);

export default function ClashChecker({
  idPrefix = 'clash',
  title = 'Kiểm tra trùng lịch & Đề xuất khung giờ',
  eyebrow = 'ĐIỀU PHỐI TÀI NGUYÊN (G5)',
  headingLevel = 2,
  initialValues,
  resetKey = '',
  excludeBookingId = null,
  showNoteField = true,
  submitLabel = 'Gửi đề xuất khung giờ vào hội thoại',
  submittingLabel = 'Đang gửi đề xuất…',
  submitDisabledReason = '',
  onSubmitSchedule,
}) {
  const HeadingTag = headingLevel === 3 ? 'h3' : 'h2';

  const [resourcesData, setResourcesData] = useState(null);
  const [isResourcesLoading, setIsResourcesLoading] = useState(false);
  const [isResourcesRetrying, setIsResourcesRetrying] = useState(false);
  const [resourcesError, setResourcesError] = useState(null);

  const [clashResult, setClashResult] = useState(null);
  const [isCheckingClash, setIsCheckingClash] = useState(false);
  const [slotAppliedNotice, setSlotAppliedNotice] = useState('');

  const resourcesReqIdRef = useRef(0);
  const inFlightActionRef = useRef(false);
  const alertRef = useRef(null);
  const dateInputRef = useRef(null);
  const makeupStartRef = useRef(null);
  const makeupEndRef = useRef(null);
  const shootStartRef = useRef(null);
  const shootEndRef = useRef(null);

  const {
    register,
    watch,
    reset,
    getValues,
    setValue,
    setError,
    clearErrors,
    setFocus,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      date: initialValues?.date || '2026-10-24',
      includeMakeup: Boolean(initialValues?.includeMakeup),
      makeupStaffId: initialValues?.makeupStaffId || '',
      makeupStart: initialValues?.makeupStart || '08:00',
      makeupEnd: initialValues?.makeupEnd || '09:00',
      photographerId: initialValues?.photographerId || '',
      roomId: initialValues?.roomId || '',
      shootStart: initialValues?.shootStart || '09:00',
      shootEnd: initialValues?.shootEnd || '11:00',
      note: initialValues?.note || '',
    },
  });

  useEffect(() => {
    reset({
      date: initialValues?.date || '2026-10-24',
      includeMakeup: Boolean(initialValues?.includeMakeup),
      makeupStaffId: initialValues?.makeupStaffId || '',
      makeupStart: initialValues?.makeupStart || '08:00',
      makeupEnd: initialValues?.makeupEnd || '09:00',
      photographerId: initialValues?.photographerId || '',
      roomId: initialValues?.roomId || '',
      shootStart: initialValues?.shootStart || '09:00',
      shootEnd: initialValues?.shootEnd || '11:00',
      note: initialValues?.note || '',
    });
    setClashResult(null);
    setSlotAppliedNotice('');
    clearErrors();
  }, [resetKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const watchedDate = watch('date');
  const includeMakeup = watch('includeMakeup');

  const staffList = Array.isArray(resourcesData?.staff) ? resourcesData.staff : [];
  const makeupStaffOptions = staffList.filter((s) => s.specialty === 'Make-up');
  const photographerOptions = staffList.filter((s) => s.specialty === 'Chụp ảnh');
  const roomOptions = Array.isArray(resourcesData?.rooms) ? resourcesData.rooms : [];
  const openingHours = resourcesData?.openingHours || null;

  useEffect(() => {
    if (makeupStaffOptions.length > 0) {
      const currentMakeupStaff = getValues('makeupStaffId');
      if (!currentMakeupStaff || !makeupStaffOptions.some((s) => s.id === currentMakeupStaff)) {
        setValue('makeupStaffId', makeupStaffOptions[0].id, { shouldValidate: false });
      }
    }
    if (photographerOptions.length > 0) {
      const currentPhoto = getValues('photographerId');
      if (!currentPhoto || !photographerOptions.some((s) => s.id === currentPhoto)) {
        setValue('photographerId', photographerOptions[0].id, { shouldValidate: false });
      }
    }
    if (roomOptions.length > 0) {
      const currentRoom = getValues('roomId');
      if (!currentRoom || !roomOptions.some((r) => r.id === currentRoom)) {
        setValue('roomId', roomOptions[0].id, { shouldValidate: false });
      }
    }
  }, [makeupStaffOptions, photographerOptions, roomOptions, getValues, setValue]);

  const loadResources = useCallback(async (targetDate, { isRetry = false, signal } = {}) => {
    const trimmed = typeof targetDate === 'string' ? targetDate.trim() : '';
    if (!isValidCalendarDate(trimmed)) {
      setResourcesData(null);
      setResourcesError(null);
      setIsResourcesLoading(false);
      setIsResourcesRetrying(false);
      return;
    }

    const reqId = ++resourcesReqIdRef.current;
    setResourcesError(null);
    setIsResourcesLoading(true);
    setIsResourcesRetrying(isRetry);

    try {
      const data = await getScheduleResourcesApi(trimmed, { signal });
      if (reqId !== resourcesReqIdRef.current) return;
      setResourcesData(data || null);
    } catch (err) {
      if (err?.name === 'AbortError' || reqId !== resourcesReqIdRef.current) return;
      setResourcesError(err instanceof ApiError ? err.message : NETWORK_ERROR_MESSAGE);
    } finally {
      if (reqId === resourcesReqIdRef.current) {
        setIsResourcesLoading(false);
        setIsResourcesRetrying(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadResources(watchedDate, { isRetry: false, signal: controller.signal });
    return () => controller.abort();
  }, [watchedDate, loadResources]);

  const applyClientValidation = () => {
    clearErrors();
    const values = getValues();
    const validationErrors = validateSchedulePayload(
      {
        ...values,
        dateBadInput: dateInputRef.current?.validity?.badInput === true,
        makeupStartBadInput: makeupStartRef.current?.validity?.badInput === true,
        makeupEndBadInput: makeupEndRef.current?.validity?.badInput === true,
        shootStartBadInput: shootStartRef.current?.validity?.badInput === true,
        shootEndBadInput: shootEndRef.current?.validity?.badInput === true,
      },
      openingHours,
    );

    const fieldEntries = Object.entries(validationErrors);
    if (fieldEntries.length > 0) {
      fieldEntries.forEach(([field, message]) => {
        setError(field, { type: 'manual', message });
      });
      setFocus(fieldEntries[0][0]);
      return null;
    }
    return values;
  };

  const mapServerErrorToForm = (err) => {
    if (err instanceof ApiError) {
      let firstField = null;
      const extra = [];
      Object.entries(err.fields || {}).forEach(([field, msg]) => {
        if (SCHEDULE_FIELDS.has(field)) {
          setError(field, { type: 'server', message: msg });
          if (!firstField) firstField = field;
        } else if (msg) {
          extra.push(msg);
        }
      });
      setError('root.server', {
        type: 'server',
        message: [err.message, ...extra].filter(Boolean).join(' '),
      });
      if (firstField) {
        setFocus(firstField);
      } else {
        setTimeout(() => alertRef.current?.focus(), 0);
      }
      return;
    }
    setError('root.server', { type: 'network', message: NETWORK_ERROR_MESSAGE });
    setTimeout(() => alertRef.current?.focus(), 0);
  };

  const handleRunClashCheck = async () => {
    if (inFlightActionRef.current || isSubmitting) return;
    setSlotAppliedNotice('');
    const validValues = applyClientValidation();
    if (!validValues) return;

    inFlightActionRef.current = true;
    setIsCheckingClash(true);
    try {
      const payload = buildSchedulePayload(validValues, {
        excludeBookingId,
        includeNote: false,
      });
      const data = await checkScheduleClashApi(payload);
      setClashResult(data);
    } catch (err) {
      mapServerErrorToForm(err);
    } finally {
      setIsCheckingClash(false);
      inFlightActionRef.current = false;
    }
  };

  const handleApplySuggestedSlot = (slot) => {
    setValue('date', slot.date, { shouldDirty: true, shouldTouch: true });
    if (slot.makeupStart && slot.makeupEnd) {
      setValue('includeMakeup', true, { shouldDirty: true });
      setValue('makeupStart', slot.makeupStart, { shouldDirty: true });
      setValue('makeupEnd', slot.makeupEnd, { shouldDirty: true });
    } else {
      setValue('includeMakeup', false, { shouldDirty: true });
    }
    setValue('shootStart', slot.shootStart, { shouldDirty: true });
    setValue('shootEnd', slot.shootEnd, { shouldDirty: true });
    clearErrors();
    setClashResult(null);
    setSlotAppliedNotice(`Đã điền khung giờ gợi ý: ${slot.label}. Bạn có thể kiểm tra lại hoặc gửi ngay.`);
  };

  const onFormSubmit = async () => {
    if (inFlightActionRef.current || typeof onSubmitSchedule !== 'function') return;
    setSlotAppliedNotice('');
    const validValues = applyClientValidation();
    if (!validValues) return;

    inFlightActionRef.current = true;
    try {
      const payload = buildSchedulePayload(validValues, {
        excludeBookingId: null,
        includeNote: showNoteField,
      });
      await onSubmitSchedule(payload);
    } catch (err) {
      mapServerErrorToForm(err);
    } finally {
      inFlightActionRef.current = false;
    }
  };

  const dateField = register('date', {
    validate: (val) => validateScheduleDate(val, dateInputRef.current?.validity?.badInput === true),
  });
  const makeupStartField = register('makeupStart');
  const makeupEndField = register('makeupEnd');
  const shootStartField = register('shootStart');
  const shootEndField = register('shootEnd');

  const noResourcesAvailable =
    !isResourcesLoading &&
    !resourcesError &&
    resourcesData &&
    (photographerOptions.length === 0 || roomOptions.length === 0);

  const effectiveSubmitDisabledReason =
    submitDisabledReason ||
    (noResourcesAvailable
      ? 'Hiện chưa có dữ liệu nhân sự chụp ảnh hoặc phòng studio khả dụng để lập lịch.'
      : '');

  return (
    <section className="surface stack clash-checker-panel" aria-labelledby={`${idPrefix}-title`}>
      <div className="panel-heading">
        <div className="stack" style={{ gap: '0.25rem' }}>
          <p className="eyebrow">{eyebrow}</p>
          <HeadingTag id={`${idPrefix}-title`}>{title}</HeadingTag>
        </div>
        {openingHours && (
          <span className="record-code">
            Giờ mở cửa: {openingHours.start}–{openingHours.end}
          </span>
        )}
      </div>

      <div className="stack clash-resources-box">
        <div className="panel-heading">
          <strong>
            Lịch nhân sự &amp; phòng ngày{' '}
            {isValidCalendarDate(watchedDate) ? formatDateVi(watchedDate) : 'đã chọn'}
          </strong>
        </div>

        {!isValidCalendarDate(watchedDate) && (
          <p className="muted">Nhập ngày chụp hợp lệ (YYYY-MM-DD) để xem lịch bận/trống của nhân sự và phòng.</p>
        )}

        {isValidCalendarDate(watchedDate) && isResourcesLoading && (
          <Loading
            headingLevel={4}
            message={
              isResourcesRetrying
                ? 'Đang thử lại lịch nhân sự và phòng…'
                : 'Đang tải lịch nhân sự và phòng…'
            }
          />
        )}

        {isValidCalendarDate(watchedDate) && !isResourcesLoading && resourcesError && (
          <ErrorState
            headingLevel={4}
            message={resourcesError}
            onRetry={() => loadResources(watchedDate, { isRetry: true })}
            isRetrying={isResourcesRetrying}
          />
        )}

        {isValidCalendarDate(watchedDate) &&
          !isResourcesLoading &&
          !resourcesError &&
          resourcesData &&
          staffList.length === 0 &&
          roomOptions.length === 0 && (
            <EmptyState
              headingLevel={4}
              message="Hiện chưa có nhân sự hoặc phòng studio nào được khai báo cho ngày này."
            />
          )}

        {isValidCalendarDate(watchedDate) &&
          !isResourcesLoading &&
          !resourcesError &&
          resourcesData &&
          (staffList.length > 0 || roomOptions.length > 0) && (
            <ul className="clash-resource-list" aria-label="Trạng thái lịch nhân sự và phòng">
              {staffList.map((member) => (
                <li key={member.id} className="clash-resource-item">
                  <div className="clash-resource-header">
                    <strong>
                      {member.name} ({member.specialty})
                    </strong>
                    <span className={member.busySlots.length === 0 ? 'status agreed' : 'status'}>
                      {member.busySlots.length === 0
                        ? 'Trống cả ngày'
                        : `${member.busySlots.length} khung giờ bận`}
                    </span>
                  </div>
                  {member.busySlots.length === 0 ? (
                    <p className="muted">
                      Trống toàn bộ trong giờ mở cửa ({openingHours?.start}–{openingHours?.end}).
                    </p>
                  ) : (
                    <ul className="clash-busy-list">
                      {member.busySlots.map((slot) => (
                        <li key={`${member.id}-${slot.start}-${slot.end}`}>
                          Bận <strong>{slot.start}–{slot.end}</strong> — {slot.reason}
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
              {roomOptions.map((room) => (
                <li key={room.id} className="clash-resource-item">
                  <div className="clash-resource-header">
                    <strong>Phòng studio: {room.name}</strong>
                    <span className={room.busySlots.length === 0 ? 'status agreed' : 'status'}>
                      {room.busySlots.length === 0
                        ? 'Trống cả ngày'
                        : `${room.busySlots.length} khung giờ bận`}
                    </span>
                  </div>
                  {room.busySlots.length === 0 ? (
                    <p className="muted">
                      Trống toàn bộ trong giờ mở cửa ({openingHours?.start}–{openingHours?.end}).
                    </p>
                  ) : (
                    <ul className="clash-busy-list">
                      {room.busySlots.map((slot) => (
                        <li key={`${room.id}-${slot.start}-${slot.end}`}>
                          Bận <strong>{slot.start}–{slot.end}</strong> — {slot.reason}
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          )}
      </div>

      <form className="stack" onSubmit={handleSubmit(onFormSubmit)} noValidate>
        {errors.root?.server?.message && (
          <div ref={alertRef} className="form-alert" role="alert" tabIndex={-1}>
            <p>{errors.root.server.message}</p>
          </div>
        )}

        {slotAppliedNotice && (
          <p className="demo-announcement" role="status" aria-live="polite">
            {slotAppliedNotice}
          </p>
        )}

        <div className="chat-date-time-grid">
          <div className="form-field">
            <label htmlFor={`${idPrefix}-date`}>
              <strong>Ngày thực hiện</strong>
            </label>
            <input
              id={`${idPrefix}-date`}
              type="date"
              className="form-input"
              {...dateField}
              ref={(node) => {
                dateInputRef.current = node;
                dateField.ref(node);
              }}
              onChange={(e) => {
                dateField.onChange(e);
                setClashResult(null);
              }}
              aria-invalid={Boolean(errors.date)}
              aria-describedby={errors.date ? `${idPrefix}-date-error` : undefined}
            />
            {errors.date?.message && (
              <p id={`${idPrefix}-date-error`} className="field-error" role="alert">
                {errors.date.message}
              </p>
            )}
          </div>

          <div className="form-field">
            <label htmlFor={`${idPrefix}-room`}>
              <strong>Phòng studio</strong>
            </label>
            <select
              id={`${idPrefix}-room`}
              className="form-input"
              disabled={roomOptions.length === 0}
              aria-invalid={Boolean(errors.roomId)}
              aria-describedby={errors.roomId ? `${idPrefix}-room-error` : undefined}
              {...register('roomId')}
            >
              {roomOptions.length === 0 ? (
                <option value="">Chưa có phòng khả dụng</option>
              ) : (
                roomOptions.map((room) => (
                  <option key={room.id} value={room.id}>
                    {room.name}
                  </option>
                ))
              )}
            </select>
            {errors.roomId?.message && (
              <p id={`${idPrefix}-room-error`} className="field-error" role="alert">
                {errors.roomId.message}
              </p>
            )}
          </div>
        </div>

        <label className="chat-checkbox-option" htmlFor={`${idPrefix}-include-makeup`}>
          <input
            id={`${idPrefix}-include-makeup`}
            type="checkbox"
            {...register('includeMakeup')}
          />
          <span>
            <strong>Có đăng ký Make-up trước buổi chụp</strong>
          </span>
        </label>

        {includeMakeup && (
          <fieldset className="chat-fieldset">
            <legend className="chat-legend">Phân công Make-up</legend>
            <div className="form-field">
              <label htmlFor={`${idPrefix}-makeup-staff`}>
                <strong>Nhân sự Make-up</strong>
              </label>
              <select
                id={`${idPrefix}-makeup-staff`}
                className="form-input"
                disabled={makeupStaffOptions.length === 0}
                aria-invalid={Boolean(errors.makeupStaffId)}
                aria-describedby={
                  errors.makeupStaffId ? `${idPrefix}-makeup-staff-error` : undefined
                }
                {...register('makeupStaffId')}
              >
                {makeupStaffOptions.length === 0 ? (
                  <option value="">Chưa có nhân sự make-up</option>
                ) : (
                  makeupStaffOptions.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.specialty})
                    </option>
                  ))
                )}
              </select>
              {errors.makeupStaffId?.message && (
                <p id={`${idPrefix}-makeup-staff-error`} className="field-error" role="alert">
                  {errors.makeupStaffId.message}
                </p>
              )}
            </div>

            <div className="chat-date-time-grid">
              <div className="form-field">
                <label htmlFor={`${idPrefix}-makeup-start`}>
                  <strong>Giờ bắt đầu Make-up</strong>
                </label>
                <input
                  id={`${idPrefix}-makeup-start`}
                  type="time"
                  className="form-input"
                  {...makeupStartField}
                  ref={(node) => {
                    makeupStartRef.current = node;
                    makeupStartField.ref(node);
                  }}
                  aria-invalid={Boolean(errors.makeupStart)}
                  aria-describedby={
                    errors.makeupStart ? `${idPrefix}-makeup-start-error` : undefined
                  }
                />
                {errors.makeupStart?.message && (
                  <p id={`${idPrefix}-makeup-start-error`} className="field-error" role="alert">
                    {errors.makeupStart.message}
                  </p>
                )}
              </div>

              <div className="form-field">
                <label htmlFor={`${idPrefix}-makeup-end`}>
                  <strong>Giờ kết thúc Make-up</strong>
                </label>
                <input
                  id={`${idPrefix}-makeup-end`}
                  type="time"
                  className="form-input"
                  {...makeupEndField}
                  ref={(node) => {
                    makeupEndRef.current = node;
                    makeupEndField.ref(node);
                  }}
                  aria-invalid={Boolean(errors.makeupEnd)}
                  aria-describedby={errors.makeupEnd ? `${idPrefix}-makeup-end-error` : undefined}
                />
                {errors.makeupEnd?.message && (
                  <p id={`${idPrefix}-makeup-end-error`} className="field-error" role="alert">
                    {errors.makeupEnd.message}
                  </p>
                )}
              </div>
            </div>
          </fieldset>
        )}

        <fieldset className="chat-fieldset">
          <legend className="chat-legend">Phân công Chụp ảnh</legend>
          <div className="form-field">
            <label htmlFor={`${idPrefix}-photographer`}>
              <strong>Thợ chụp ảnh</strong>
            </label>
            <select
              id={`${idPrefix}-photographer`}
              className="form-input"
              disabled={photographerOptions.length === 0}
              aria-invalid={Boolean(errors.photographerId)}
              aria-describedby={
                errors.photographerId ? `${idPrefix}-photographer-error` : undefined
              }
              {...register('photographerId')}
            >
              {photographerOptions.length === 0 ? (
                <option value="">Chưa có thợ chụp khả dụng</option>
              ) : (
                photographerOptions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.specialty})
                  </option>
                ))
              )}
            </select>
            {errors.photographerId?.message && (
              <p id={`${idPrefix}-photographer-error`} className="field-error" role="alert">
                {errors.photographerId.message}
              </p>
            )}
          </div>

          <div className="chat-date-time-grid">
            <div className="form-field">
              <label htmlFor={`${idPrefix}-shoot-start`}>
                <strong>Giờ bắt đầu chụp</strong>
              </label>
              <input
                id={`${idPrefix}-shoot-start`}
                type="time"
                className="form-input"
                {...shootStartField}
                ref={(node) => {
                  shootStartRef.current = node;
                  shootStartField.ref(node);
                }}
                aria-invalid={Boolean(errors.shootStart)}
                aria-describedby={errors.shootStart ? `${idPrefix}-shoot-start-error` : undefined}
              />
              {errors.shootStart?.message && (
                <p id={`${idPrefix}-shoot-start-error`} className="field-error" role="alert">
                  {errors.shootStart.message}
                </p>
              )}
            </div>

            <div className="form-field">
              <label htmlFor={`${idPrefix}-shoot-end`}>
                <strong>Giờ kết thúc chụp</strong>
              </label>
              <input
                id={`${idPrefix}-shoot-end`}
                type="time"
                className="form-input"
                {...shootEndField}
                ref={(node) => {
                  shootEndRef.current = node;
                  shootEndField.ref(node);
                }}
                aria-invalid={Boolean(errors.shootEnd)}
                aria-describedby={errors.shootEnd ? `${idPrefix}-shoot-end-error` : undefined}
              />
              {errors.shootEnd?.message && (
                <p id={`${idPrefix}-shoot-end-error`} className="field-error" role="alert">
                  {errors.shootEnd.message}
                </p>
              )}
            </div>
          </div>
        </fieldset>

        {showNoteField && (
          <div className="form-field">
            <label htmlFor={`${idPrefix}-note`}>
              <strong>Ghi chú đề xuất gửi khách (không bắt buộc)</strong>
            </label>
            <textarea
              id={`${idPrefix}-note`}
              className="form-input chat-textarea"
              rows={2}
              placeholder="Ví dụ: Make-up 13:00–14:00 với Mai, chụp 14:00–16:00 với Tuấn tại Phòng B. Lịch chỉ được giữ sau khi thanh toán cọc 30% thành công."
              aria-invalid={Boolean(errors.note)}
              aria-describedby={errors.note ? `${idPrefix}-note-error` : undefined}
              {...register('note')}
            />
            {errors.note?.message && (
              <p id={`${idPrefix}-note-error`} className="field-error" role="alert">
                {errors.note.message}
              </p>
            )}
          </div>
        )}

        {clashResult && (
          <div
            className={`clash-result-card ${clashResult.hasClash ? 'is-clash' : 'is-clear'}`}
            role="status"
            aria-live="polite"
          >
            <p className="clash-result-heading">
              <strong>
                {clashResult.hasClash
                  ? 'Kết quả kiểm tra: PHÁT HIỆN TRÙNG LỊCH'
                  : 'Kết quả kiểm tra: KHÔNG TRÙNG LỊCH'}
              </strong>
            </p>
            <p>{clashResult.summary}</p>

            {Array.isArray(clashResult.conflicts) && clashResult.conflicts.length > 0 && (
              <div className="stack" style={{ gap: '0.5rem' }}>
                <strong>Chi tiết tài nguyên bị trùng:</strong>
                <ul className="clash-busy-list">
                  {clashResult.conflicts.map((conflict, idx) => (
                    <li key={`${conflict.resourceId}-${conflict.busyStart}-${idx}`}>
                      {conflict.reason}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {Array.isArray(clashResult.suggestedSlots) && clashResult.suggestedSlots.length > 0 && (
              <div className="stack" style={{ gap: '0.5rem' }}>
                <strong>Gợi ý khung giờ trống thay thế trong ngày:</strong>
                <ul className="clash-suggestion-list">
                  {clashResult.suggestedSlots.map((slot, idx) => (
                    <li
                      key={`${slot.date}-${slot.shootStart}-${idx}`}
                      className="clash-suggestion-item"
                    >
                      <span>{slot.label}</span>
                      <button
                        type="button"
                        className="button button-secondary"
                        onClick={() => handleApplySuggestedSlot(slot)}
                      >
                        Chọn khung giờ gợi ý
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {effectiveSubmitDisabledReason && (
          <div className="chat-info-box" role="status">
            <p>{effectiveSubmitDisabledReason}</p>
          </div>
        )}

        <div className="chat-form-actions">
          <button
            type="button"
            className="button button-secondary"
            disabled={isCheckingClash || isSubmitting || noResourcesAvailable}
            onClick={handleRunClashCheck}
          >
            {isCheckingClash ? 'Đang kiểm tra lịch…' : 'Kiểm tra trùng lịch'}
          </button>

          {typeof onSubmitSchedule === 'function' && (
            <button
              type="submit"
              className="button"
              disabled={isSubmitting || isCheckingClash || Boolean(effectiveSubmitDisabledReason)}
            >
              {isSubmitting ? submittingLabel : submitLabel}
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
