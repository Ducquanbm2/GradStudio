import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ApiError, formatApiErrorMessage } from '../api/client.js';
import { createBookingApi, getBookingDetailApi } from '../api/bookings.js';
import { getScheduleResourcesApi } from '../api/schedule.js';
import {
  getConversationDetailApi,
  listConversationsApi,
  proposeScheduleApi,
  sendConversationMessageApi,
} from '../api/chat.js';
import ChatThread from '../components/ChatThread.jsx';
import ClashChecker from '../components/ClashChecker.jsx';
import { EmptyState, ErrorState, Loading } from '../components/StateViews.jsx';
import { formatCurrencyVnd, formatDateVi } from '../utils/formatters.js';
import { isValidTime24h } from '../utils/chatValidation.js';
import { addHoursToTime } from '../utils/scheduleValidation.js';

const NETWORK_ERROR_MESSAGE = 'Không thể kết nối máy chủ. Vui lòng thử lại.';

const INBOX_FILTER_OPTIONS = [
  { value: '', label: 'Tất cả' },
  { value: 'Chưa trả lời', label: 'Chưa trả lời' },
  { value: 'Đang tư vấn', label: 'Đang tư vấn' },
  { value: 'Đã chốt lịch', label: 'Đã chốt lịch' },
  { value: 'Hoàn thành', label: 'Hoàn thành' },
];

function getStatusBadgeClass(status) {
  if (status === 'Đã chốt lịch' || status === 'Hoàn thành') return 'status agreed';
  return 'status';
}

function computeInitialScheduleForConversation(conversation) {
  if (!conversation) {
    return {
      date: '2026-10-24',
      includeMakeup: true,
      makeupStart: '08:00',
      makeupEnd: '09:00',
      shootStart: '09:00',
      shootEnd: '11:00',
      note: '',
    };
  }

  if (conversation.proposal) {
    const prop = conversation.proposal;
    return {
      date: prop.date || conversation.preferredDate || '2026-10-24',
      includeMakeup: Boolean(prop.makeupStaffId),
      makeupStaffId: prop.makeupStaffId || '',
      makeupStart: prop.makeupStart || '13:00',
      makeupEnd: prop.makeupEnd || '14:00',
      photographerId: prop.photographerId || '',
      roomId: prop.roomId || '',
      shootStart: prop.shootStart || '14:00',
      shootEnd: prop.shootEnd || '16:00',
      note: prop.note || '',
    };
  }

  const wantsMakeup =
    Array.isArray(conversation.extraIds) && conversation.extraIds.includes('ext-makeup');
  const rawTime = isValidTime24h(conversation.preferredTime)
    ? conversation.preferredTime
    : '09:00';

  let makeupStart = '08:00';
  let makeupEnd = '09:00';
  let shootStart = rawTime;

  if (wantsMakeup) {
    if (rawTime <= '08:00') {
      makeupStart = '08:00';
      makeupEnd = '09:00';
      shootStart = '09:00';
    } else {
      makeupStart = addHoursToTime(rawTime, -1) || '08:00';
      makeupEnd = rawTime;
      shootStart = rawTime;
    }
  }

  const shootEnd = addHoursToTime(shootStart, 2) || '18:00';

  return {
    date: conversation.preferredDate || '2026-10-24',
    includeMakeup: wantsMakeup,
    makeupStaffId: '',
    makeupStart,
    makeupEnd,
    photographerId: '',
    roomId: '',
    shootStart,
    shootEnd: shootEnd > '20:00' ? '20:00' : shootEnd,
    note: '',
  };
}

function getCreateBookingDisabledReason(conversation) {
  if (!conversation) {
    return 'Vui lòng chọn một hội thoại để thực hiện tạo booking.';
  }
  if (conversation.bookingId) {
    return `Hội thoại ${conversation.id} đã được tạo booking ${conversation.bookingId}.`;
  }
  if (!conversation.proposal) {
    return 'Chưa thể tạo booking: Studio cần kiểm tra lịch, gửi đề xuất khung giờ và chờ khách hàng bấm Đồng ý trước.';
  }
  if (conversation.proposal.status === 'pending') {
    return 'Chưa thể tạo booking: Đang chờ khách hàng đồng ý khung giờ đề xuất trong hội thoại.';
  }
  if (conversation.proposal.invalidationReason === 'customer_changed_schedule') {
    return 'Khách đã gửi yêu cầu đổi giờ — nút Tạo booking tạm khóa cho đến khi khách đồng ý giờ mới.';
  }
  if (conversation.proposal.status === 'rejected') {
    return 'Chưa thể tạo booking: Khách hàng đã từ chối khung giờ đề xuất trước đó. Vui lòng gửi đề xuất mới và chờ khách đồng ý.';
  }
  if (conversation.status !== 'Đã chốt lịch' || conversation.proposal.status !== 'accepted') {
    return 'Chưa thể tạo booking: Hội thoại phải ở trạng thái Đã chốt lịch với đề xuất được khách hàng chấp thuận.';
  }
  return '';
}

