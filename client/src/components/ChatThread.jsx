import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { applyApiErrorToForm } from '../api/client.js';
import { EmptyState, ErrorState, Loading } from './StateViews.jsx';
import { formatDateVi } from '../utils/formatters.js';
import {
  validateChatMessageContent,
  validateOptionalNote500,
  validateProposalDecision,
} from '../utils/chatValidation.js';

const NETWORK_ERROR_MESSAGE = 'Không thể kết nối máy chủ. Vui lòng thử lại.';
const MESSAGE_FIELDS = new Set(['content']);
const RESPOND_FIELDS = new Set(['decision', 'note']);

const PROPOSAL_STATUS_LABELS = {
  pending: 'Đang chờ bạn phản hồi',
  accepted: 'Đã đồng ý khung giờ',
  rejected: 'Đã từ chối — chờ đề xuất mới',
};

const ADMIN_PROPOSAL_STATUS_LABELS = {
  pending: 'Đang chờ khách phản hồi',
  accepted: 'Khách đã đồng ý khung giờ',
  rejected: 'Khách từ chối khung giờ',
};

const INVALIDATION_REASON_LABELS = {
  customer_changed_schedule: 'Khách đã gửi yêu cầu đổi giờ — đề xuất cũ hết hiệu lực',
  admin_replaced_proposal: 'Đề xuất này đã được thay bằng đề xuất mới',
};

function getProposalStatusLabel(proposal, viewerRole) {
  if (proposal?.invalidationReason && INVALIDATION_REASON_LABELS[proposal.invalidationReason]) {
    return INVALIDATION_REASON_LABELS[proposal.invalidationReason];
  }
  const statusLabels =
    viewerRole === 'customer' ? PROPOSAL_STATUS_LABELS : ADMIN_PROPOSAL_STATUS_LABELS;
  return statusLabels[proposal?.status] || proposal?.status;
}

