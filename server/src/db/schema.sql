-- GradStudio PostgreSQL Schema (PA#4)
-- Covers all 33 API endpoints across docs/api/01..09*.md and business rules R1-R9 / S1-S5.

CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(40) PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(120) NOT NULL,
  password_hash TEXT NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('customer', 'staff', 'admin', 'superadmin')),
  specialty VARCHAR(80),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_lower ON users (LOWER(email));

CREATE TABLE IF NOT EXISTS studio_info (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  name VARCHAR(120) NOT NULL,
  tagline TEXT NOT NULL,
  address VARCHAR(255) NOT NULL,
  opening_hours VARCHAR(40) NOT NULL,
  hold_policy TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS services (
  id VARCHAR(40) PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  starting_price INTEGER NOT NULL CHECK (starting_price >= 0),
  unit VARCHAR(40) NOT NULL,
  description TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS packages (
  id VARCHAR(50) PRIMARY KEY,
  service_id VARCHAR(40) NOT NULL REFERENCES services(id) ON DELETE RESTRICT,
  name VARCHAR(120) NOT NULL,
  shoot_type VARCHAR(120) NOT NULL,
  duration_hours INTEGER NOT NULL CHECK (duration_hours > 0),
  edited_photos_limit INTEGER NOT NULL CHECK (edited_photos_limit > 0),
  price INTEGER NOT NULL CHECK (price > 0),
  deposit_rate INTEGER NOT NULL DEFAULT 30 CHECK (deposit_rate BETWEEN 1 AND 100),
  deposit_amount INTEGER NOT NULL CHECK (deposit_amount >= 0),
  remaining_amount INTEGER NOT NULL CHECK (remaining_amount >= 0),
  description TEXT NOT NULL,
  includes JSONB NOT NULL DEFAULT '[]'::jsonb,
  sort_order INTEGER NOT NULL DEFAULT 0,
  CHECK (deposit_amount + remaining_amount = price)
);

CREATE TABLE IF NOT EXISTS extras (
  id VARCHAR(40) PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  price INTEGER NOT NULL CHECK (price >= 0),
  unit VARCHAR(40) NOT NULL,
  description TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS sample_photos (
  id VARCHAR(40) PRIMARY KEY,
  service_id VARCHAR(40) NOT NULL REFERENCES services(id) ON DELETE CASCADE,
  title VARCHAR(160) NOT NULL,
  image_url VARCHAR(2048) NOT NULL,
  alt TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS reviews (
  id VARCHAR(40) PRIMARY KEY,
  author VARCHAR(120) NOT NULL,
  package_name VARCHAR(120) NOT NULL,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL,
  review_date DATE NOT NULL
);

CREATE TABLE IF NOT EXISTS rooms (
  id VARCHAR(40) PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS system_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  opening_start CHAR(5) NOT NULL CHECK (opening_start ~ '^(?:[01][0-9]|2[0-3]):[0-5][0-9]$'),
  opening_end CHAR(5) NOT NULL CHECK (opening_end ~ '^(?:[01][0-9]|2[0-3]):[0-5][0-9]$'),
  reminder_hours_before INTEGER NOT NULL DEFAULT 24 CHECK (reminder_hours_before BETWEEN 1 AND 168),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (opening_start < opening_end)
);

CREATE TABLE IF NOT EXISTS conversations (
  id VARCHAR(40) PRIMARY KEY,
  customer_id VARCHAR(40) NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  package_id VARCHAR(50) NOT NULL REFERENCES packages(id) ON DELETE RESTRICT,
  extra_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  preferred_date DATE NOT NULL,
  preferred_time CHAR(5) NOT NULL CHECK (preferred_time ~ '^(?:[01][0-9]|2[0-3]):[0-5][0-9]$'),
  status VARCHAR(30) NOT NULL DEFAULT 'Chưa trả lời'
    CHECK (status IN ('Chưa trả lời', 'Đang tư vấn', 'Đã chốt lịch', 'Hoàn thành')),
  last_message TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_conversations_customer ON conversations (customer_id);
CREATE INDEX IF NOT EXISTS idx_conversations_status ON conversations (status);

CREATE TABLE IF NOT EXISTS messages (
  id VARCHAR(40) PRIMARY KEY,
  conversation_id VARCHAR(40) NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id VARCHAR(40) NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  sender_role VARCHAR(20) NOT NULL CHECK (sender_role IN ('customer', 'admin')),
  content TEXT NOT NULL CHECK (CHAR_LENGTH(TRIM(content)) BETWEEN 1 AND 1000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_messages_conversation ON messages (conversation_id, created_at);

CREATE TABLE IF NOT EXISTS proposals (
  id VARCHAR(40) PRIMARY KEY,
  conversation_id VARCHAR(40) NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  proposal_date DATE NOT NULL,
  makeup_start CHAR(5) CHECK (makeup_start IS NULL OR makeup_start ~ '^(?:[01][0-9]|2[0-3]):[0-5][0-9]$'),
  makeup_end CHAR(5) CHECK (makeup_end IS NULL OR makeup_end ~ '^(?:[01][0-9]|2[0-3]):[0-5][0-9]$'),
  makeup_staff_id VARCHAR(40) REFERENCES users(id) ON DELETE RESTRICT,
  shoot_start CHAR(5) NOT NULL CHECK (shoot_start ~ '^(?:[01][0-9]|2[0-3]):[0-5][0-9]$'),
  shoot_end CHAR(5) NOT NULL CHECK (shoot_end ~ '^(?:[01][0-9]|2[0-3]):[0-5][0-9]$'),
  photographer_id VARCHAR(40) NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  room_id VARCHAR(40) NOT NULL REFERENCES rooms(id) ON DELETE RESTRICT,
  note VARCHAR(500) NOT NULL DEFAULT '',
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected')),
  customer_note VARCHAR(500),
  invalidation_reason VARCHAR(60),
  proposed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  responded_at TIMESTAMPTZ,
  CHECK (shoot_start < shoot_end),
  CHECK (
    (makeup_start IS NULL AND makeup_end IS NULL AND makeup_staff_id IS NULL)
    OR (
      makeup_start IS NOT NULL
      AND makeup_end IS NOT NULL
      AND makeup_staff_id IS NOT NULL
      AND makeup_start < makeup_end
      AND makeup_end <= shoot_start
    )
  )
);

ALTER TABLE proposals ADD COLUMN IF NOT EXISTS invalidation_reason VARCHAR(60);

CREATE INDEX IF NOT EXISTS idx_proposals_conversation ON proposals (conversation_id, proposed_at DESC);

CREATE TABLE IF NOT EXISTS bookings (
  id VARCHAR(40) PRIMARY KEY,
  conversation_id VARCHAR(40) UNIQUE REFERENCES conversations(id) ON DELETE SET NULL,
  customer_id VARCHAR(40) NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  package_id VARCHAR(50) NOT NULL REFERENCES packages(id) ON DELETE RESTRICT,
  shoot_type VARCHAR(120) NOT NULL,
  edited_photos_limit INTEGER NOT NULL CHECK (edited_photos_limit > 0),
  price INTEGER NOT NULL CHECK (price > 0),
  deposit_amount INTEGER NOT NULL CHECK (deposit_amount >= 0),
  remaining_amount INTEGER NOT NULL CHECK (remaining_amount >= 0),
  booking_date DATE NOT NULL,
  makeup_start CHAR(5) CHECK (makeup_start IS NULL OR makeup_start ~ '^(?:[01][0-9]|2[0-3]):[0-5][0-9]$'),
  makeup_end CHAR(5) CHECK (makeup_end IS NULL OR makeup_end ~ '^(?:[01][0-9]|2[0-3]):[0-5][0-9]$'),
  makeup_staff_id VARCHAR(40) REFERENCES users(id) ON DELETE RESTRICT,
  shoot_start CHAR(5) NOT NULL CHECK (shoot_start ~ '^(?:[01][0-9]|2[0-3]):[0-5][0-9]$'),
  shoot_end CHAR(5) NOT NULL CHECK (shoot_end ~ '^(?:[01][0-9]|2[0-3]):[0-5][0-9]$'),
  photographer_id VARCHAR(40) NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  room_id VARCHAR(40) NOT NULL REFERENCES rooms(id) ON DELETE RESTRICT,
  status VARCHAR(30) NOT NULL DEFAULT 'Chờ cọc 30%'
    CHECK (status IN ('Chờ cọc 30%', 'Đã đặt lịch', 'Hoàn thành', 'Đã hủy')),
  payment_status VARCHAR(30) NOT NULL DEFAULT 'Chờ cọc 30%'
    CHECK (payment_status IN ('Chờ cọc 30%', 'Đã cọc 30%', 'Đã thanh toán đủ')),
  deposit_reserved BOOLEAN NOT NULL DEFAULT FALSE,
  deposit_clash_reason TEXT,
  edit_staff_id VARCHAR(40) REFERENCES users(id),
  extra_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  hold_policy TEXT NOT NULL,
  final_link VARCHAR(500),
  cancel_reason VARCHAR(300),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (deposit_amount + remaining_amount = price),
  CHECK (shoot_start < shoot_end),
  CHECK (
    (makeup_start IS NULL AND makeup_end IS NULL AND makeup_staff_id IS NULL)
    OR (
      makeup_start IS NOT NULL
      AND makeup_end IS NOT NULL
      AND makeup_staff_id IS NOT NULL
      AND makeup_start < makeup_end
      AND makeup_end <= shoot_start
    )
  )
);

ALTER TABLE bookings ADD COLUMN IF NOT EXISTS deposit_reserved BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS deposit_clash_reason TEXT;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS edit_staff_id VARCHAR(40) REFERENCES users(id);
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS extra_ids JSONB NOT NULL DEFAULT '[]'::jsonb;

CREATE INDEX IF NOT EXISTS idx_bookings_customer ON bookings (customer_id);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings (status);
CREATE INDEX IF NOT EXISTS idx_bookings_date ON bookings (booking_date);

-- Holds both external/manual busy intervals (booking_id IS NULL) and active confirmed booking holds.
CREATE TABLE IF NOT EXISTS schedule_blocks (
  id SERIAL PRIMARY KEY,
  block_date DATE NOT NULL,
  start_time CHAR(5) NOT NULL CHECK (start_time ~ '^(?:[01][0-9]|2[0-3]):[0-5][0-9]$'),
  end_time CHAR(5) NOT NULL CHECK (end_time ~ '^(?:[01][0-9]|2[0-3]):[0-5][0-9]$'),
  resource_type VARCHAR(10) NOT NULL CHECK (resource_type IN ('staff', 'room')),
  staff_id VARCHAR(40) REFERENCES users(id) ON DELETE CASCADE,
  room_id VARCHAR(40) REFERENCES rooms(id) ON DELETE CASCADE,
  booking_id VARCHAR(40) REFERENCES bookings(id) ON DELETE CASCADE,
  reason VARCHAR(200) NOT NULL,
  CHECK (start_time < end_time),
  CHECK (
    (resource_type = 'staff' AND staff_id IS NOT NULL AND room_id IS NULL)
    OR (resource_type = 'room' AND room_id IS NOT NULL AND staff_id IS NULL)
  )
);

CREATE INDEX IF NOT EXISTS idx_schedule_blocks_date ON schedule_blocks (block_date);
CREATE INDEX IF NOT EXISTS idx_schedule_blocks_booking ON schedule_blocks (booking_id);

CREATE TABLE IF NOT EXISTS payments (
  id VARCHAR(40) PRIMARY KEY,
  booking_id VARCHAR(40) NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  customer_id VARCHAR(40) NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  payment_type VARCHAR(20) NOT NULL CHECK (payment_type IN ('deposit', 'remaining')),
  amount INTEGER NOT NULL CHECK (amount > 0),
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'succeeded', 'failed')),
  checkout_url VARCHAR(2048) NOT NULL,
  redirect_url VARCHAR(500) NOT NULL,
  gateway_txn_ref VARCHAR(100) UNIQUE,
  gateway_transaction_no VARCHAR(100),
  gateway_response_code VARCHAR(20),
  failure_reason VARCHAR(300),
  expires_at TIMESTAMPTZ,
  received_after_expiry BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  paid_at TIMESTAMPTZ
);

ALTER TABLE payments ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS received_after_expiry BOOLEAN NOT NULL DEFAULT FALSE;

CREATE INDEX IF NOT EXISTS idx_payments_booking ON payments (booking_id);
CREATE INDEX IF NOT EXISTS idx_payments_customer ON payments (customer_id);

CREATE TABLE IF NOT EXISTS staff_jobs (
  id VARCHAR(40) PRIMARY KEY,
  booking_id VARCHAR(40) NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  staff_id VARCHAR(40) NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  task_type VARCHAR(20) NOT NULL CHECK (task_type IN ('makeup', 'shoot', 'edit')),
  title VARCHAR(120) NOT NULL,
  job_date DATE NOT NULL,
  start_time CHAR(5) NOT NULL CHECK (start_time ~ '^(?:[01][0-9]|2[0-3]):[0-5][0-9]$'),
  end_time CHAR(5) NOT NULL CHECK (end_time ~ '^(?:[01][0-9]|2[0-3]):[0-5][0-9]$'),
  location VARCHAR(200) NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'Chưa thực hiện'
    CHECK (status IN ('Chưa thực hiện', 'Đang thực hiện', 'Hoàn thành')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (start_time < end_time)
);

CREATE INDEX IF NOT EXISTS idx_staff_jobs_staff_date ON staff_jobs (staff_id, job_date);
CREATE INDEX IF NOT EXISTS idx_staff_jobs_booking ON staff_jobs (booking_id);

CREATE TABLE IF NOT EXISTS booking_previews (
  id VARCHAR(40) PRIMARY KEY,
  booking_id VARCHAR(40) NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  file_name VARCHAR(100) NOT NULL,
  stored_file_name VARCHAR(120),
  mime_type VARCHAR(30) NOT NULL CHECK (mime_type IN ('image/jpeg', 'image/png')),
  file_size INTEGER NOT NULL CHECK (file_size BETWEEN 1 AND 5242880),
  image_url VARCHAR(2048) NOT NULL,
  uploaded_by VARCHAR(40) NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_booking_previews_booking ON booking_previews (booking_id);

CREATE TABLE IF NOT EXISTS booking_photo_selections (
  booking_id VARCHAR(40) NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  preview_id VARCHAR(40) NOT NULL REFERENCES booking_previews(id) ON DELETE CASCADE,
  selected_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (booking_id, preview_id)
);

CREATE TABLE IF NOT EXISTS notifications (
  id VARCHAR(40) PRIMARY KEY,
  booking_id VARCHAR(40) NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  customer_id VARCHAR(40) NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  title VARCHAR(120) NOT NULL,
  message VARCHAR(500) NOT NULL,
  milestone_at TIMESTAMPTZ NOT NULL,
  remind_at TIMESTAMPTZ NOT NULL,
  email_status VARCHAR(20) NOT NULL DEFAULT 'pending'
    CHECK (email_status IN ('pending', 'sent', 'failed')),
  email_sent_at TIMESTAMPTZ,
  email_error VARCHAR(500),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (
    (email_status = 'sent' AND email_sent_at IS NOT NULL AND email_error IS NULL)
    OR (email_status = 'failed' AND email_sent_at IS NULL AND email_error IS NOT NULL)
    OR (email_status = 'pending' AND email_sent_at IS NULL AND email_error IS NULL)
  )
);

ALTER TABLE notifications DROP CONSTRAINT IF EXISTS notifications_booking_id_key;
CREATE UNIQUE INDEX IF NOT EXISTS idx_notifications_one_pending_per_booking
  ON notifications (booking_id)
  WHERE email_status = 'pending';

CREATE INDEX IF NOT EXISTS idx_notifications_customer ON notifications (customer_id);
CREATE INDEX IF NOT EXISTS idx_notifications_pending_remind ON notifications (email_status, remind_at);

-- Sequences for deterministic ID generation across resource endpoints.
CREATE SEQUENCE IF NOT EXISTS seq_conversation_num START WITH 1025;
CREATE SEQUENCE IF NOT EXISTS seq_booking_num START WITH 1024;
CREATE SEQUENCE IF NOT EXISTS seq_message_num START WITH 1;
CREATE SEQUENCE IF NOT EXISTS seq_preview_num START WITH 1;
CREATE SEQUENCE IF NOT EXISTS seq_admin_num START WITH 1;
CREATE SEQUENCE IF NOT EXISTS seq_payment_num START WITH 1;
