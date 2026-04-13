-- ════════════════════════════════════════════════════
--  Complaint Portal — Full Database Setup
--  Run this file once before starting the server.
-- ════════════════════════════════════════════════════

CREATE DATABASE IF NOT EXISTS complaint_portal;
USE complaint_portal;

-- ── Users ───────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id              INT           PRIMARY KEY AUTO_INCREMENT,
  name            VARCHAR(100)  NOT NULL,
  email           VARCHAR(100)  NOT NULL UNIQUE,
  password_hash   VARCHAR(255)  NOT NULL,
  role            ENUM('student', 'faculty', 'admin') NOT NULL DEFAULT 'student',
  mobile          VARCHAR(15)   DEFAULT NULL,
  is_verified     BOOLEAN       NOT NULL DEFAULT FALSE,
  otp             VARCHAR(6)    DEFAULT NULL,
  otp_expires_at  DATETIME      DEFAULT NULL,
  refresh_token   TEXT          DEFAULT NULL,
  created_at      DATETIME      DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME      DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ── Complaint Categories ─────────────────────────────
-- assigned_admin_id: which admin handles this category.
-- NULL means any admin can handle it.
CREATE TABLE IF NOT EXISTS complaint_categories (
  id                  INT           PRIMARY KEY AUTO_INCREMENT,
  name                VARCHAR(100)  NOT NULL UNIQUE,
  description         VARCHAR(255)  DEFAULT NULL,
  assigned_admin_id   INT           DEFAULT NULL,
  created_at          DATETIME      DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (assigned_admin_id) REFERENCES users(id) ON DELETE SET NULL
);

-- ── Complaints ───────────────────────────────────────
CREATE TABLE IF NOT EXISTS complaints (
  id            INT           PRIMARY KEY AUTO_INCREMENT,
  student_id    INT           NOT NULL,
  category_id   INT           NOT NULL,
  title         VARCHAR(200)  NOT NULL,
  description   TEXT          NOT NULL,
  status        ENUM('pending', 'in_review', 'resolved', 'rejected') NOT NULL DEFAULT 'pending',
  admin_remark  TEXT          DEFAULT NULL,
  reviewed_by   INT           DEFAULT NULL,
  reviewed_at   DATETIME      DEFAULT NULL,
  created_at    DATETIME      DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME      DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (student_id)  REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (category_id) REFERENCES complaint_categories(id) ON DELETE RESTRICT,
  FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL
);

-- ── Seed: Default Categories ─────────────────────────
INSERT IGNORE INTO complaint_categories (name, description) VALUES
  ('Academic',       'Issues related to exams, grades, timetable, or syllabus'),
  ('Hostel',         'Issues related to hostel facilities, rooms, or mess'),
  ('Library',        'Issues related to library books, access, or timings'),
  ('IT / Network',   'Issues related to internet, lab computers, or software'),
  ('Administration', 'Issues related to fees, documents, or admissions'),
  ('Sports',         'Issues related to sports facilities or equipment'),
  ('Transport',      'Issues related to college buses or routes'),
  ('Other',          'Any other issue not covered above');