function formatTimestampVi(isoString) {
  if (typeof isoString !== 'string' || !isoString.trim()) return '';
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return isoString;
  return new Intl.DateTimeFormat('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(parsed);
}

function getStatusBadgeClass(status) {
  if (status === 'Đã chốt lịch' || status === 'Hoàn thành') return 'status agreed';
  return 'status';
}

function ProposalCard({
  conversation,
  viewerRole,
  onRespondProposal,
  hideDepositPolicy = false,
}) {
  const proposal = conversation?.proposal;
  const inFlightRef = useRef(false);
  const alertRef = useRef(null);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    clearErrors,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      decision: 'accepted',
      note: '',
    },
  });

  useEffect(() => {
    reset({ decision: 'accepted', note: '' });
  }, [proposal?.id, reset]);

  if (!proposal) return null;

  const isLockedConversation =
    Boolean(conversation.bookingId) || conversation.status === 'Hoàn thành';
  const canCustomerRespond =
    viewerRole === 'customer' &&
    proposal.status === 'pending' &&
    !isLockedConversation &&
    typeof onRespondProposal === 'function';

  const proposalStatusLabel = getProposalStatusLabel(proposal, viewerRole);

  const onSubmitDecision = async (values) => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    clearErrors('root.server');

    try {
      const trimmedNote = typeof values.note === 'string' ? values.note.trim() : '';
      await onRespondProposal({
        decision: values.decision,
        ...(trimmedNote ? { note: trimmedNote } : {}),
      });
      reset({ decision: values.decision, note: '' });
    } catch (err) {
      applyApiErrorToForm(err, {
        setError,
        setFocus,
        supportedFields: RESPOND_FIELDS,
        alertRef,
        fallbackMessage: NETWORK_ERROR_MESSAGE,
      });
    } finally {
      inFlightRef.current = false;
    }
  };

  return (
    <section
      className="surface stack chat-proposal-card"
      aria-labelledby={`proposal-heading-${proposal.id}`}
    >
      <div className="panel-heading">
        <div className="stack" style={{ gap: '0.25rem' }}>
          <p className="eyebrow">ĐỀ XUẤT KHUNG GIỜ TỪ STUDIO</p>
          <h3 id={`proposal-heading-${proposal.id}`}>
            Ngày chụp {formatDateVi(proposal.date)}
          </h3>
        </div>
        <span className={proposal.status === 'accepted' ? 'status agreed' : 'status'}>
          {proposalStatusLabel}
        </span>
      </div>

      <dl className="facts">
        <div className="fact">
          <dt>Khung giờ make-up</dt>
          <dd>
            {proposal.makeupStaffName && proposal.makeupStart && proposal.makeupEnd
              ? `${proposal.makeupStart}–${proposal.makeupEnd} · ${proposal.makeupStaffName}`
              : 'Không đăng ký make-up'}
          </dd>
        </div>
        <div className="fact">
          <dt>Khung giờ chụp</dt>
          <dd>
            {proposal.shootStart}–{proposal.shootEnd} · {proposal.photographerName}
          </dd>
        </div>
        <div className="fact">
          <dt>Địa điểm</dt>
          <dd>{proposal.roomName}</dd>
        </div>
        {!hideDepositPolicy && (
          <div className="fact">
            <dt>Chính sách giữ lịch</dt>
            <dd>Lịch chỉ được giữ chính thức sau khi thanh toán cọc 30% thành công.</dd>
          </div>
        )}
      </dl>

      {proposal.note && (
        <p className="muted">
          <strong>Ghi chú từ Studio:</strong> {proposal.note}
        </p>
      )}

      {proposal.customerNote && (
        <p className="muted">
          <strong>Phản hồi của khách hàng:</strong> {proposal.customerNote}
        </p>
      )}

      {canCustomerRespond && (
        <form className="stack" onSubmit={handleSubmit(onSubmitDecision)} noValidate>
          {errors.root?.server?.message && (
            <div ref={alertRef} className="form-alert" role="alert" tabIndex={-1}>
              <p>{errors.root.server.message}</p>
            </div>
          )}

          <fieldset className="chat-fieldset">
            <legend className="chat-legend">Phản hồi của bạn về khung giờ đề xuất</legend>
            <div className="chat-radio-group">
              <label className="chat-radio-option" htmlFor={`decision-accept-${proposal.id}`}>
                <input
                  id={`decision-accept-${proposal.id}`}
                  type="radio"
                  value="accepted"
                  aria-invalid={Boolean(errors.decision)}
                  aria-describedby={
                    errors.decision ? `proposal-decision-error-${proposal.id}` : undefined
                  }
                  {...register('decision', { validate: validateProposalDecision })}
                />
                <span>Đồng ý khung giờ này (chuyển sang Đã chốt lịch)</span>
              </label>
              <label className="chat-radio-option" htmlFor={`decision-reject-${proposal.id}`}>
                <input
                  id={`decision-reject-${proposal.id}`}
                  type="radio"
                  value="rejected"
                  aria-invalid={Boolean(errors.decision)}
                  aria-describedby={
                    errors.decision ? `proposal-decision-error-${proposal.id}` : undefined
                  }
                  {...register('decision', { validate: validateProposalDecision })}
                />
                <span>Từ chối để Studio tư vấn khung giờ khác</span>
              </label>
            </div>
            {errors.decision?.message && (
              <p
                id={`proposal-decision-error-${proposal.id}`}
                className="field-error"
                role="alert"
              >
                {errors.decision.message}
              </p>
            )}
          </fieldset>

          <div className="form-field">
            <label htmlFor={`proposal-note-${proposal.id}`}>
              <strong>Ghi chú phản hồi (không bắt buộc)</strong>
            </label>
            <textarea
              id={`proposal-note-${proposal.id}`}
              className="form-input chat-textarea"
              rows={2}
              placeholder="Ví dụ: Mình đồng ý khung giờ chiều 24/10, nhờ Studio tạo booking giúp mình nhé."
              aria-invalid={Boolean(errors.note)}
              aria-describedby={errors.note ? `proposal-note-error-${proposal.id}` : undefined}
              {...register('note', { validate: validateOptionalNote500 })}
            />
            {errors.note?.message && (
              <p id={`proposal-note-error-${proposal.id}`} className="field-error" role="alert">
                {errors.note.message}
              </p>
            )}
          </div>

          <button className="button" type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Đang gửi phản hồi…' : 'Xác nhận phản hồi khung giờ'}
          </button>
        </form>
      )}
    </section>
  );
}

