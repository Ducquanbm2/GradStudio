import { query } from '../db/pool.js';
import { notFound } from '../utils/appError.js';

function mapStudio(row, settingsRow) {
  if (!row) {
    return null;
  }
  const openingHours =
    settingsRow?.opening_start && settingsRow?.opening_end
      ? `${String(settingsRow.opening_start).trim()}–${String(settingsRow.opening_end).trim()}`
      : row.opening_hours;
  return {
    name: row.name,
    tagline: row.tagline,
    address: row.address,
    openingHours,
    holdPolicy: row.hold_policy,
  };
}

function mapService(row) {
  return {
    id: row.id,
    name: row.name,
    startingPrice: row.starting_price,
    unit: row.unit,
    description: row.description,
  };
}

function mapPackage(row) {
  return {
    id: row.id,
    serviceId: row.service_id,
    name: row.name,
    shootType: row.shoot_type,
    durationHours: row.duration_hours,
    editedPhotosLimit: row.edited_photos_limit,
    price: row.price,
    depositRate: row.deposit_rate,
    depositAmount: row.deposit_amount,
    remainingAmount: row.remaining_amount,
    description: row.description,
    includes: Array.isArray(row.includes) ? row.includes : [],
  };
}

function mapExtra(row) {
  return {
    id: row.id,
    name: row.name,
    price: row.price,
    unit: row.unit,
    description: row.description,
  };
}

function mapSamplePhoto(row) {
  return {
    id: row.id,
    serviceId: row.service_id,
    title: row.title,
    imageUrl: row.image_url,
    alt: row.alt,
  };
}

function mapReview(row) {
  return {
    id: row.id,
    author: row.author,
    packageName: row.package_name,
    rating: row.rating,
    comment: row.comment,
    date: row.review_date,
  };
}

export async function getCatalogue({ serviceId } = {}) {
  const packagesQuery = serviceId
    ? query(
        `SELECT id, service_id, name, shoot_type, duration_hours, edited_photos_limit,
                price, deposit_rate, deposit_amount, remaining_amount, description, includes
         FROM packages
         WHERE service_id = $1
         ORDER BY sort_order ASC, id ASC`,
        [serviceId],
      )
    : query(
        `SELECT id, service_id, name, shoot_type, duration_hours, edited_photos_limit,
                price, deposit_rate, deposit_amount, remaining_amount, description, includes
         FROM packages
         ORDER BY sort_order ASC, id ASC`,
      );

  const samplePhotosQuery = serviceId
    ? query(
        `SELECT id, service_id, title, image_url, alt
         FROM sample_photos
         WHERE service_id = $1
         ORDER BY sort_order ASC, id ASC`,
        [serviceId],
      )
    : query(
        `SELECT id, service_id, title, image_url, alt
         FROM sample_photos
         ORDER BY sort_order ASC, id ASC`,
      );

  const [
    studioResult,
    settingsResult,
    servicesResult,
    packagesResult,
    extrasResult,
    photosResult,
    reviewsResult,
  ] = await Promise.all([
    query(
      `SELECT name, tagline, address, opening_hours, hold_policy
       FROM studio_info
       WHERE id = $1
       LIMIT 1`,
      [1],
    ),
    query(
      `SELECT opening_start, opening_end
       FROM system_settings
       WHERE id = $1
       LIMIT 1`,
      [1],
    ),
    query(
      `SELECT id, name, starting_price, unit, description
       FROM services
       ORDER BY sort_order ASC, id ASC`,
    ),
    packagesQuery,
    query(
      `SELECT id, name, price, unit, description
       FROM extras
       ORDER BY sort_order ASC, id ASC`,
    ),
    samplePhotosQuery,
    query(
      `SELECT id, author, package_name, rating, comment, review_date
       FROM reviews
       ORDER BY review_date DESC, id ASC`,
    ),
  ]);

  return {
    studio: mapStudio(studioResult.rows[0], settingsResult.rows[0]),
    services: servicesResult.rows.map(mapService),
    packages: packagesResult.rows.map(mapPackage),
    extras: extrasResult.rows.map(mapExtra),
    samplePhotos: photosResult.rows.map(mapSamplePhoto),
    reviews: reviewsResult.rows.map(mapReview),
  };
}

export async function getPackageById(packageId) {
  const { rows } = await query(
    `SELECT id, service_id, name, shoot_type, duration_hours, edited_photos_limit,
            price, deposit_rate, deposit_amount, remaining_amount, description, includes
     FROM packages
     WHERE id = $1
     LIMIT 1`,
    [packageId],
  );

  if (!rows[0]) {
    throw notFound('Không tìm thấy gói chụp được yêu cầu.');
  }

  return mapPackage(rows[0]);
}

export default {
  getCatalogue,
  getPackageById,
};
