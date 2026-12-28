import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { useController, useForm } from 'react-hook-form';
import { applyApiErrorToForm } from '../api/client.js';
import PaymentAction from '../components/PaymentAction.jsx';
import ProtectedImage from '../components/ProtectedImage.jsx';
import { EmptyState, ErrorState, Loading } from '../components/StateViews.jsx';
import { useBookingGallery } from '../hooks/useBookingGallery.js';
import {
  canReceiveBookingGallery,
  getReceiveBlockedReason,
  isSafeHttpUrl,
  validatePhotoSelection,
} from '../utils/bookingRules.js';
import { formatCurrencyVnd, formatDateTimeVi, formatDateVi } from '../utils/formatters.js';

const SUPPORTED_SELECTION_FIELDS = new Set(['selectedPhotoIds']);

function PreviewPhotoTile({
  preview,
  bookingId,
  checked,
  disabled,
  onToggle,
  inputRef,
  ariaDescribedBy,
}) {
  const checkboxId = `preview-select-${preview.id}`;

  return (
    <li
      className={`surface stack gap-3 ${
        checked ? 'border-[var(--fresh-blue)] bg-[var(--blue-light)]' : ''
      }`}
    >
      <figure className="stack gap-2">
        <ProtectedImage
          className="studio-photo"
          src={preview.imageUrl}
          alt={`Ảnh preview ${preview.fileName} của booking ${bookingId}`}
          fallbackMessage={`Không thể tải ảnh preview ${preview.fileName}.`}
        />
        <figcaption className="stack gap-1">
          <strong className="[overflow-wrap:anywhere]">{preview.fileName}</strong>
          <span className="muted">
            {new Intl.NumberFormat('vi-VN').format(preview.size)} byte ·{' '}
            <time dateTime={preview.uploadedAt}>{formatDateTimeVi(preview.uploadedAt)}</time>
          </span>
        </figcaption>
      </figure>

      <label
        htmlFor={checkboxId}
        className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-solid border-[var(--neutral-line)] bg-white px-3 py-2 font-semibold"
      >
        <input
          ref={inputRef}
          id={checkboxId}
          type="checkbox"
          value={preview.id}
          checked={checked}
          disabled={disabled}
          aria-describedby={ariaDescribedBy}
          className="h-5 w-5 shrink-0"
          onChange={(event) => onToggle(preview.id, event.target.checked)}
        />
        <span>Chọn ảnh này ({preview.id})</span>
      </label>
    </li>
  );
}

