CREATE TABLE IF NOT EXISTS schema_migrations (
  version VARCHAR(120) PRIMARY KEY,
  applied_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS application_meta (
  meta_key VARCHAR(120) PRIMARY KEY,
  completed_at DATETIME(3) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS admins (
  id CHAR(24) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  username VARCHAR(80) NOT NULL,
  password_hash VARCHAR(100) NOT NULL,
  role VARCHAR(30) NOT NULL DEFAULT 'admin',
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_admins_username (username)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS subjects (
  id CHAR(24) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  name VARCHAR(60) NOT NULL,
  normalized_name VARCHAR(60) NOT NULL,
  slug VARCHAR(90) NOT NULL,
  icon VARCHAR(24) NOT NULL DEFAULT '✦',
  description VARCHAR(400) NOT NULL DEFAULT '',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  sort_order INT UNSIGNED NOT NULL DEFAULT 0,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_subjects_normalized_name (normalized_name),
  UNIQUE KEY uq_subjects_slug (slug),
  KEY idx_subjects_public (is_active, sort_order, name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS academic_classes (
  id CHAR(24) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  name VARCHAR(60) NOT NULL,
  normalized_name VARCHAR(60) NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  sort_order INT UNSIGNED NOT NULL DEFAULT 0,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_academic_classes_normalized_name (normalized_name),
  KEY idx_academic_classes_public (is_active, sort_order, name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS teacher_registrations (
  id CHAR(24) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  full_name VARCHAR(100) NOT NULL,
  mobile_number CHAR(10) NOT NULL,
  email VARCHAR(254) NOT NULL,
  gender VARCHAR(10) NOT NULL,
  highest_qualification VARCHAR(120) NOT NULL,
  teaching_experience DECIMAL(4,1) NOT NULL,
  specific_topics VARCHAR(500) NULL,
  current_address VARCHAR(500) NOT NULL,
  address_locality VARCHAR(100) NOT NULL,
  address_city VARCHAR(100) NOT NULL DEFAULT 'Lucknow',
  address_state VARCHAR(100) NOT NULL DEFAULT 'Uttar Pradesh',
  address_pincode CHAR(6) NOT NULL,
  expected_fee DECIMAL(12,2) NULL,
  fee_negotiable TINYINT(1) NOT NULL DEFAULT 0,
  mobile_verified TINYINT(1) NOT NULL DEFAULT 0,
  verification_status VARCHAR(30) NOT NULL DEFAULT 'pending_review',
  availability_status VARCHAR(30) NOT NULL DEFAULT 'available',
  lead_source VARCHAR(20) NOT NULL DEFAULT 'website',
  internal_notes VARCHAR(2000) NULL,
  created_by VARCHAR(20) NOT NULL DEFAULT 'public',
  contact_consent TINYINT(1) NOT NULL DEFAULT 0,
  consent_recorded_at DATETIME(3) NULL,
  deleted_at DATETIME(3) NULL,
  deleted_by VARCHAR(80) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  KEY idx_teachers_mobile (mobile_number),
  KEY idx_teachers_name (full_name),
  KEY idx_teachers_created (created_at),
  KEY idx_teachers_management (deleted_at, verification_status, availability_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS teacher_subjects (
  teacher_id CHAR(24) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  subject_name VARCHAR(60) NOT NULL,
  sort_order SMALLINT UNSIGNED NOT NULL,
  PRIMARY KEY (teacher_id, sort_order),
  CONSTRAINT fk_teacher_subjects_teacher FOREIGN KEY (teacher_id) REFERENCES teacher_registrations(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS teacher_classes (
  teacher_id CHAR(24) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  class_name VARCHAR(80) NOT NULL,
  sort_order SMALLINT UNSIGNED NOT NULL,
  PRIMARY KEY (teacher_id, sort_order),
  CONSTRAINT fk_teacher_classes_teacher FOREIGN KEY (teacher_id) REFERENCES teacher_registrations(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS teacher_preferred_locations (
  teacher_id CHAR(24) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  location VARCHAR(100) NOT NULL,
  sort_order SMALLINT UNSIGNED NOT NULL,
  PRIMARY KEY (teacher_id, sort_order),
  CONSTRAINT fk_teacher_locations_teacher FOREIGN KEY (teacher_id) REFERENCES teacher_registrations(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS teacher_teaching_modes (
  teacher_id CHAR(24) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  teaching_mode VARCHAR(80) NOT NULL,
  sort_order SMALLINT UNSIGNED NOT NULL,
  PRIMARY KEY (teacher_id, sort_order),
  CONSTRAINT fk_teacher_modes_teacher FOREIGN KEY (teacher_id) REFERENCES teacher_registrations(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS teacher_resumes (
  teacher_id CHAR(24) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  provider VARCHAR(20) NOT NULL DEFAULT 'local',
  stored_name VARCHAR(500) NULL,
  file_id VARCHAR(500) NULL,
  original_name VARCHAR(500) NOT NULL,
  mime_type VARCHAR(160) NOT NULL,
  size BIGINT UNSIGNED NOT NULL,
  CONSTRAINT fk_teacher_resumes_teacher FOREIGN KEY (teacher_id) REFERENCES teacher_registrations(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS featured_profiles (
  id CHAR(24) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  type VARCHAR(20) NOT NULL,
  name VARCHAR(100) NOT NULL,
  qualification VARCHAR(160) NULL,
  experience DECIMAL(4,1) NULL,
  school VARCHAR(160) NULL,
  class_grade VARCHAR(80) NULL,
  achievement VARCHAR(300) NULL,
  image_url VARCHAR(500) NULL,
  teacher_id CHAR(24) CHARACTER SET ascii COLLATE ascii_bin NULL,
  consent_confirmed TINYINT(1) NOT NULL DEFAULT 0,
  description VARCHAR(1500) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  sort_order INT UNSIGNED NOT NULL DEFAULT 0,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  KEY idx_featured_public (type, is_active, sort_order, created_at),
  KEY idx_featured_teacher (teacher_id),
  CONSTRAINT fk_featured_teacher FOREIGN KEY (teacher_id) REFERENCES teacher_registrations(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS featured_profile_subjects (
  profile_id CHAR(24) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  subject_name VARCHAR(60) NOT NULL,
  sort_order SMALLINT UNSIGNED NOT NULL,
  PRIMARY KEY (profile_id, sort_order),
  CONSTRAINT fk_featured_subjects_profile FOREIGN KEY (profile_id) REFERENCES featured_profiles(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS featured_profile_locations (
  profile_id CHAR(24) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  location VARCHAR(100) NOT NULL,
  sort_order SMALLINT UNSIGNED NOT NULL,
  PRIMARY KEY (profile_id, sort_order),
  CONSTRAINT fk_featured_locations_profile FOREIGN KEY (profile_id) REFERENCES featured_profiles(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS featured_profile_gallery_images (
  profile_id CHAR(24) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  image_url VARCHAR(500) NOT NULL,
  sort_order TINYINT UNSIGNED NOT NULL,
  PRIMARY KEY (profile_id, sort_order),
  CONSTRAINT fk_featured_gallery_profile FOREIGN KEY (profile_id) REFERENCES featured_profiles(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS student_registrations (
  id CHAR(24) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  full_name VARCHAR(100) NOT NULL,
  guardian_name VARCHAR(100) NOT NULL,
  contact_number CHAR(10) NOT NULL,
  email VARCHAR(254) NOT NULL,
  school_name VARCHAR(160) NOT NULL,
  education_board VARCHAR(30) NOT NULL,
  class_grade VARCHAR(80) NOT NULL,
  subject_selection VARCHAR(10) NOT NULL,
  tuition_mode VARCHAR(30) NOT NULL,
  address_line VARCHAR(250) NOT NULL,
  locality VARCHAR(100) NOT NULL,
  city VARCHAR(100) NOT NULL DEFAULT 'Lucknow',
  state VARCHAR(100) NOT NULL DEFAULT 'Uttar Pradesh',
  pincode CHAR(6) NOT NULL,
  preferred_batch_time VARCHAR(100) NOT NULL,
  requested_tutor_id CHAR(24) CHARACTER SET ascii COLLATE ascii_bin NULL,
  requested_tutor_name VARCHAR(100) NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'new',
  lead_source VARCHAR(20) NOT NULL DEFAULT 'website',
  next_follow_up_at DATETIME(3) NULL,
  internal_notes VARCHAR(2000) NULL,
  created_by VARCHAR(20) NOT NULL DEFAULT 'public',
  contact_consent TINYINT(1) NOT NULL DEFAULT 0,
  consent_recorded_at DATETIME(3) NULL,
  deleted_at DATETIME(3) NULL,
  deleted_by VARCHAR(80) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  KEY idx_students_contact (contact_number),
  KEY idx_students_name (full_name),
  KEY idx_students_created (created_at),
  KEY idx_students_management (deleted_at, status),
  KEY idx_students_follow_up (next_follow_up_at),
  KEY idx_students_requested_tutor (requested_tutor_id),
  CONSTRAINT fk_students_requested_tutor FOREIGN KEY (requested_tutor_id) REFERENCES featured_profiles(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS student_registration_subjects (
  student_id CHAR(24) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  subject_name VARCHAR(60) NOT NULL,
  sort_order SMALLINT UNSIGNED NOT NULL,
  PRIMARY KEY (student_id, sort_order),
  CONSTRAINT fk_student_subjects_student FOREIGN KEY (student_id) REFERENCES student_registrations(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS student_status_history (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  student_id CHAR(24) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  from_status VARCHAR(50) NULL,
  to_status VARCHAR(50) NOT NULL,
  note VARCHAR(500) NULL,
  changed_by VARCHAR(80) NOT NULL,
  changed_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  KEY idx_student_history_student (student_id, changed_at),
  CONSTRAINT fk_student_history_student FOREIGN KEY (student_id) REFERENCES student_registrations(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS teacher_status_history (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  teacher_id CHAR(24) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  from_status VARCHAR(50) NULL,
  to_status VARCHAR(50) NOT NULL,
  note VARCHAR(500) NULL,
  changed_by VARCHAR(80) NOT NULL,
  changed_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  KEY idx_teacher_history_teacher (teacher_id, changed_at),
  CONSTRAINT fk_teacher_history_teacher FOREIGN KEY (teacher_id) REFERENCES teacher_registrations(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS assignments (
  id CHAR(24) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  student_enquiry_id CHAR(24) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  tutor_id CHAR(24) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  tuition_mode VARCHAR(30) NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'tutor_assigned',
  active TINYINT(1) NOT NULL DEFAULT 1,
  active_student_id CHAR(24) CHARACTER SET ascii COLLATE ascii_bin GENERATED ALWAYS AS (IF(active = 1, student_enquiry_id, NULL)) STORED,
  demo_scheduled_at DATETIME(3) NULL,
  tuition_started_at DATETIME(3) NULL,
  agreed_fee DECIMAL(12,2) NULL,
  tutor_fee DECIMAL(12,2) NULL,
  fee_cycle VARCHAR(20) NOT NULL DEFAULT 'monthly',
  tutor_commission DECIMAL(12,2) NULL,
  commission_cycle VARCHAR(20) NOT NULL DEFAULT 'one_time',
  commission_notes VARCHAR(500) NULL,
  effective_from DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  ended_at DATETIME(3) NULL,
  end_reason VARCHAR(500) NULL,
  previous_assignment_id CHAR(24) CHARACTER SET ascii COLLATE ascii_bin NULL,
  notes VARCHAR(1000) NULL,
  assigned_by VARCHAR(80) NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_assignments_active_student (active_student_id),
  KEY idx_assignments_student_status (student_enquiry_id, status),
  KEY idx_assignments_tutor_status (tutor_id, status),
  KEY idx_assignments_created (created_at),
  KEY idx_assignments_previous (previous_assignment_id),
  CONSTRAINT fk_assignments_student FOREIGN KEY (student_enquiry_id) REFERENCES student_registrations(id),
  CONSTRAINT fk_assignments_tutor FOREIGN KEY (tutor_id) REFERENCES teacher_registrations(id),
  CONSTRAINT fk_assignments_previous FOREIGN KEY (previous_assignment_id) REFERENCES assignments(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS assignment_subjects (
  assignment_id CHAR(24) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  subject_name VARCHAR(60) NOT NULL,
  sort_order SMALLINT UNSIGNED NOT NULL,
  PRIMARY KEY (assignment_id, sort_order),
  CONSTRAINT fk_assignment_subjects_assignment FOREIGN KEY (assignment_id) REFERENCES assignments(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS assignment_history (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  assignment_id CHAR(24) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  from_status VARCHAR(30) NULL,
  to_status VARCHAR(30) NOT NULL,
  note VARCHAR(500) NULL,
  changed_by VARCHAR(80) NOT NULL,
  changed_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  KEY idx_assignment_history_assignment (assignment_id, changed_at),
  CONSTRAINT fk_assignment_history_assignment FOREIGN KEY (assignment_id) REFERENCES assignments(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS homepage_content (
  id CHAR(24) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  content_key VARCHAR(32) NOT NULL DEFAULT 'homepage',
  privacy_policy MEDIUMTEXT NULL,
  terms_policy MEDIUMTEXT NULL,
  cancellation_policy MEDIUMTEXT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_homepage_content_key (content_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS homepage_service_areas (
  homepage_id CHAR(24) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  area VARCHAR(100) NOT NULL,
  sort_order SMALLINT UNSIGNED NOT NULL,
  PRIMARY KEY (homepage_id, sort_order),
  UNIQUE KEY uq_homepage_area (homepage_id, area),
  CONSTRAINT fk_homepage_areas_homepage FOREIGN KEY (homepage_id) REFERENCES homepage_content(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS homepage_testimonials (
  id CHAR(24) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  homepage_id CHAR(24) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  name VARCHAR(100) NOT NULL,
  class_grade VARCHAR(80) NOT NULL,
  review VARCHAR(1000) NOT NULL,
  location VARCHAR(100) NULL,
  rating TINYINT UNSIGNED NOT NULL,
  consent_confirmed TINYINT(1) NOT NULL DEFAULT 0,
  is_published TINYINT(1) NOT NULL DEFAULT 0,
  sort_order SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  KEY idx_testimonials_homepage (homepage_id, sort_order),
  KEY idx_testimonials_public (is_published, consent_confirmed),
  CONSTRAINT fk_testimonials_homepage FOREIGN KEY (homepage_id) REFERENCES homepage_content(id) ON DELETE CASCADE,
  CONSTRAINT chk_testimonials_rating CHECK (rating BETWEEN 1 AND 5)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS homepage_enquiries (
  id CHAR(24) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  class_grade VARCHAR(80) NOT NULL,
  subject VARCHAR(120) NOT NULL,
  location VARCHAR(160) NOT NULL,
  tuition_mode VARCHAR(30) NOT NULL,
  contact_number CHAR(10) NOT NULL,
  preferred_timing VARCHAR(100) NOT NULL,
  tutor_id CHAR(24) CHARACTER SET ascii COLLATE ascii_bin NULL,
  contact_consent TINYINT(1) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'new',
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  KEY idx_enquiries_created (created_at),
  KEY idx_enquiries_status (status),
  KEY idx_enquiries_tutor (tutor_id),
  CONSTRAINT fk_enquiries_tutor FOREIGN KEY (tutor_id) REFERENCES featured_profiles(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS about_pages (
  id CHAR(24) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  page_key VARCHAR(32) NOT NULL DEFAULT 'about',
  is_published TINYINT(1) NOT NULL DEFAULT 1,
  hero_eyebrow VARCHAR(60) NOT NULL,
  hero_title VARCHAR(160) NOT NULL,
  hero_description VARCHAR(700) NOT NULL,
  story_title VARCHAR(120) NOT NULL,
  mission_title VARCHAR(120) NOT NULL,
  mission_text VARCHAR(1200) NOT NULL,
  vision_title VARCHAR(120) NOT NULL,
  vision_text VARCHAR(1200) NOT NULL,
  cta_title VARCHAR(120) NOT NULL,
  cta_description VARCHAR(500) NOT NULL,
  cta_button_label VARCHAR(50) NOT NULL,
  cta_button_link VARCHAR(200) NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_about_page_key (page_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS about_story_paragraphs (
  about_page_id CHAR(24) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  paragraph VARCHAR(1200) NOT NULL,
  sort_order TINYINT UNSIGNED NOT NULL,
  PRIMARY KEY (about_page_id, sort_order),
  CONSTRAINT fk_about_paragraphs_page FOREIGN KEY (about_page_id) REFERENCES about_pages(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS about_stats (
  about_page_id CHAR(24) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  value VARCHAR(30) NOT NULL,
  label VARCHAR(80) NOT NULL,
  sort_order TINYINT UNSIGNED NOT NULL,
  PRIMARY KEY (about_page_id, sort_order),
  CONSTRAINT fk_about_stats_page FOREIGN KEY (about_page_id) REFERENCES about_pages(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS about_values (
  about_page_id CHAR(24) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  icon VARCHAR(32) NOT NULL,
  title VARCHAR(80) NOT NULL,
  description VARCHAR(400) NOT NULL,
  sort_order TINYINT UNSIGNED NOT NULL,
  PRIMARY KEY (about_page_id, sort_order),
  CONSTRAINT fk_about_values_page FOREIGN KEY (about_page_id) REFERENCES about_pages(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS site_settings (
  id CHAR(24) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  settings_key VARCHAR(32) NOT NULL DEFAULT 'contact',
  brand_name VARCHAR(80) NULL,
  logo_url VARCHAR(300) NULL,
  support_heading VARCHAR(120) NULL,
  support_text VARCHAR(300) NULL,
  phone CHAR(10) NULL,
  whatsapp CHAR(10) NULL,
  email VARCHAR(254) NULL,
  location VARCHAR(200) NULL,
  average_response VARCHAR(120) NULL,
  facebook_url VARCHAR(300) NULL,
  instagram_url VARCHAR(300) NULL,
  youtube_url VARCHAR(300) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_site_settings_key (settings_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS site_response_hours (
  site_settings_id CHAR(24) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  label VARCHAR(60) NOT NULL,
  hours VARCHAR(80) NOT NULL,
  sort_order TINYINT UNSIGNED NOT NULL,
  PRIMARY KEY (site_settings_id, sort_order),
  CONSTRAINT fk_response_hours_settings FOREIGN KEY (site_settings_id) REFERENCES site_settings(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS vacancies (
  id CHAR(24) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  title VARCHAR(120) NOT NULL,
  department VARCHAR(80) NULL,
  location VARCHAR(120) NOT NULL,
  type VARCHAR(60) NOT NULL DEFAULT 'Full-time',
  experience VARCHAR(60) NOT NULL DEFAULT '0+ years',
  excerpt VARCHAR(220) NULL,
  description VARCHAR(2000) NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  sort_order INT UNSIGNED NOT NULL DEFAULT 0,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  KEY idx_vacancies_public (is_active, sort_order, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS vacancy_skills (
  vacancy_id CHAR(24) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  skill VARCHAR(80) NOT NULL,
  sort_order TINYINT UNSIGNED NOT NULL,
  PRIMARY KEY (vacancy_id, sort_order),
  CONSTRAINT fk_vacancy_skills_vacancy FOREIGN KEY (vacancy_id) REFERENCES vacancies(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS notifications (
  id CHAR(24) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  type VARCHAR(30) NOT NULL,
  title VARCHAR(120) NOT NULL,
  message VARCHAR(300) NOT NULL,
  link VARCHAR(240) NOT NULL DEFAULT '/admin',
  entity_id CHAR(24) CHARACTER SET ascii COLLATE ascii_bin NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  KEY idx_notifications_created (created_at),
  KEY idx_notifications_type (type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS notification_reads (
  notification_id CHAR(24) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  username VARCHAR(80) NOT NULL,
  read_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (notification_id, username),
  CONSTRAINT fk_notification_reads_notification FOREIGN KEY (notification_id) REFERENCES notifications(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS drive_connections (
  id CHAR(24) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  connection_key VARCHAR(40) NOT NULL DEFAULT 'google-drive',
  email VARCHAR(254) NOT NULL,
  encrypted_refresh_token TEXT NOT NULL,
  connected_by VARCHAR(80) NOT NULL,
  connected_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_drive_connection_key (connection_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