export default function ChatThread({
  conversation,
  messages = [],
  isLoading = false,
  isRetrying = false,
  error = null,
  onRetry,
  viewerRole = 'customer',
  onSendMessage,
  onRespondProposal,
  adminActionsSlot = null,
  statusAnnouncement = '',
  bookingStatus = null,
}) {
  const inFlightMessageRef = useRef(false);
  const messageAlertRef = useRef(null);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    clearErrors,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: { content: '' },
  });

  useEffect(() => {
    clearErrors();
  }, [conversation?.id, clearErrors]);

  if (isLoading) {
    return (
      <Loading
        headingLevel={2}
        message={isRetrying ? 'Đang thử lại nội dung hội thoại…' : 'Đang tải nội dung hội thoại…'}
      />
    );
  }

  if (error) {
    return (
      <div className="stack">
        <ErrorState
          headingLevel={2}
          message={error}
          onRetry={onRetry}
          isRetrying={isRetrying}
        />
      </div>
    );
  }

  if (!conversation) {
    return (
      <EmptyState
        headingLevel={2}
        message="Chọn một hội thoại trong danh sách để xem lịch sử tư vấn và gửi tin nhắn."
      />
    );
  }

  const handleSendMessage = async (values) => {
    if (inFlightMessageRef.current) return;
    inFlightMessageRef.current = true;
    clearErrors('root.server');

    try {
      await onSendMessage({ content: values.content.trim() });
      reset({ content: '' });
    } catch (err) {
      applyApiErrorToForm(err, {
        setError,
        setFocus,
        supportedFields: MESSAGE_FIELDS,
        alertRef: messageAlertRef,
        fallbackMessage: NETWORK_ERROR_MESSAGE,
      });
    } finally {
      inFlightMessageRef.current = false;
    }
  };

  const isCompletedConversation = conversation.status === 'Hoàn thành';
  const effectiveBookingStatus = bookingStatus || conversation.bookingStatus || null;
  const hideDepositPolicy =
    isCompletedConversation ||
    effectiveBookingStatus === 'Đã hủy' ||
    effectiveBookingStatus === 'Hoàn thành';

  return (
    <section
      className="surface stack chat-thread-panel"
      aria-labelledby={`thread-title-${conversation.id}`}
    >
      <div className="panel-heading">
        <div className="stack" style={{ gap: '0.25rem' }}>
          <p className="eyebrow">HỘI THOẠI · {conversation.id}</p>
          <h2 id={`thread-title-${conversation.id}`}>{conversation.packageName}</h2>
          <p className="muted">
            Khách hàng: <strong>{conversation.customerName}</strong> · Mong muốn ban đầu:{' '}
            {formatDateVi(conversation.preferredDate)} lúc {conversation.preferredTime}
          </p>
        </div>
        <span className={getStatusBadgeClass(conversation.status)}>{conversation.status}</span>
      </div>

      {statusAnnouncement && (
        <p className="demo-announcement" role="status" aria-live="polite">
          {statusAnnouncement}
        </p>
      )}

      {conversation.bookingId && (
        <div className="chat-booking-banner">
          <div className="stack" style={{ gap: '0.25rem' }}>
            <p>
              <strong>Đã tạo booking: {conversation.bookingId}</strong>
            </p>
            {!hideDepositPolicy && (
              <p className="muted">
                Lịch chụp chỉ được giữ chính thức sau khi hoàn tất thanh toán cọc 30%.
              </p>
            )}
          </div>
          {viewerRole === 'customer' && (
            <Link className="button button-secondary" to="/my-bookings">
              Xem lịch chụp của tôi
            </Link>
          )}
        </div>
      )}

      <ProposalCard
        conversation={conversation}
        viewerRole={viewerRole}
        onRespondProposal={onRespondProposal}
        hideDepositPolicy={hideDepositPolicy}
      />

      {adminActionsSlot}

      <div className="stack">
        <h3>Lịch sử tin nhắn</h3>
        {messages.length === 0 ? (
          <EmptyState headingLevel={4} message="Hội thoại này hiện chưa có tin nhắn nào." />
        ) : (
          <ol className="chat-message-list" aria-label="Danh sách tin nhắn trong hội thoại">
            {messages.map((msg) => {
              const isOwnRole = msg.senderRole === viewerRole;
              return (
                <li
                  key={msg.id}
                  className={`chat-message-item ${isOwnRole ? 'is-self' : 'is-peer'}`}
                >
                  <div className="chat-message-meta">
                    <strong>
                      {msg.senderName}{' '}
                      <span className="muted">
                        ({msg.senderRole === 'admin' ? 'Studio Admin' : 'Khách hàng'})
                      </span>
                    </strong>
                    <span className="muted">{formatTimestampVi(msg.createdAt)}</span>
                  </div>
                  <p className="chat-message-body">{msg.content}</p>
                </li>
              );
            })}
          </ol>
        )}
      </div>

      {isCompletedConversation ? (
        <div className="chat-info-box stack" role="status" data-conversation-completed-notice="true">
          <p>
            Hội thoại này đã hoàn thành. Vui lòng gửi yêu cầu đặt lịch mới để mở hội thoại mới.
          </p>
          {viewerRole === 'customer' ? (
            <div>
              <Link className="button button-secondary" to="/chat">
                Mở hội thoại mới
              </Link>
            </div>
          ) : (
            <p className="muted">
              Khách hàng cần gửi yêu cầu đặt lịch mới từ trang Tư vấn để mở hội thoại mới.
            </p>
          )}
        </div>
      ) : (
        <form className="stack chat-composer-form" onSubmit={handleSubmit(handleSendMessage)} noValidate>
          {errors.root?.server?.message && (
            <div ref={messageAlertRef} className="form-alert" role="alert" tabIndex={-1}>
              <p>{errors.root.server.message}</p>
            </div>
          )}

          <div className="form-field">
            <label htmlFor={`chat-message-input-${conversation.id}`}>
              <strong>
                {viewerRole === 'admin' ? 'Phản hồi khách hàng' : 'Gửi tin nhắn cho Studio'}
              </strong>
            </label>
            <textarea
              id={`chat-message-input-${conversation.id}`}
              className="form-input chat-textarea"
              rows={3}
              placeholder={
                viewerRole === 'admin'
                  ? 'Nhập nội dung tư vấn cho khách hàng…'
                  : 'Nhập câu hỏi hoặc yêu cầu trao đổi với Studio…'
              }
              aria-invalid={Boolean(errors.content)}
              aria-describedby={
                errors.content ? `chat-message-error-${conversation.id}` : undefined
              }
              {...register('content', { validate: validateChatMessageContent })}
            />
            {errors.content?.message && (
              <p id={`chat-message-error-${conversation.id}`} className="field-error" role="alert">
                {errors.content.message}
              </p>
            )}
          </div>

          <div className="chat-form-actions">
            <button className="button" type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Đang gửi tin nhắn…' : 'Gửi tin nhắn'}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
