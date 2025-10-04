-- Create leave balances table
CREATE TABLE IF NOT EXISTS leave_balances (
  id SERIAL PRIMARY KEY,
  employee_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  leave_type VARCHAR(50) NOT NULL CHECK (leave_type IN ('sick', 'casual', 'annual', 'maternity', 'paternity', 'unpaid')),
  year INTEGER NOT NULL,
  total_allocated DECIMAL(5,2) NOT NULL DEFAULT 0,
  used_days DECIMAL(5,2) NOT NULL DEFAULT 0,
  pending_days DECIMAL(5,2) NOT NULL DEFAULT 0,
  available_days DECIMAL(5,2) GENERATED ALWAYS AS (total_allocated - used_days - pending_days) STORED,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(employee_id, leave_type, year)
);

-- Create index for faster queries
CREATE INDEX idx_leave_balances_employee_year ON leave_balances(employee_id, year);

-- Add address fields to users table
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS phone VARCHAR(20),
  ADD COLUMN IF NOT EXISTS address_line1 VARCHAR(255),
  ADD COLUMN IF NOT EXISTS address_line2 VARCHAR(255),
  ADD COLUMN IF NOT EXISTS city VARCHAR(100),
  ADD COLUMN IF NOT EXISTS state VARCHAR(100),
  ADD COLUMN IF NOT EXISTS postal_code VARCHAR(20),
  ADD COLUMN IF NOT EXISTS country VARCHAR(100) DEFAULT 'India',
  ADD COLUMN IF NOT EXISTS emergency_contact_name VARCHAR(255),
  ADD COLUMN IF NOT EXISTS emergency_contact_phone VARCHAR(20),
  ADD COLUMN IF NOT EXISTS emergency_contact_relationship VARCHAR(50);

