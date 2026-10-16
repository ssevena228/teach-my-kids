ALTER TABLE assignments
  ADD COLUMN gst_rate DECIMAL(5,2) NOT NULL DEFAULT 0,
  ADD COLUMN gst_mode VARCHAR(12) NOT NULL DEFAULT 'exclusive',
  ADD COLUMN base_fee DECIMAL(12,2) NULL,
  ADD COLUMN gst_amount DECIMAL(12,2) NULL,
  ADD COLUMN parent_total DECIMAL(12,2) NULL,
  ADD COLUMN platform_margin DECIMAL(12,2) NULL,
  ADD CONSTRAINT chk_assignment_gst_rate CHECK (gst_rate >= 0 AND gst_rate <= 100),
  ADD CONSTRAINT chk_assignment_gst_mode CHECK (gst_mode IN ('exclusive', 'inclusive'));
UPDATE assignments SET base_fee=agreed_fee,gst_amount=IF(agreed_fee IS NULL,NULL,0),parent_total=agreed_fee,platform_margin=agreed_fee-tutor_fee;
