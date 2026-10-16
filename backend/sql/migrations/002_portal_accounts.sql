CREATE TABLE IF NOT EXISTS portal_accounts (
  id CHAR(24) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  login_id VARCHAR(24) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  role VARCHAR(10) NOT NULL,
  student_id CHAR(24) CHARACTER SET ascii COLLATE ascii_bin NULL,
  teacher_id CHAR(24) CHARACTER SET ascii COLLATE ascii_bin NULL,
  email_login VARCHAR(254) NULL,
  password_hash VARCHAR(100) NULL,
  access_status VARCHAR(20) NOT NULL DEFAULT 'pending_setup',
  activation_token_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NULL,
  activation_expires_at DATETIME(3) NULL,
  token_version INT UNSIGNED NOT NULL DEFAULT 1,
  approved_by VARCHAR(80) NOT NULL,
  approved_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  last_login_at DATETIME(3) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_portal_login_id (login_id),
  UNIQUE KEY uq_portal_student (student_id),
  UNIQUE KEY uq_portal_teacher (teacher_id),
  UNIQUE KEY uq_portal_teacher_email (email_login),
  KEY idx_portal_activation (activation_token_hash),
  CONSTRAINT fk_portal_student FOREIGN KEY (student_id) REFERENCES student_registrations(id) ON DELETE CASCADE,
  CONSTRAINT fk_portal_teacher FOREIGN KEY (teacher_id) REFERENCES teacher_registrations(id) ON DELETE CASCADE,
  CONSTRAINT chk_portal_role CHECK (role IN ('student', 'teacher')),
  CONSTRAINT chk_portal_status CHECK (access_status IN ('pending_setup', 'active', 'suspended', 'revoked')),
  CONSTRAINT chk_portal_profile CHECK (
    (role = 'student' AND student_id IS NOT NULL AND teacher_id IS NULL AND email_login IS NULL)
    OR (role = 'teacher' AND teacher_id IS NOT NULL AND student_id IS NULL)
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
