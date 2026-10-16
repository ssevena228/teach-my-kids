CREATE TABLE IF NOT EXISTS portal_notifications (
  id CHAR(24) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  recipient_account_id CHAR(24) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  type VARCHAR(40) NOT NULL,
  title VARCHAR(120) NOT NULL,
  message VARCHAR(300) NOT NULL,
  link VARCHAR(240) NOT NULL DEFAULT '/portal/dashboard',
  entity_id CHAR(24) CHARACTER SET ascii COLLATE ascii_bin NULL,
  read_at DATETIME(3) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  KEY idx_portal_notifications_recipient (recipient_account_id, created_at),
  KEY idx_portal_notifications_unread (recipient_account_id, read_at),
  CONSTRAINT fk_portal_notifications_account FOREIGN KEY (recipient_account_id) REFERENCES portal_accounts(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
