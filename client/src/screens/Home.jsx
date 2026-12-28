import { useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import { EmptyState, ErrorState, Loading } from '../components/StateViews.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useCatalogue } from '../hooks/useCatalogue.js';
import { getRoleHomeCta } from '../utils/authRouting.js';
import { formatCurrencyVnd, formatDateVi } from '../utils/formatters.js';

const SERVICE_ICONS = new Set(['class', 'graduation', 'portrait']);

function SamplePhotoCard({ photo }) {
  const [hasImageError, setHasImageError] = useState(false);

  return (
    <li>
      <figure className="hero-figure home-photo-card">
        {hasImageError ? (
          <div className="home-photo-fallback" role="status">
            <p className="muted">Không thể tải ảnh mẫu từ máy chủ.</p>
          </div>
        ) : (
          <img
            className="studio-photo"
            src={photo.imageUrl}
            alt={photo.alt || photo.title}
            loading="lazy"
            onError={() => setHasImageError(true)}
          />
        )}
        <figcaption>
          <span className="role-dot" aria-hidden="true" />
          <span>{photo.title}</span>
        </figcaption>
      </figure>
    </li>
  );
}

function HeroAuthAction() {
  const { isAuthenticated, isLoading, role, sessionError } = useAuth();

  if (isLoading || sessionError) return null;

  if (!isAuthenticated) {
    return (
      <div className="home-hero-actions">
        <Link className="button" to="/login">
          Đăng nhập <Icon name="arrow" />
        </Link>
      </div>
    );
  }

  const roleCta = getRoleHomeCta(role);
  if (!roleCta) return null;

  return (
    <div className="home-hero-actions">
      <Link className="button" to={roleCta.to}>
        {roleCta.label} <Icon name="arrow" />
      </Link>
    </div>
  );
}

export default function Home() {
  const { isAuthenticated, role } = useAuth();
  const { catalogue, isLoading, isRetrying, error, retry } = useCatalogue();
  const canRequestPackage = !isAuthenticated || role === 'customer';
  const studio = catalogue?.studio || null;
  const services = Array.isArray(catalogue?.services) ? catalogue.services : [];
  const packages = Array.isArray(catalogue?.packages) ? catalogue.packages : [];
  const extras = Array.isArray(catalogue?.extras) ? catalogue.extras : [];
  const samplePhotos = Array.isArray(catalogue?.samplePhotos) ? catalogue.samplePhotos : [];
  const reviews = Array.isArray(catalogue?.reviews) ? catalogue.reviews : [];

  return (
    <div className="home-page">
      <section className="hero" aria-labelledby="home-title">
        <div className="hero-copy stack">
          <p className="eyebrow">{studio?.name ? `${studio.name} · STUDIO` : 'GRADSTUDIO'}</p>
          <h1 id="home-title">
            Lưu ngày tốt nghiệp <span>theo cách của bạn</span>
          </h1>
          {studio?.tagline && <p className="intro">{studio.tagline}</p>}
          <HeroAuthAction />
        </div>

        {studio && (
          <aside className="surface stack home-studio-card" aria-labelledby="studio-info-title">
            <h2 id="studio-info-title">Thông tin studio &amp; giữ lịch</h2>
            <dl className="facts home-studio-facts">
              <div className="fact">
                <dt>Địa điểm</dt>
                <dd>{studio.address}</dd>
              </div>
              <div className="fact">
                <dt>Giờ mở cửa</dt>
                <dd>{studio.openingHours}</dd>
              </div>
              <div className="fact home-fact-wide">
                <dt>Chính sách giữ lịch</dt>
                <dd>{studio.holdPolicy}</dd>
              </div>
            </dl>
          </aside>
        )}
      </section>

      {isLoading && (
        <Loading
          headingLevel={2}
          message={isRetrying ? 'Đang thử lại danh mục dịch vụ…' : 'Đang tải danh mục dịch vụ…'}
        />
      )}

      {!isLoading && error && (
        <ErrorState headingLevel={2} message={error} onRetry={retry} isRetrying={isRetrying} />
      )}

      {!isLoading && !error && catalogue && (
        <>
          <section className="stack" aria-labelledby="home-services-title">
            <div className="section-heading">
              <div>
                <p className="eyebrow">DANH MỤC</p>
                <h2 id="home-services-title">Dịch vụ chụp ảnh</h2>
              </div>
              <p className="muted">Giá tham khảo theo từng nhóm dịch vụ.</p>
            </div>
            {services.length === 0 ? (
              <EmptyState headingLevel={3} message="Hiện chưa có nhóm dịch vụ nào được mở." />
            ) : (
              <ul className="service-grid">
                {services.map(({ id, name, startingPrice, unit, description }) => (
                  <li
                    key={id}
                    className={`surface service-card ${id === 'graduation' ? 'service-graduation' : ''}`}
                  >
                    <span className="icon-tile">
                      <Icon name={SERVICE_ICONS.has(id) ? id : 'frame'} />
                    </span>
                    <h3>{name}</h3>
                    <p className="muted">{description}</p>
                    <p className="price">
                      Từ{' '}
                      <strong>
                        {formatCurrencyVnd(startingPrice)}
                        {unit || ''}
                      </strong>
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="stack" aria-labelledby="home-packages-title">
            <div className="section-heading">
              <div>
                <p className="eyebrow">CHI TIẾT GÓI</p>
                <h2 id="home-packages-title">Gói chụp công bố</h2>
              </div>
              <p className="muted">Thời lượng, số ảnh chỉnh sửa và mức cọc 30% theo quy định.</p>
            </div>
            {packages.length === 0 ? (
              <EmptyState headingLevel={3} message="Hiện chưa có gói chụp nào được công bố." />
            ) : (
              <ul className="home-card-grid">
                {packages.map((pkg) => {
                  const includes = Array.isArray(pkg.includes) ? pkg.includes : [];
                  return (
                    <li key={pkg.id} className="surface stack home-package-card">
                      <div className="stack home-card-header">
                        <p className="eyebrow">{pkg.shootType}</p>
                        <h3>{pkg.name}</h3>
                        <p className="muted">{pkg.description}</p>
                      </div>
                      <dl className="facts">
                        <div className="fact">
                          <dt>Thời lượng</dt>
                          <dd>{pkg.durationHours} giờ</dd>
                        </div>
                        <div className="fact">
                          <dt>Ảnh chỉnh sửa</dt>
                          <dd>Tối đa {pkg.editedPhotosLimit} ảnh</dd>
                        </div>
                        <div className="fact">
                          <dt>Giá gói</dt>
                          <dd>{formatCurrencyVnd(pkg.price)}</dd>
                        </div>
                        <div className="fact">
                          <dt>Đặt cọc ({pkg.depositRate}%)</dt>
                          <dd>{formatCurrencyVnd(pkg.depositAmount)}</dd>
                        </div>
                        <div className="fact">
                          <dt>Còn lại sau cọc</dt>
                          <dd>{formatCurrencyVnd(pkg.remainingAmount)}</dd>
                        </div>
                      </dl>
                      {includes.length > 0 && (
                        <div className="stack home-includes">
                          <h4>Quyền lợi bao gồm</h4>
                          <ul className="home-include-list">
                            {includes.map((item) => (
                              <li key={item}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {canRequestPackage && (
                        <div>
                          <Link
                            className="button button-secondary"
                            to={`/chat?packageId=${encodeURIComponent(pkg.id)}`}
                          >
                            Tư vấn &amp; Đặt lịch gói này
                          </Link>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="stack" aria-labelledby="home-extras-title">
            <div className="section-heading">
              <div>
                <p className="eyebrow">TÙY CHỌN THÊM</p>
                <h2 id="home-extras-title">Dịch vụ bổ sung</h2>
              </div>
              <p className="muted">
                Ghi nhận theo nhu cầu buổi chụp — giá booking luôn tính theo gói (không cộng thêm
                phí extras).
              </p>
            </div>
            {extras.length === 0 ? (
              <EmptyState headingLevel={3} message="Hiện chưa có dịch vụ bổ sung nào." />
            ) : (
              <ul className="home-card-grid">
                {extras.map(({ id, name, description }) => (
                  <li key={id} className="surface stack home-extra-card">
                    <h3>{name}</h3>
                    <p className="muted">{description}</p>
                    <p className="price">
                      <strong>Không tính thêm phí</strong>
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="stack" aria-labelledby="home-photos-title">
            <div className="section-heading">
              <div>
                <p className="eyebrow">KHÔNG GIAN STUDIO</p>
                <h2 id="home-photos-title">Ảnh mẫu</h2>
              </div>
              <p className="muted">Ảnh minh họa góc chụp thực tế tại studio.</p>
            </div>
            {samplePhotos.length === 0 ? (
              <EmptyState headingLevel={3} message="Hiện chưa có ảnh mẫu để hiển thị." />
            ) : (
              <ul className="home-card-grid">
                {samplePhotos.map((photo) => (
                  <SamplePhotoCard key={photo.id} photo={photo} />
                ))}
              </ul>
            )}
          </section>

          <section className="stack" aria-labelledby="home-reviews-title">
            <div className="section-heading">
              <div>
                <p className="eyebrow">PHẢN HỒI</p>
                <h2 id="home-reviews-title">Đánh giá từ khách hàng</h2>
              </div>
              <p className="muted">Nhận xét sau khi hoàn tất buổi chụp và nhận ảnh.</p>
            </div>
            {reviews.length === 0 ? (
              <EmptyState headingLevel={3} message="Chưa có đánh giá nào từ khách hàng." />
            ) : (
              <ul className="home-card-grid">
                {reviews.map(({ id, author, packageName, rating, comment, date }) => (
                  <li key={id} className="surface stack home-review-card">
                    <div className="panel-heading">
                      <div>
                        <h3>{author}</h3>
                        <p className="muted">{packageName}</p>
                      </div>
                      <p className="status">{rating}/5 điểm</p>
                    </div>
                    <p>{comment}</p>
                    <p className="muted">
                      Ngày đánh giá: <time dateTime={date}>{formatDateVi(date)}</time>
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
