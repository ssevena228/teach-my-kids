CREATE TABLE finance_teacher_archives (
  teacher_id CHAR(24) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  archived_by VARCHAR(80) NOT NULL,
  reason VARCHAR(500) NOT NULL,
  archived_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  FOREIGN KEY (teacher_id) REFERENCES teacher_registrations(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
