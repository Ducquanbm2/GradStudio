import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { ApiError } from '../api/client.js';
import {
  createConversationApi,
  getConversationDetailApi,
  listConversationsApi,
  respondProposalApi,
  sendConversationMessageApi,
} from '../api/chat.js';
import ChatThread from '../components/ChatThread.jsx';
import { EmptyState, ErrorState, Loading } from '../components/StateViews.jsx';
import { useCatalogue } from '../hooks/useCatalogue.js';
import { formatCurrencyVnd, formatDateVi } from '../utils/formatters.js';
import {
  validateBookingMessage,
  validatePreferredDate,
  validatePreferredTime,
} from '../utils/chatValidation.js';

const NETWORK_ERROR_MESSAGE = 'Không thể kết nối máy chủ. Vui lòng thử lại.';
const BOOKING_REQUEST_FIELDS = new Set([
  'packageId',
  'preferredDate',
  'preferredTime',
  'extraIds',
  'message',
]);

function getStatusBadgeClass(status) {
  if (status === 'Đã chốt lịch' || status === 'Hoàn thành') return 'status agreed';
  return 'status';
}

export default function CustomerChat() {
  const { conversationId: routeConversationId } = useParams();
  const [searchParams] = useSearchParams();
  const preselectedPackageId = searchParams.get('packageId') || '';
  const navigate = useNavigate();

  const {
    catalogue,
    isLoading: isCatalogueLoading,
    isRetrying: isCatalogueRetrying,
    error: catalogueError,
    retry: retryCatalogue,
  } = useCatalogue();
  const packages = Array.isArray(catalogue?.packages) ? catalogue.packages : [];
  const extras = Array.isArray(catalogue?.extras) ? catalogue.extras : [];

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
  const [statusAnnouncement, setStatusAnnouncement] = useState('');

  const listInFlightRef = useRef(false);
  const listRequestIdRef = useRef(0);
  const detailInFlightIdRef = useRef(null);
  const detailRequestIdRef = useRef(0);
  const seededDetailCacheRef = useRef(null);

  const requestFormInFlightRef = useRef(false);
  const requestAlertRef = useRef(null);
  const dateInputRef = useRef(null);
  const timeInputRef = useRef(null);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    getValues,
    setError,
    clearErrors,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      packageId: preselectedPackageId,
      preferredDate: '',
      preferredTime: '',
      extraIds: [],
      message: '',
    },
  });

  useEffect(() => {
    if (!packages.length) return;
    const currentPkg = getValues('packageId');
    if (preselectedPackageId && packages.some((p) => p.id === preselectedPackageId)) {
      if (currentPkg !== preselectedPackageId) {
        setValue('packageId', preselectedPackageId, { shouldValidate: false });
      }
      return;
    }
    if (!currentPkg || !packages.some((p) => p.id === currentPkg)) {
      setValue('packageId', packages[0].id, { shouldValidate: false });
    }
  }, [packages, preselectedPackageId, getValues, setValue]);

  const loadConversationList = useCallback(async ({ isRetry = false, signal } = {}) => {
    if (listInFlightRef.current) return;
    listInFlightRef.current = true;
    const reqId = ++listRequestIdRef.current;

    setListError(null);
    setIsListLoading(true);
    setIsListRetrying(isRetry);

    try {
      const data = await listConversationsApi({ signal });
      if (reqId !== listRequestIdRef.current) return;
      const items = Array.isArray(data?.conversations) ? data.conversations : [];
      setConversations(items);
    } catch (err) {
      if (err?.name === 'AbortError' || reqId !== listRequestIdRef.current) return;
      setListError(err instanceof ApiError ? err.message : NETWORK_ERROR_MESSAGE);
    } finally {
      if (reqId === listRequestIdRef.current) {
        setIsListLoading(false);
        setIsListRetrying(false);
      }
      listInFlightRef.current = false;
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadConversationList({ isRetry: false, signal: controller.signal });
    return () => {
      controller.abort();
      listInFlightRef.current = false;
    };
  }, [loadConversationList]);

  const targetConversationId = routeConversationId || conversations[0]?.id || '';

  const loadConversationDetail = useCallback(
    async (convId, { isRetry = false, signal } = {}) => {
      if (!convId) {
        setActiveConversation(null);
        setActiveMessages([]);
        setDetailError(null);
        setDetailNotFound(false);
        setIsDetailLoading(false);
        setIsDetailRetrying(false);
        return;
      }

      if (seededDetailCacheRef.current?.conversation?.id === convId) {
        const cached = seededDetailCacheRef.current;
        seededDetailCacheRef.current = null;
        setActiveConversation(cached.conversation);
        setActiveMessages(cached.messages);
        setDetailError(null);
        setDetailNotFound(false);
        setIsDetailLoading(false);
        setIsDetailRetrying(false);
        return;
      }

      if (detailInFlightIdRef.current === convId) return;
      detailInFlightIdRef.current = convId;
      const reqId = ++detailRequestIdRef.current;

      setDetailError(null);
      setDetailNotFound(false);
      setIsDetailLoading(true);
      setIsDetailRetrying(isRetry);

      try {
        const data = await getConversationDetailApi(convId, { signal });
        if (reqId !== detailRequestIdRef.current) return;
        setActiveConversation(data?.conversation || null);
        setActiveMessages(Array.isArray(data?.messages) ? data.messages : []);
      } catch (err) {
        if (err?.name === 'AbortError' || reqId !== detailRequestIdRef.current) return;
        if (err instanceof ApiError && err.status === 404) {
          setActiveConversation(null);
          setActiveMessages([]);
          setDetailNotFound(true);
          setDetailError(err.message);
        } else {
          setDetailError(err instanceof ApiError ? err.message : NETWORK_ERROR_MESSAGE);
        }
      } finally {
        if (reqId === detailRequestIdRef.current) {
          setIsDetailLoading(false);
          setIsDetailRetrying(false);
        }
        if (detailInFlightIdRef.current === convId) {
          detailInFlightIdRef.current = null;
        }
      }
    },
    [],
  );

  useEffect(() => {
    if (!routeConversationId && isListLoading) return undefined;
    const controller = new AbortController();
    loadConversationDetail(targetConversationId, {
      isRetry: false,
      signal: controller.signal,
    });
    return () => {
      controller.abort();
      detailInFlightIdRef.current = null;
    };
  }, [targetConversationId, routeConversationId, isListLoading, loadConversationDetail]);

  const dateField = register('preferredDate', {
    validate: (value) =>
      validatePreferredDate(value, dateInputRef.current?.validity?.badInput === true),
  });

  const timeField = register('preferredTime', {
    validate: (value) =>
      validatePreferredTime(value, timeInputRef.current?.validity?.badInput === true),
  });

  const handleCreateBookingRequest = async (values) => {
    if (requestFormInFlightRef.current) return;
    requestFormInFlightRef.current = true;
    clearErrors('root.server');
    setStatusAnnouncement('');

    try {
      const rawExtras = Array.isArray(values.extraIds)
        ? values.extraIds.filter(Boolean)
        : values.extraIds
          ? [values.extraIds]
          : [];
      const uniqueExtras = Array.from(new Set(rawExtras));

      const data = await createConversationApi({
        packageId: values.packageId,
        preferredDate: values.preferredDate.trim(),
        preferredTime: values.preferredTime.trim(),
        extraIds: uniqueExtras,
        message: values.message.trim(),
      });

      const createdConv = data?.conversation;
      const createdMessages = Array.isArray(data?.messages) ? data.messages : [];

      if (createdConv) {
        setConversations((prev) => [
          createdConv,
          ...prev.filter((item) => item.id !== createdConv.id),
        ]);
        seededDetailCacheRef.current = {
          conversation: createdConv,
          messages: createdMessages,
        };
        setActiveConversation(createdConv);
        setActiveMessages(createdMessages);
        setDetailError(null);
        setDetailNotFound(false);
        setStatusAnnouncement(
          `Đã gửi yêu cầu đặt lịch ${createdConv.id} (${createdConv.status}). Studio sẽ phản hồi sớm nhất.`,
        );
        reset({
          packageId: values.packageId,
          preferredDate: '',
          preferredTime: '',
          extraIds: [],
          message: '',
        });
        navigate(`/chat/${createdConv.id}`);
      }
    } catch (err) {
      if (err instanceof ApiError) {
        let firstField = null;
        const extraMessages = [];
        Object.entries(err.fields || {}).forEach(([field, msg]) => {
          if (BOOKING_REQUEST_FIELDS.has(field)) {
            setError(field, { type: 'server', message: msg });
            if (!firstField) firstField = field;
          } else if (msg) {
            extraMessages.push(msg);
          }
        });
        setError('root.server', {
          type: 'server',
          message: [err.message, ...extraMessages].filter(Boolean).join(' '),
        });
        if (firstField) {
          setFocus(firstField);
        } else {
          setTimeout(() => requestAlertRef.current?.focus(), 0);
        }
      } else {
        setError('root.server', { type: 'network', message: NETWORK_ERROR_MESSAGE });
        setTimeout(() => requestAlertRef.current?.focus(), 0);
      }
    } finally {
      requestFormInFlightRef.current = false;
    }
  };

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
    }
    setStatusAnnouncement('Đã gửi tin nhắn cho Studio.');
  };

  const handleRespondProposal = async ({ decision, note }) => {
    if (!activeConversation) return;
    setStatusAnnouncement('');
    const data = await respondProposalApi(activeConversation.id, {
      decision,
      ...(note ? { note } : {}),
    });
    const newMsg = data?.message;
    const updatedConv = data?.conversation;

    if (newMsg) {
      setActiveMessages((prev) => [...prev, newMsg]);
    }
    if (updatedConv) {
      const mergedLastMessage = newMsg?.content || activeConversation.lastMessage;
      setActiveConversation((prev) =>
        prev
          ? {
              ...prev,
              status: updatedConv.status,
              proposal: updatedConv.proposal,
              updatedAt: updatedConv.updatedAt,
              lastMessage: mergedLastMessage,
            }
          : prev,
      );
      setConversations((prev) =>
        prev.map((item) =>
          item.id === updatedConv.id
            ? {
                ...item,
                status: updatedConv.status,
                proposal: updatedConv.proposal,
                updatedAt: updatedConv.updatedAt,
                lastMessage: mergedLastMessage,
              }
            : item,
        ),
      );
      setStatusAnnouncement(
        decision === 'accepted'
          ? 'Đã đồng ý khung giờ đề xuất. Hội thoại đã chuyển sang Đã chốt lịch để Studio tạo booking.'
          : 'Đã từ chối khung giờ đề xuất. Studio sẽ tư vấn khung giờ khác phù hợp hơn.',
      );
    }
  };

  const isBookingSubmitDisabled = isSubmitting || packages.length === 0;

  return (
    <div className="chat-page">
      <header className="surface stack chat-page-header">
        <p className="eyebrow">TƯ VẤN TRỰC TUYẾN &amp; YÊU CẦU ĐẶT LỊCH</p>
        <h1 id="customer-chat-title">Tư vấn &amp; Đặt lịch chụp</h1>
        <p className="muted">
          Trao đổi trực tiếp với điều phối viên GradStudio, gửi yêu cầu khung giờ mong muốn và xác
          nhận lịch chụp đề xuất. Lưu ý: lịch chụp chỉ được giữ chính thức sau khi hoàn tất cọc 30%.
        </p>
      </header>

      <div className="chat-workspace">
        <div className="stack chat-sidebar">
          <section className="surface stack" aria-labelledby="customer-conv-list-title">
            <div className="panel-heading">
              <div className="stack" style={{ gap: '0.25rem' }}>
                <p className="eyebrow">HỘP THƯ CỦA BẠN</p>
                <h2 id="customer-conv-list-title">Danh sách hội thoại</h2>
              </div>
              <span className="record-code">{conversations.length} hội thoại</span>
            </div>

            {isListLoading && (
              <Loading
                headingLevel={3}
                message={
                  isListRetrying
                    ? 'Đang thử lại danh sách hội thoại…'
                    : 'Đang tải danh sách hội thoại…'
                }
              />
            )}

            {!isListLoading && listError && (
              <ErrorState
                headingLevel={3}
                message={listError}
                onRetry={() => loadConversationList({ isRetry: true })}
                isRetrying={isListRetrying}
              />
            )}

            {!isListLoading && !listError && conversations.length === 0 && (
              <EmptyState
                headingLevel={3}
                message="Bạn chưa có hội thoại nào với Studio. Hãy điền biểu mẫu Yêu cầu đặt lịch mới bên dưới để bắt đầu tư vấn."
              />
            )}

            {!isListLoading && !listError && conversations.length > 0 && (
              <ul className="chat-conv-list" aria-label="Các hội thoại của bạn">
                {conversations.map((conv) => {
                  const isSelected = conv.id === targetConversationId;
                  return (
                    <li key={conv.id}>
                      <Link
                        to={`/chat/${conv.id}`}
                        className={`chat-conv-link ${isSelected ? 'is-active' : ''}`}
                        aria-current={isSelected ? 'page' : undefined}
                      >
                        <div className="chat-conv-top">
                          <span className="record-code">{conv.id}</span>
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

          <section className="surface stack" aria-labelledby="booking-request-title">
            <div className="stack" style={{ gap: '0.25rem' }}>
              <p className="eyebrow">YÊU CẦU MỚI</p>
              <h2 id="booking-request-title">Gửi Booking Request</h2>
              <p className="muted">
                Chọn gói chụp, ngày giờ mong muốn và dịch vụ bổ sung để Studio kiểm tra lịch tài
                nguyên cho bạn.
              </p>
            </div>

            {isCatalogueLoading && (
              <Loading
                headingLevel={3}
                message={
                  isCatalogueRetrying
                    ? 'Đang thử lại danh sách gói chụp…'
                    : 'Đang tải danh sách gói chụp…'
                }
              />
            )}

            {!isCatalogueLoading && catalogueError && (
              <ErrorState
                headingLevel={3}
                message={catalogueError}
                onRetry={retryCatalogue}
                isRetrying={isCatalogueRetrying}
              />
            )}

            {!isCatalogueLoading && !catalogueError && (
              <form
                className="stack"
                onSubmit={handleSubmit(handleCreateBookingRequest)}
                noValidate
              >
                {errors.root?.server?.message && (
                  <div ref={requestAlertRef} className="form-alert" role="alert" tabIndex={-1}>
                    <p>{errors.root.server.message}</p>
                  </div>
                )}

                {packages.length === 0 && (
                  <div className="chat-info-box" role="status">
                    <p>
                      Hiện chưa có gói chụp nào được công bố trong danh mục, nên nút{' '}
                      <strong>Gửi yêu cầu đặt lịch</strong> tạm thời không khả dụng.
                    </p>
                  </div>
                )}

                <div className="form-field">
                  <label htmlFor="req-package">
                    <strong>Gói chụp</strong>
                  </label>
                  <select
                    id="req-package"
                    className="form-input"
                    disabled={packages.length === 0}
                    aria-invalid={Boolean(errors.packageId)}
                    aria-describedby={errors.packageId ? 'req-package-error' : undefined}
                    {...register('packageId', {
                      required: 'Vui lòng chọn gói chụp.',
                    })}
                  >
                    {packages.length === 0 ? (
                      <option value="">Chưa có gói chụp khả dụng</option>
                    ) : (
                      packages.map((pkg) => (
                        <option key={pkg.id} value={pkg.id}>
                          {pkg.name} — {formatCurrencyVnd(pkg.price)} (cọc 30%:{' '}
                          {formatCurrencyVnd(pkg.depositAmount)})
                        </option>
                      ))
                    )}
                  </select>
                  {errors.packageId?.message && (
                    <p id="req-package-error" className="field-error" role="alert">
                      {errors.packageId.message}
                    </p>
                  )}
                </div>

                <div className="chat-date-time-grid">
                  <div className="form-field">
                    <label htmlFor="req-date">
                      <strong>Ngày chụp mong muốn</strong>
                    </label>
                    <input
                      id="req-date"
                      type="date"
                      className="form-input"
                      {...dateField}
                      ref={(node) => {
                        dateInputRef.current = node;
                        dateField.ref(node);
                      }}
                      aria-invalid={Boolean(errors.preferredDate)}
                      aria-describedby={errors.preferredDate ? 'req-date-error' : undefined}
                    />
                    {errors.preferredDate?.message && (
                      <p id="req-date-error" className="field-error" role="alert">
                        {errors.preferredDate.message}
                      </p>
                    )}
                  </div>

                  <div className="form-field">
                    <label htmlFor="req-time">
                      <strong>Giờ chụp mong muốn</strong>
                    </label>
                    <input
                      id="req-time"
                      type="time"
                      className="form-input"
                      {...timeField}
                      ref={(node) => {
                        timeInputRef.current = node;
                        timeField.ref(node);
                      }}
                      aria-invalid={Boolean(errors.preferredTime)}
                      aria-describedby={errors.preferredTime ? 'req-time-error' : undefined}
                    />
                    {errors.preferredTime?.message && (
                      <p id="req-time-error" className="field-error" role="alert">
                        {errors.preferredTime.message}
                      </p>
                    )}
                  </div>
                </div>

                {extras.length > 0 && (
                  <fieldset className="chat-fieldset">
                    <legend className="chat-legend">Dịch vụ bổ sung (không bắt buộc)</legend>
                    <div className="chat-checkbox-group">
                      {extras.map((extra) => (
                        <label
                          key={extra.id}
                          className="chat-checkbox-option"
                          htmlFor={`req-extra-${extra.id}`}
                        >
                          <input
                            id={`req-extra-${extra.id}`}
                            type="checkbox"
                            value={extra.id}
                            {...register('extraIds')}
                          />
                          <span>
                            {extra.name} (+{formatCurrencyVnd(extra.price)}
                            {extra.unit || ''})
                          </span>
                        </label>
                      ))}
                    </div>
                    {errors.extraIds?.message && (
                      <p className="field-error" role="alert">
                        {errors.extraIds.message}
                      </p>
                    )}
                  </fieldset>
                )}

                <div className="form-field">
                  <label htmlFor="req-message">
                    <strong>Nội dung tư vấn &amp; yêu cầu</strong>
                  </label>
                  <textarea
                    id="req-message"
                    className="form-input chat-textarea"
                    rows={3}
                    placeholder="Ví dụ: Mình muốn đặt lịch chụp tốt nghiệp cá nhân kèm make-up buổi sáng, nhờ Studio kiểm tra lịch giúp mình."
                    aria-invalid={Boolean(errors.message)}
                    aria-describedby={errors.message ? 'req-message-error' : undefined}
                    {...register('message', { validate: validateBookingMessage })}
                  />
                  {errors.message?.message && (
                    <p id="req-message-error" className="field-error" role="alert">
                      {errors.message.message}
                    </p>
                  )}
                </div>

                <button className="button" type="submit" disabled={isBookingSubmitDisabled}>
                  {isSubmitting ? 'Đang gửi yêu cầu…' : 'Gửi yêu cầu đặt lịch'}
                </button>
              </form>
            )}
          </section>
        </div>

        <div className="chat-main-column">
          {detailNotFound ? (
            <section className="surface stack" aria-labelledby="conv-not-found-title" role="alert">
              <p className="eyebrow">KHÔNG TÌM THẤY HỘI THOẠI</p>
              <h2 id="conv-not-found-title">Hội thoại không tồn tại</h2>
              <p className="muted">
                {detailError || 'Mã hội thoại bạn mở không tồn tại hoặc không thuộc tài khoản này.'}
              </p>
              <div>
                <Link className="button" to="/chat">
                  Xem danh sách hội thoại của tôi
                </Link>
              </div>
            </section>
          ) : !targetConversationId && isListLoading ? (
            <Loading headingLevel={2} message="Đang tải hội thoại gần nhất…" />
          ) : !targetConversationId && listError ? (
            <ErrorState
              headingLevel={2}
              message={listError}
              onRetry={() => loadConversationList({ isRetry: true })}
              isRetrying={isListRetrying}
            />
          ) : (
            <ChatThread
              conversation={activeConversation}
              messages={activeMessages}
              isLoading={isDetailLoading}
              isRetrying={isDetailRetrying}
              error={detailError}
              onRetry={() => loadConversationDetail(targetConversationId, { isRetry: true })}
              viewerRole="customer"
              onSendMessage={handleSendMessage}
              onRespondProposal={handleRespondProposal}
              statusAnnouncement={statusAnnouncement}
            />
          )}
        </div>
      </div>
    </div>
  );
}
