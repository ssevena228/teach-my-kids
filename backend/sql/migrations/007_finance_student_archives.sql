CREATE TABLE finance_student_archives (
  student_id CHAR(24) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  archived_by VARCHAR(80) NOT NULL,
  reason VARCHAR(500) NOT NULL,
  archived_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  FOREIGN KEY (student_id) REFERENCES student_registrations(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