function AdminBookingActionCard({
  conversation,
  linkedBooking,
  isCreating,
  createError,
  onCreateBooking,
  editStaffOptions = [],
  selectedEditStaffId = '',
  onSelectEditStaff,
}) {
  const alertRef = useRef(null);
  const disabledReason = getCreateBookingDisabledReason(conversation);
  const canCreate = !disabledReason && !isCreating;

  useEffect(() => {
    if (createError) {
      alertRef.current?.focus();
    }
  }, [createError]);

  if (!conversation) return null;

  return (
    <section
      className="surface stack admin-booking-action-card"
      aria-labelledby={`create-booking-heading-${conversation.id}`}
    >
      <div className="panel-heading">
        <div className="stack" style={{ gap: '0.25rem' }}>
          <p className="eyebrow">CHỐT LỊCH &amp; KHỞI TẠO BOOKING (G6 ADMIN)</p>
          <h3 id={`create-booking-heading-${conversation.id}`}>Tạo booking từ hội thoại</h3>
        </div>
        <span className={canCreate || linkedBooking ? 'status agreed' : 'status'}>
          {linkedBooking
            ? linkedBooking.status
            : canCreate
              ? 'Sẵn sàng tạo booking'
              : 'Chưa đủ điều kiện'}
        </span>
      </div>

      {createError && (
        <div ref={alertRef} className="form-alert" role="alert" tabIndex={-1}>
          <p>{createError}</p>
        </div>
      )}

      {linkedBooking ? (
        <div className="stack">
          <dl className="facts">
            <div className="fact">
              <dt>Mã booking</dt>
              <dd>
                <strong>{linkedBooking.id}</strong>
              </dd>
            </div>
            <div className="fact">
              <dt>Trạng thái lịch / thanh toán</dt>
              <dd>
                {linkedBooking.status} · {linkedBooking.paymentStatus}
              </dd>
            </div>
            <div className="fact">
              <dt>Tổng giá gói</dt>
              <dd>{formatCurrencyVnd(linkedBooking.price)}</dd>
            </div>
            <div className="fact">
              <dt>Tiền cọc 30% cần thu</dt>
              <dd>{formatCurrencyVnd(linkedBooking.depositAmount)}</dd>
            </div>
            <div className="fact">
              <dt>Còn lại 70%</dt>
              <dd>{formatCurrencyVnd(linkedBooking.remainingAmount)}</dd>
            </div>
            <div className="fact">
              <dt>Lịch dự kiến</dt>
              <dd>
                {formatDateVi(linkedBooking.date)} · Chụp {linkedBooking.shootStart}–
                {linkedBooking.shootEnd} ({linkedBooking.roomName})
              </dd>
            </div>
          </dl>
          <p className="muted">{linkedBooking.holdPolicy}</p>
        </div>
      ) : (
        <p className="muted">
          Khi tạo booking, hệ thống chuyển đơn sang trạng thái <strong>Chờ cọc 30%</strong>. Khung
          giờ và nhân sự chỉ được giữ chính thức sau khi khách hàng thanh toán cọc 30% thành công.
        </p>
      )}

      {!linkedBooking && conversation.proposal?.status === 'accepted' && (
        <div className="form-field">
          <label htmlFor="create-booking-edit-staff">
            <strong>Nhân sự chỉnh ảnh (tùy chọn)</strong>
          </label>
          <select
            id="create-booking-edit-staff"
            className="form-input"
            value={selectedEditStaffId}
            onChange={(event) => onSelectEditStaff?.(event.target.value)}
            disabled={isCreating || Boolean(disabledReason)}
          >
            <option value="">
              {`Mặc định theo thợ chụp (${conversation.proposal.photographerName || 'đã phân công'})`}
            </option>
            {editStaffOptions.map((staff) => (
              <option key={staff.id} value={staff.id}>
                {staff.specialty ? `${staff.name} (${staff.specialty})` : staff.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {disabledReason && (
        <div className="chat-info-box" role="status">
          <p>{disabledReason}</p>
        </div>
      )}

      <div className="chat-form-actions">
        <button
          type="button"
          className="button"
          disabled={!canCreate}
          onClick={onCreateBooking}
        >
          {isCreating ? 'Đang tạo booking…' : 'Tạo booking'}
        </button>

        {conversation.bookingId && (
          <Link className="button button-secondary" to={`/admin/${encodeURIComponent(conversation.bookingId)}`}>
            Mở danh sách Booking
          </Link>
        )}
      </div>
    </section>
  );
}

export default function AdminInbox() {
  const { conversationId: routeConversationId } = useParams();
  const [searchParams] = useSearchParams();
  const statusFilter = searchParams.get('status') || '';

  const [conversations, setConversations] = useState([]);
  const [isListLoading, setIsListLoading] = useState(true);
  const [isListRetrying, setIsListRetrying] = useState(false);
  const [listError, setListError] = useState(null);

  const [activeConversation, setActiveConversation] = useState(null);
  const [activeMessages, setActiveMessages] = useState([]);
  const [isDetailLoading, setIsDetailLoading] = useState(false);
  const [isDetailRetrying, setIsDetailRetrying] = useState(false);
  const [detailError, setDetailError] = useState(null);
  const [detailNotFound, setDetailNotFound] = useState(false);

  const [linkedBooking, setLinkedBooking] = useState(null);
  const [isCreatingBooking, setIsCreatingBooking] = useState(false);
  const [createBookingError, setCreateBookingError] = useState('');
  const [statusAnnouncement, setStatusAnnouncement] = useState('');
  const [editStaffOptions, setEditStaffOptions] = useState([]);
  const [selectedEditStaffId, setSelectedEditStaffId] = useState('');

  const listReqIdRef = useRef(0);
  const detailReqIdRef = useRef(0);
  const createBookingInFlightRef = useRef(false);
  const activeConvIdRef = useRef('');
  activeConvIdRef.current = activeConversation?.id || '';

  const loadConversations = useCallback(
    async ({ isRetry = false, signal } = {}) => {
      const reqId = ++listReqIdRef.current;
      setListError(null);
      setIsListLoading(true);
      setIsListRetrying(isRetry);

      try {
        const data = await listConversationsApi({
          status: statusFilter || undefined,
          signal,
        });
        if (reqId !== listReqIdRef.current) return;
        setConversations(Array.isArray(data?.conversations) ? data.conversations : []);
      } catch (err) {
        if (err?.name === 'AbortError' || reqId !== listReqIdRef.current) return;
        setListError(formatApiErrorMessage(err, NETWORK_ERROR_MESSAGE));
      } finally {
        if (reqId === listReqIdRef.current) {
          setIsListLoading(false);
          setIsListRetrying(false);
        }
      }
    },
    [statusFilter],
  );

  useEffect(() => {
    const controller = new AbortController();
    loadConversations({ isRetry: false, signal: controller.signal });
    return () => controller.abort();
  }, [loadConversations]);

  const targetConversationId = routeConversationId || conversations[0]?.id || '';

  const loadDetail = useCallback(async (convId, { isRetry = false, signal } = {}) => {
    if (!convId) {
      setActiveConversation(null);
      setActiveMessages([]);
      setLinkedBooking(null);
      setDetailError(null);
      setDetailNotFound(false);
      setIsDetailLoading(false);
      setIsDetailRetrying(false);
      return;
    }

    const reqId = ++detailReqIdRef.current;
    setDetailError(null);
    setDetailNotFound(false);
    setCreateBookingError('');
    setIsDetailLoading(true);
    setIsDetailRetrying(isRetry);

    try {
      const data = await getConversationDetailApi(convId, { signal });
      if (reqId !== detailReqIdRef.current) return;
      const conv = data?.conversation || null;
      setActiveConversation(conv);
      setActiveMessages(Array.isArray(data?.messages) ? data.messages : []);

      if (conv?.bookingId) {
        try {
          const bookingRes = await getBookingDetailApi(conv.bookingId, { signal });
          if (reqId === detailReqIdRef.current) {
            setLinkedBooking(bookingRes?.booking || null);
          }
        } catch {
          if (reqId === detailReqIdRef.current) {
            setLinkedBooking(null);
          }
        }
      } else {
        setLinkedBooking(null);
      }
    } catch (err) {
      if (err?.name === 'AbortError' || reqId !== detailReqIdRef.current) return;
      if (err instanceof ApiError && err.status === 404) {
        setActiveConversation(null);
        setActiveMessages([]);
        setLinkedBooking(null);
        setDetailNotFound(true);
        setDetailError(formatApiErrorMessage(err, NETWORK_ERROR_MESSAGE));
      } else {
        setDetailError(formatApiErrorMessage(err, NETWORK_ERROR_MESSAGE));
      }
    } finally {
      if (reqId === detailReqIdRef.current) {
        setIsDetailLoading(false);
        setIsDetailRetrying(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!routeConversationId && isListLoading) return undefined;
    const controller = new AbortController();
    loadDetail(targetConversationId, { isRetry: false, signal: controller.signal });
    return () => controller.abort();
  }, [targetConversationId, routeConversationId, isListLoading, loadDetail]);

  const acceptedProposalDate =
    !activeConversation?.bookingId && activeConversation?.proposal?.status === 'accepted'
      ? activeConversation.proposal.date
      : null;
  const activeProposalId = activeConversation?.proposal?.id || null;

  useEffect(() => {
    setSelectedEditStaffId('');
  }, [activeConversation?.id, activeProposalId]);

  useEffect(() => {
    if (!acceptedProposalDate) {
      setEditStaffOptions([]);
      return undefined;
    }
    const controller = new AbortController();
    getScheduleResourcesApi(acceptedProposalDate, { signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return;
        setEditStaffOptions(Array.isArray(data?.staff) ? data.staff : []);
      })
      .catch((err) => {
        if (err?.name !== 'AbortError') {
          setEditStaffOptions([]);
        }
      });
    return () => controller.abort();
  }, [acceptedProposalDate]);

  const initialSchedule = useMemo(
    () => computeInitialScheduleForConversation(activeConversation),
    [activeConversation],
  );

  const handleSendMessage = async ({ content }) => {
    if (!activeConversation) return;
    setStatusAnnouncement('');
    const data = await sendConversationMessageApi(activeConversation.id, { content });
    const newMsg = data?.message;
    const summary = data?.conversation;

    if (newMsg) {
      setActiveMessages((prev) => [...prev, newMsg]);
    }
    if (summary) {
      setActiveConversation((prev) => (prev ? { ...prev, ...summary } : prev));
      setConversations((prev) =>
        prev.map((item) => (item.id === summary.id ? { ...item, ...summary } : item)),
      );
      setStatusAnnouncement(`Đã gửi phản hồi cho ${activeConversation.customerName} (${summary.status}).`);
    }
  };

  const handleProposeSchedule = async (payload) => {
    if (!activeConversation) return;
    setStatusAnnouncement('');
    const data = await proposeScheduleApi(activeConversation.id, payload);
    const updated = data?.conversation;
    const newMsg = data?.message;

    if (newMsg) {
      setActiveMessages((prev) => [...prev, newMsg]);
    }
    if (updated) {
      const mergedLast = newMsg?.content || activeConversation.lastMessage;
      setActiveConversation((prev) =>
        prev
          ? {
              ...prev,
              status: updated.status,
              proposal: updated.proposal,
              updatedAt: updated.updatedAt,
              lastMessage: mergedLast,
            }
          : prev,
      );
      setConversations((prev) =>
        prev.map((item) =>
          item.id === updated.id
            ? {
                ...item,
                status: updated.status,
                proposal: updated.proposal,
                updatedAt: updated.updatedAt,
                lastMessage: mergedLast,
              }
            : item,
        ),
      );
      setStatusAnnouncement(
        `Đã gửi đề xuất ngày ${formatDateVi(updated.proposal?.date)} vào hội thoại ${updated.id}. Chờ khách hàng xác nhận.`,
      );
    }
  };

  const handleCreateBooking = async () => {
    if (!activeConversation || createBookingInFlightRef.current) return;
    const targetConvId = activeConversation.id;
    createBookingInFlightRef.current = true;
    setIsCreatingBooking(true);
    setCreateBookingError('');
    setStatusAnnouncement('');

    try {
      const data = await createBookingApi({
        conversationId: activeConversation.id,
        editStaffId: selectedEditStaffId || undefined,
      });
      const created = data?.booking;
      if (created) {
        setConversations((prev) =>
          prev.map((item) =>
            item.id === targetConvId
              ? {
                  ...item,
                  bookingId: created.id,
                  bookingStatus: created.status,
                  updatedAt: created.updatedAt,
                }
              : item,
          ),
        );
        if (activeConvIdRef.current === targetConvId) {
          setLinkedBooking(created);
          setSelectedEditStaffId('');
          setActiveConversation((prev) =>
            prev && prev.id === targetConvId
              ? {
                  ...prev,
                  bookingId: created.id,
                  bookingStatus: created.status,
                  updatedAt: created.updatedAt,
                }
              : prev,
          );
          setStatusAnnouncement(
            `Đã khởi tạo booking ${created.id} ở trạng thái ${created.status} (cọc 30%: ${formatCurrencyVnd(created.depositAmount)}).`,
          );
        }
      }
    } catch (err) {
      if (activeConvIdRef.current === targetConvId) {
        setCreateBookingError(formatApiErrorMessage(err, NETWORK_ERROR_MESSAGE));
      }
    } finally {
      setIsCreatingBooking(false);
      createBookingInFlightRef.current = false;
    }
  };

  const proposalDisabledReason = activeConversation
    ? activeConversation.bookingId || activeConversation.status === 'Hoàn thành'
      ? 'Hội thoại này đã có booking hoặc đã hoàn thành, không thể gửi thêm đề xuất khung giờ.'
      : ''
    : 'Vui lòng chọn một hội thoại trong hộp thư trước khi gửi đề xuất khung giờ.';

  const buildFilterHref = (filterValue) => {
    const basePath = routeConversationId ? `/advice/${routeConversationId}` : '/advice';
    if (!filterValue) return basePath;
    return `${basePath}?status=${encodeURIComponent(filterValue)}`;
  };

  const buildConversationHref = (convId) => {
    if (!statusFilter) return `/advice/${convId}`;
    return `/advice/${convId}?status=${encodeURIComponent(statusFilter)}`;
  };

  return (
    <div className="chat-page">
      <header className="surface stack chat-page-header">
        <p className="eyebrow">ĐIỀU PHỐI TƯ VẤN &amp; LỊCH CHỤP (G4 · G5 · G6)</p>
        <h1 id="admin-inbox-title">Hộp thư tư vấn &amp; Kiểm tra trùng lịch</h1>
        <p className="muted">
          Lọc hội thoại theo 4 trạng thái nghiệp vụ, kiểm tra lịch nhân sự &amp; phòng bằng chữ, gửi
          khung giờ đề xuất và khởi tạo booking ở trạng thái <strong>Chờ cọc 30%</strong> sau khi
          khách hàng đồng ý.
        </p>
      </header>

      <div className="chat-workspace">
        <div className="stack chat-sidebar">
          <section className="surface stack" aria-labelledby="admin-inbox-list-title">
            <div className="panel-heading">
              <div className="stack" style={{ gap: '0.25rem' }}>
                <p className="eyebrow">HỘP THƯ STUDIO (G4)</p>
                <h2 id="admin-inbox-list-title">Danh sách hội thoại</h2>
              </div>
              <span className="record-code">{conversations.length} hội thoại</span>
            </div>

            <nav aria-label="Lọc trạng thái hội thoại" className="admin-filter-bar">
              {INBOX_FILTER_OPTIONS.map((opt) => {
                const isActive = statusFilter === opt.value;
                return (
                  <Link
                    key={opt.value || 'all'}
                    to={buildFilterHref(opt.value)}
                    className={`button ${isActive ? '' : 'button-secondary'}`}
                    aria-current={isActive ? 'true' : undefined}
                  >
                    {opt.label}
                  </Link>
                );
              })}
            </nav>

            {isListLoading && (
              <Loading
                headingLevel={3}
                message={
                  isListRetrying
                    ? 'Đang thử lại danh sách hộp thư…'
                    : 'Đang tải danh sách hộp thư…'
                }
              />
            )}

            {!isListLoading && listError && (
              <div className="stack">
                <ErrorState
                  headingLevel={3}
                  message={listError}
                  onRetry={() => loadConversations({ isRetry: true })}
                  isRetrying={isListRetrying}
                />
                {statusFilter && (
                  <div>
                    <Link className="button button-secondary" to="/advice">
                      Xóa bộ lọc trạng thái
                    </Link>
                  </div>
                )}
              </div>
            )}

            {!isListLoading && !listError && conversations.length === 0 && (
              <EmptyState
                headingLevel={3}
                message={
                  statusFilter
                    ? `Hiện không có hội thoại nào ở trạng thái "${statusFilter}".`
                    : 'Hộp thư tư vấn hiện chưa có hội thoại nào.'
                }
              />
            )}

            {!isListLoading && !listError && conversations.length > 0 && (
              <ul className="chat-conv-list" aria-label="Danh sách hội thoại khách hàng">
                {conversations.map((conv) => {
                  const isSelected = conv.id === targetConversationId;
                  return (
                    <li key={conv.id}>
                      <Link
                        to={buildConversationHref(conv.id)}
                        className={`chat-conv-link ${isSelected ? 'is-active' : ''}`}
                        aria-current={isSelected ? 'page' : undefined}
                      >
                        <div className="chat-conv-top">
                          <span className="record-code">
                            {conv.id} · {conv.customerName}
                          </span>
                          <span className={getStatusBadgeClass(conv.status)}>{conv.status}</span>
                        </div>
                        <strong>{conv.packageName}</strong>
                        <span className="muted">
                          Mong muốn: {formatDateVi(conv.preferredDate)} · {conv.preferredTime}
                        </span>
                        <span className="chat-conv-preview muted">{conv.lastMessage}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        <div className="stack chat-main-column">
          {detailNotFound ? (
            <section
              className="surface stack"
              aria-labelledby="admin-conv-not-found-title"
              role="alert"
            >
              <p className="eyebrow">KHÔNG TÌM THẤY HỘI THOẠI</p>
              <h2 id="admin-conv-not-found-title">Hội thoại không tồn tại</h2>
              <p className="muted">
                {detailError || 'Mã hội thoại bạn mở không tồn tại trong hệ thống.'}
              </p>
              <div>
                <Link className="button" to="/advice">
                  Quay lại hộp thư tư vấn
                </Link>
              </div>
            </section>
          ) : !targetConversationId && isListLoading ? (
            <Loading headingLevel={2} message="Đang tải hội thoại cần xử lý…" />
          ) : !targetConversationId && listError ? (
            <ErrorState
              headingLevel={2}
              message={listError}
              onRetry={() => loadConversations({ isRetry: true })}
              isRetrying={isListRetrying}
            />
          ) : (
            <>
              <ChatThread
                conversation={activeConversation}
                messages={activeMessages}
                isLoading={isDetailLoading}
                isRetrying={isDetailRetrying}
                error={detailError}
                onRetry={() => loadDetail(targetConversationId, { isRetry: true })}
                viewerRole="admin"
                onSendMessage={handleSendMessage}
                statusAnnouncement={statusAnnouncement}
                bookingStatus={linkedBooking?.status}
                adminActionsSlot={
                  activeConversation ? (
                    <AdminBookingActionCard
                      conversation={activeConversation}
                      linkedBooking={linkedBooking}
                      isCreating={isCreatingBooking}
                      createError={createBookingError}
                      onCreateBooking={handleCreateBooking}
                      editStaffOptions={editStaffOptions}
                      selectedEditStaffId={selectedEditStaffId}
                      onSelectEditStaff={setSelectedEditStaffId}
                    />
                  ) : null
                }
              />

              {activeConversation && !isDetailLoading && !detailError && (
                <ClashChecker
                  idPrefix={`inbox-clash-${activeConversation.id}`}
                  title="Kiểm tra trùng lịch & Đề xuất khung giờ"
                  eyebrow="ĐIỀU PHỐI NHÂN SỰ & PHÒNG (G5)"
                  headingLevel={2}
                  initialValues={initialSchedule}
                  resetKey={`${activeConversation.id}-${activeConversation.proposal?.id || 'none'}`}
                  showNoteField
                  submitLabel="Gửi đề xuất khung giờ vào hội thoại"
                  submittingLabel="Đang gửi đề xuất…"
                  submitDisabledReason={proposalDisabledReason}
                  onSubmitSchedule={handleProposeSchedule}
                />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