-- Create audit logs table
CREATE TABLE IF NOT EXISTS audit_logs (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(50) NOT NULL,
  entity_id INTEGER,
  old_value JSONB,
  new_value JSONB,
  ip_address VARCHAR(45),
  user_agent TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX idx_audit_logs_created ON audit_logs(created_at DESC);

-- Create leave types configuration table
CREATE TABLE IF NOT EXISTS leave_types (
  id SERIAL PRIMARY KEY,
  name VARCHAR(50) UNIQUE NOT NULL,
  display_name VARCHAR(100) NOT NULL,
  description TEXT,
  max_days_per_request INTEGER,
  is_paid BOOLEAN DEFAULT true,
  requires_approval BOOLEAN DEFAULT true,
  requires_documentation BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert default leave types
INSERT INTO leave_types (name, display_name, description, max_days_per_request, is_paid, requires_approval, requires_documentation)
VALUES
  ('sick', 'Sick Leave', 'Medical leave for illness or injury', 10, true, true, false),
  ('casual', 'Casual Leave', 'Personal leave for short-term absences', 5, true, true, false),
  ('annual', 'Annual Leave', 'Yearly vacation leave', 30, true, true, false),
  ('maternity', 'Maternity Leave', 'Leave for childbirth and childcare', 180, true, true, true),
  ('paternity', 'Paternity Leave', 'Leave for fathers after childbirth', 15, true, true, true),
  ('unpaid', 'Unpaid Leave', 'Leave without pay', NULL, false, true, false)
ON CONFLICT (name) DO NOTHING;

-- Create public holidays table
CREATE TABLE IF NOT EXISTS public_holidays (
  id SERIAL PRIMARY KEY,
  date DATE NOT NULL,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  country VARCHAR(100) DEFAULT 'India',
  state VARCHAR(100),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(date, country, state)
);

CREATE INDEX idx_holidays_date ON public_holidays(date);

-- Add work location to attendance
ALTER TABLE attendance
  ADD COLUMN IF NOT EXISTS work_location VARCHAR(20) CHECK (work_location IN ('office', 'wfh', 'client_site', 'field')) DEFAULT 'office';

-- Function to initialize leave balances for new employees
CREATE OR REPLACE FUNCTION initialize_leave_balances()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.role = 'employee' THEN
    INSERT INTO leave_balances (employee_id, leave_type, year, total_allocated)
    VALUES
      (NEW.id, 'sick', EXTRACT(YEAR FROM CURRENT_DATE), 12),
      (NEW.id, 'casual', EXTRACT(YEAR FROM CURRENT_DATE), 12),
      (NEW.id, 'annual', EXTRACT(YEAR FROM CURRENT_DATE), 21),
      (NEW.id, 'maternity', EXTRACT(YEAR FROM CURRENT_DATE), 180),
      (NEW.id, 'paternity', EXTRACT(YEAR FROM CURRENT_DATE), 15),
      (NEW.id, 'unpaid', EXTRACT(YEAR FROM CURRENT_DATE), 0)
    ON CONFLICT (employee_id, leave_type, year) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for new user leave balance initialization
DROP TRIGGER IF EXISTS init_leave_balances_trigger ON users;
CREATE TRIGGER init_leave_balances_trigger
  AFTER INSERT ON users
  FOR EACH ROW
  EXECUTE FUNCTION initialize_leave_balances();

-- Update function to recalculate leave balances when leave status changes
CREATE OR REPLACE FUNCTION update_leave_balance()
RETURNS TRIGGER AS $$
BEGIN
  -- When leave is approved, move from pending to used
  IF NEW.status = 'approved' AND OLD.status = 'pending' THEN
    UPDATE leave_balances
    SET
      pending_days = pending_days - NEW.total_days,
      used_days = used_days + NEW.total_days,
      updated_at = CURRENT_TIMESTAMP
    WHERE employee_id = NEW.employee_id
      AND leave_type = NEW.leave_type::text
      AND year = EXTRACT(YEAR FROM NEW.start_date);

  -- When leave is rejected, remove from pending
  ELSIF NEW.status = 'rejected' AND OLD.status = 'pending' THEN
    UPDATE leave_balances
    SET
      pending_days = pending_days - NEW.total_days,
      updated_at = CURRENT_TIMESTAMP
    WHERE employee_id = NEW.employee_id
      AND leave_type = NEW.leave_type::text
      AND year = EXTRACT(YEAR FROM NEW.start_date);

  -- When leave is cancelled (from approved), return to available
  ELSIF NEW.status = 'cancelled' AND OLD.status = 'approved' THEN
    UPDATE leave_balances
    SET
      used_days = used_days - NEW.total_days,
      updated_at = CURRENT_TIMESTAMP
    WHERE employee_id = NEW.employee_id
      AND leave_type = NEW.leave_type::text
      AND year = EXTRACT(YEAR FROM NEW.start_date);

  -- When leave is cancelled (from pending), remove from pending
  ELSIF NEW.status = 'cancelled' AND OLD.status = 'pending' THEN
    UPDATE leave_balances
    SET
      pending_days = pending_days - NEW.total_days,
      updated_at = CURRENT_TIMESTAMP
    WHERE employee_id = NEW.employee_id
      AND leave_type = NEW.leave_type::text
      AND year = EXTRACT(YEAR FROM NEW.start_date);
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for leave balance updates
DROP TRIGGER IF EXISTS update_leave_balance_trigger ON leave_requests;
CREATE TRIGGER update_leave_balance_trigger
  AFTER UPDATE ON leave_requests
  FOR EACH ROW
  WHEN (OLD.status IS DISTINCT FROM NEW.status)
  EXECUTE FUNCTION update_leave_balance();

-- Trigger when new leave request is created (add to pending)
CREATE OR REPLACE FUNCTION add_pending_leave()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE leave_balances
  SET
    pending_days = pending_days + NEW.total_days,
    updated_at = CURRENT_TIMESTAMP
  WHERE employee_id = NEW.employee_id
    AND leave_type = NEW.leave_type::text
    AND year = EXTRACT(YEAR FROM NEW.start_date);

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS add_pending_leave_trigger ON leave_requests;
CREATE TRIGGER add_pending_leave_trigger
  AFTER INSERT ON leave_requests
  FOR EACH ROW
  EXECUTE FUNCTION add_pending_leave();