export default function BookingGallery() {
  const { id: bookingId } = useParams();
  const location = useLocation();
  const receiveReasonId = useId();
  const selectionErrorRef = useRef(null);
  const firstCheckboxRef = useRef(null);
  const [limitNotice, setLimitNotice] = useState(null);

  const {
    validId,
    bookingState,
    galleryState,
    paymentsState,
    mutationState,
    retryBooking,
    retryGallery,
    revalidateAll,
    saveSelection,
    receivePhotos,
  } = useBookingGallery(bookingId);

  const {
    control,
    handleSubmit,
    reset,
    setError,
    clearErrors,
    formState: { errors, isDirty, isSubmitting },
  } = useForm({
    defaultValues: { selectedPhotoIds: [] },
  });

  const { field: selectionField } = useController({
    name: 'selectedPhotoIds',
    control,
  });

  const rawServerSelection = galleryState.data?.selectedPhotoIds;
  const serverSelectionJson = Array.isArray(rawServerSelection)
    ? JSON.stringify(rawServerSelection)
    : null;
  const serverSelection = useMemo(
    () => (serverSelectionJson ? JSON.parse(serverSelectionJson) : null),
    [serverSelectionJson],
  );

  useEffect(() => {
    setLimitNotice(null);
    clearErrors();
    reset({ selectedPhotoIds: [] });
  }, [bookingId, clearErrors, reset]);

  useEffect(() => {
    if (!serverSelection) return;
    if (isDirty) return;
    reset({ selectedPhotoIds: serverSelection });
  }, [serverSelection, isDirty, reset]);

  const gallery = galleryState.data;
  const booking = bookingState.data;
  const effectiveBooking = booking
    ? {
        ...booking,
        status: gallery?.status ?? booking.status,
        paymentStatus: gallery?.paymentStatus ?? booking.paymentStatus,
        finalLink: gallery?.finalLink !== undefined ? gallery.finalLink : booking.finalLink,
      }
    : null;

  const previews = Array.isArray(gallery?.previews) ? gallery.previews : [];
  const editedPhotosLimit =
    Number.isInteger(gallery?.editedPhotosLimit) && gallery.editedPhotosLimit > 0
      ? gallery.editedPhotosLimit
      : 30;
  const selectedIds = Array.isArray(selectionField.value) ? selectionField.value : [];
  const selectedSet = new Set(selectedIds);

  const isSavingSelection = mutationState.activeType === 'selection' || isSubmitting;
  const isReceiving = mutationState.activeType === 'receive';
  const isMutating = mutationState.activeType !== null || isSubmitting;

  const finalLink = gallery?.finalLink ?? effectiveBooking?.finalLink ?? null;
  const hasValidFinalLink = isSafeHttpUrl(finalLink);
  const canReceive = canReceiveBookingGallery(effectiveBooking, gallery);
  const receiveBlockedReason = getReceiveBlockedReason(effectiveBooking, gallery);
  const paymentNotice = location.state?.paymentNotice || null;

  const handleTogglePhoto = (photoId, shouldCheck) => {
    if (isMutating) return;
    clearErrors(['selectedPhotoIds', 'root.server']);

    if (!shouldCheck) {
      setLimitNotice(null);
      selectionField.onChange(selectedIds.filter((id) => id !== photoId));
      return;
    }

    if (selectedSet.has(photoId)) return;

    if (selectedIds.length >= editedPhotosLimit) {
      setLimitNotice(`Chỉ được chọn tối đa ${editedPhotosLimit} ảnh.`);
      return;
    }

    setLimitNotice(null);
    selectionField.onChange([...selectedIds, photoId]);
  };

  const onSubmitSelection = async (values) => {
    if (mutationState.activeType !== null) return;
    clearErrors(['selectedPhotoIds', 'root.server']);
    setLimitNotice(null);

    const validation = validatePhotoSelection(values.selectedPhotoIds, previews, editedPhotosLimit);

    if (!validation.valid) {
      setError('selectedPhotoIds', { type: 'manual', message: validation.message });
      if (firstCheckboxRef.current) {
        firstCheckboxRef.current.focus();
      } else {
        setTimeout(() => selectionErrorRef.current?.focus(), 0);
      }
      return;
    }

    try {
      const response = await saveSelection(values.selectedPhotoIds);
      if (response?.selectedPhotoIds) {
        reset({ selectedPhotoIds: response.selectedPhotoIds });
      }
    } catch (err) {
      applyApiErrorToForm(err, {
        setError,
        supportedFields: SUPPORTED_SELECTION_FIELDS,
        alertRef: selectionErrorRef,
        fallbackMessage: err?.message || 'Không thể lưu danh sách ảnh chọn.',
      });
    }
  };

  const statusBadge = gallery?.status ?? effectiveBooking?.status;
  const paymentBadge = gallery?.paymentStatus ?? effectiveBooking?.paymentStatus;

  return (
    <div className="stack gap-6">
      <header className="workspace-heading">
        <div className="stack gap-2">
          <p className="eyebrow">THƯ VIỆN ẢNH &amp; BÀN GIAO</p>
          <h1>Thư viện ảnh booking {bookingId || ''}</h1>
          <p className="muted">
            Xem ảnh preview, chọn tối đa ảnh chỉnh sửa theo gói, hoàn tất thanh toán 70% còn lại và
            xác nhận nhận bộ ảnh hoàn chỉnh.
          </p>
        </div>
        <Link className="button button-secondary" to="/my-bookings">
          Về lịch chụp của tôi
        </Link>
      </header>

      {paymentNotice && (
        <div className="demo-announcement" role="status" aria-live="polite">
          <p>{paymentNotice}</p>
        </div>
      )}

      {!validId && (
        <section
          className="surface stack gap-4"
          role="alert"
          aria-labelledby="invalid-booking-title"
        >
          <h2 id="invalid-booking-title">Mã booking không hợp lệ</h2>
          <p>
            Mã booking trên đường dẫn không đúng định dạng cho phép (1–40 ký tự chữ, số hoặc dấu
            gạch ngang).
          </p>
          <div>
            <Link className="button" to="/my-bookings">
              Về lịch chụp của tôi
            </Link>
          </div>
        </section>
      )}

      {validId && (
        <>
          <section className="surface stack gap-4" aria-labelledby="gallery-booking-detail-title">
            <div className="panel-heading">
              <div className="stack gap-1">
                <p className="eyebrow">THÔNG TIN BOOKING</p>
                <h2 id="gallery-booking-detail-title">Chi tiết lịch chụp và thanh toán</h2>
              </div>
              {statusBadge && paymentBadge && (
                <div className="flex flex-wrap gap-2">
                  <span className={`status ${statusBadge === 'Hoàn thành' ? 'agreed' : ''}`}>
                    {statusBadge}
                  </span>
                  <span className="status">{paymentBadge}</span>
                </div>
              )}
            </div>

            {bookingState.phase === 'loading' && (
              <Loading
                headingLevel={3}
                message={
                  bookingState.isRetrying
                    ? 'Đang thử lại thông tin booking…'
                    : 'Đang tải thông tin booking…'
                }
              />
            )}

            {bookingState.phase === 'error' && (
              <div className="stack gap-3">
                <ErrorState
                  headingLevel={3}
                  message={bookingState.error?.message || 'Không thể tải thông tin booking.'}
                  onRetry={
                    bookingState.error?.status === 404 || bookingState.error?.status === 403
                      ? undefined
                      : retryBooking
                  }
                  isRetrying={bookingState.isRetrying}
                />
                <div>
                  <Link className="button button-secondary" to="/my-bookings">
                    Về lịch chụp của tôi
                  </Link>
                </div>
              </div>
            )}

            {bookingState.phase === 'ready' && effectiveBooking && (
              <div className="stack gap-4">
                <dl className="facts">
                  <div className="fact">
                    <dt>Gói chụp</dt>
                    <dd>{effectiveBooking.packageName}</dd>
                  </div>
                  <div className="fact">
                    <dt>Ngày chụp</dt>
                    <dd>
                      <time dateTime={effectiveBooking.date}>
                        {formatDateVi(effectiveBooking.date)}
                      </time>{' '}
                      · {effectiveBooking.shootStart}–{effectiveBooking.shootEnd}
                    </dd>
                  </div>
                  <div className="fact">
                    <dt>Tổng giá gói</dt>
                    <dd>{formatCurrencyVnd(effectiveBooking.price)}</dd>
                  </div>
                  <div className="fact">
                    <dt>Đã quy định cọc 30%</dt>
                    <dd>{formatCurrencyVnd(effectiveBooking.depositAmount)}</dd>
                  </div>
                  <div className="fact">
                    <dt>Phần còn lại 70%</dt>
                    <dd>{formatCurrencyVnd(effectiveBooking.remainingAmount)}</dd>
                  </div>
                  <div className="fact">
                    <dt>Giới hạn ảnh chỉnh sửa</dt>
                    <dd>Tối đa {effectiveBooking.editedPhotosLimit} ảnh</dd>
                  </div>
                </dl>

                {effectiveBooking.status === 'Chờ cọc 30%' && !effectiveBooking.depositReserved ? (
                  <div className="rounded-lg bg-[var(--blue-light)] p-3 stack gap-2 text-[var(--blue-ink)]">
                    <p>
                      Booking đang chờ thanh toán cọc 30%. Màn thư viện ảnh chỉ hỗ trợ thanh toán
                      70% còn lại sau khi đã đặt cọc.
                    </p>
                    <div>
                      <Link
                        className="button"
                        to={`/my-bookings?bookingId=${encodeURIComponent(effectiveBooking.id)}`}
                      >
                        Thanh toán cọc 30% tại Lịch chụp của tôi
                      </Link>
                    </div>
                  </div>
                ) : (
                  <PaymentAction
                    booking={effectiveBooking}
                    payments={paymentsState.data}
                    gallery={gallery}
                    galleryPhase={galleryState.phase}
                    hasUnsavedSelection={isDirty}
                    depositClashReason={effectiveBooking?.depositClashReason}
                    onRevalidate={revalidateAll}
                  />
                )}
              </div>
            )}
          </section>

          <section className="surface stack gap-4" aria-labelledby="gallery-delivery-title">
            <div className="panel-heading">
              <div className="stack gap-1">
                <p className="eyebrow">BÀN GIAO ẢNH HOÀN CHỈNH</p>
                <h2 id="gallery-delivery-title">Đường dẫn tải ảnh và xác nhận nhận ảnh</h2>
              </div>
              {galleryState.phase === 'ready' && (
                <button
                  className="button button-secondary"
                  type="button"
                  onClick={revalidateAll}
                  disabled={isMutating}
                >
                  Tải lại trạng thái mới nhất
                </button>
              )}
            </div>

            {galleryState.phase === 'loading' && (
              <Loading
                headingLevel={3}
                message={
                  galleryState.isRetrying
                    ? 'Đang thử lại thư viện ảnh…'
                    : 'Đang tải thư viện ảnh và trạng thái bàn giao…'
                }
              />
            )}

            {galleryState.phase === 'error' && (
              <div className="stack gap-3">
                <ErrorState
                  headingLevel={3}
                  message={galleryState.error?.message || 'Không thể tải thư viện ảnh.'}
                  onRetry={
                    galleryState.error?.status === 404 || galleryState.error?.status === 403
                      ? undefined
                      : retryGallery
                  }
                  isRetrying={galleryState.isRetrying}
                />
              </div>
            )}

            {galleryState.phase === 'ready' && gallery && (
              <div className="stack gap-4">
                <div className="rounded-lg border border-solid border-[var(--neutral-line)] bg-[var(--neutral)] p-4 stack gap-2">
                  <strong>Link bộ ảnh hoàn chỉnh</strong>
                  {hasValidFinalLink ? (
                    <p className="[overflow-wrap:anywhere]">
                      <a href={finalLink} target="_blank" rel="noopener noreferrer">
                        {finalLink}
                      </a>
                    </p>
                  ) : (
                    <p className="muted">Đang chờ studio gắn link bộ ảnh hoàn chỉnh.</p>
                  )}
                </div>

                {mutationState.receiveNotice && (
                  <div className="demo-announcement" role="status" aria-live="polite">
                    <p>{mutationState.receiveNotice}</p>
                  </div>
                )}

                {statusBadge === 'Hoàn thành' && !mutationState.receiveNotice && (
                  <div className="demo-announcement" role="status">
                    <p>Booking này đã hoàn thành và xác nhận nhận ảnh.</p>
                  </div>
                )}

                {mutationState.receiveError && (
                  <div className="form-alert" role="alert">
                    <p>{mutationState.receiveError}</p>
                  </div>
                )}

                <div className="stack gap-2">
                  <div>
                    <button
                      className="button"
                      type="button"
                      onClick={receivePhotos}
                      disabled={!canReceive || isMutating}
                      aria-describedby={
                        !canReceive && receiveBlockedReason ? receiveReasonId : undefined
                      }
                    >
                      {isReceiving ? 'Đang xác nhận nhận ảnh…' : 'Nhận ảnh'}
                    </button>
                  </div>
                  {!canReceive && receiveBlockedReason && (
                    <p id={receiveReasonId} className="muted">
                      {receiveBlockedReason}
                    </p>
                  )}
                </div>
              </div>
            )}
          </section>

          {galleryState.phase === 'ready' && gallery && (
            <section className="surface stack gap-4" aria-labelledby="gallery-selection-title">
              <div className="section-heading">
                <div className="stack gap-1">
                  <p className="eyebrow">CHỌN ẢNH CHỈNH SỬA</p>
                  <h2 id="gallery-selection-title">Ảnh preview của booking</h2>
                </div>
                <p className="status" role="status" aria-live="polite" data-selection-counter>
                  Đã chọn {selectedIds.length}/{editedPhotosLimit} ảnh
                </p>
              </div>

              {previews.length === 0 ? (
                <EmptyState
                  headingLevel={3}
                  message="Booking này chưa có ảnh preview nào. Hãy quay lại sau khi nhiếp ảnh gia tải ảnh lên."
                />
              ) : (
                <form
                  className="stack gap-4"
                  onSubmit={handleSubmit(onSubmitSelection)}
                  noValidate
                  aria-busy={isSavingSelection}
                >
                  <fieldset disabled={isMutating} className="m-0 min-w-0 border-0 p-0 stack gap-4">
                    <legend className="font-bold">
                      Chọn tối đa {editedPhotosLimit} ảnh preview để studio chỉnh sửa
                    </legend>

                    {limitNotice && (
                      <div className="form-alert" role="alert" aria-live="polite">
                        <p>{limitNotice}</p>
                      </div>
                    )}

                    {(errors.selectedPhotoIds?.message || errors.root?.server?.message) && (
                      <div
                        ref={selectionErrorRef}
                        className="form-alert stack gap-1"
                        role="alert"
                        tabIndex={-1}
                      >
                        {errors.root?.server?.message && <p>{errors.root.server.message}</p>}
                        {errors.selectedPhotoIds?.message && (
                          <p id="selection-group-error">{errors.selectedPhotoIds.message}</p>
                        )}
                      </div>
                    )}

                    {mutationState.selectionNotice && (
                      <div className="demo-announcement" role="status" aria-live="polite">
                        <p>{mutationState.selectionNotice}</p>
                      </div>
                    )}

                    <ul className="home-card-grid">
                      {previews.map((preview, index) => (
                        <PreviewPhotoTile
                          key={preview.id}
                          preview={preview}
                          bookingId={bookingId}
                          checked={selectedSet.has(preview.id)}
                          disabled={isMutating}
                          onToggle={handleTogglePhoto}
                          inputRef={index === 0 ? firstCheckboxRef : undefined}
                          ariaDescribedBy={
                            errors.selectedPhotoIds ? 'selection-group-error' : undefined
                          }
                        />
                      ))}
                    </ul>

                    <div className="flex flex-wrap items-center gap-3">
                      <button className="button" type="submit" disabled={isMutating}>
                        {isSavingSelection ? 'Đang lưu danh sách ảnh…' : 'Lưu danh sách ảnh chọn'}
                      </button>
                      {isDirty && <span className="muted">Bạn có thay đổi chưa lưu.</span>}
                    </div>
                  </fieldset>
                </form>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
}
