ALTER TABLE teacher_registrations
  ADD COLUMN expected_fee_cycle VARCHAR(10) NOT NULL DEFAULT 'hourly',
  ADD CONSTRAINT chk_teacher_expected_fee_cycle CHECK (expected_fee_cycle IN ('monthly', 'hourly'));
ALTER TABLE teacher_registrations ALTER COLUMN expected_fee_cycle SET DEFAULT 'monthly';
