-- Migration to fix leave type mapping between leave_requests and leave_balances
-- Issue: leave_requests uses ENUM ('sick_leave', 'casual_leave', etc.)
--        leave_balances uses VARCHAR with CHECK ('sick', 'casual', 'annual', etc.)

-- Create a mapping function to convert between the two formats
CREATE OR REPLACE FUNCTION map_leave_type_to_balance(leave_type_enum text)
RETURNS text AS $$
BEGIN
  RETURN CASE leave_type_enum
    WHEN 'sick_leave' THEN 'sick'
    WHEN 'casual_leave' THEN 'casual'
    WHEN 'earned_leave' THEN 'annual'
    WHEN 'maternity_leave' THEN 'maternity'
    WHEN 'paternity_leave' THEN 'paternity'
    WHEN 'unpaid_leave' THEN 'unpaid'
    WHEN 'emergency_leave' THEN NULL  -- Emergency leave has no balance tracking
    ELSE NULL
  END;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Update the update_leave_balance function to use the mapping
CREATE OR REPLACE FUNCTION update_leave_balance()
RETURNS TRIGGER AS $$
DECLARE
  mapped_leave_type text;
BEGIN
  -- Map the leave type from ENUM to balance format
  mapped_leave_type := map_leave_type_to_balance(NEW.leave_type::text);

  -- Skip balance update if leave type has no balance tracking (e.g., emergency_leave)
  IF mapped_leave_type IS NULL THEN
    RETURN NEW;
  END IF;

  -- When leave is approved, move from pending to used
  IF NEW.status = 'approved' AND OLD.status = 'pending' THEN
    UPDATE leave_balances
    SET
      pending_days = pending_days - NEW.total_days,
      used_days = used_days + NEW.total_days,
      updated_at = CURRENT_TIMESTAMP
    WHERE employee_id = NEW.employee_id
      AND leave_type = mapped_leave_type
      AND year = EXTRACT(YEAR FROM NEW.start_date);

  -- When leave is rejected, remove from pending
  ELSIF NEW.status = 'rejected' AND OLD.status = 'pending' THEN
    UPDATE leave_balances
    SET
      pending_days = pending_days - NEW.total_days,
      updated_at = CURRENT_TIMESTAMP
    WHERE employee_id = NEW.employee_id
      AND leave_type = mapped_leave_type
      AND year = EXTRACT(YEAR FROM NEW.start_date);

  -- When leave is cancelled (from approved), return to available
  ELSIF NEW.status = 'cancelled' AND OLD.status = 'approved' THEN
    UPDATE leave_balances
    SET
      used_days = used_days - NEW.total_days,
      updated_at = CURRENT_TIMESTAMP
    WHERE employee_id = NEW.employee_id
      AND leave_type = mapped_leave_type
      AND year = EXTRACT(YEAR FROM NEW.start_date);

  -- When leave is cancelled (from pending), remove from pending
  ELSIF NEW.status = 'cancelled' AND OLD.status = 'pending' THEN
    UPDATE leave_balances
    SET
      pending_days = pending_days - NEW.total_days,
      updated_at = CURRENT_TIMESTAMP
    WHERE employee_id = NEW.employee_id
      AND leave_type = mapped_leave_type
      AND year = EXTRACT(YEAR FROM NEW.start_date);
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Update the add_pending_leave function to use the mapping
CREATE OR REPLACE FUNCTION add_pending_leave()
RETURNS TRIGGER AS $$
DECLARE
  mapped_leave_type text;
BEGIN
  -- Map the leave type from ENUM to balance format
  mapped_leave_type := map_leave_type_to_balance(NEW.leave_type::text);

  -- Skip balance update if leave type has no balance tracking (e.g., emergency_leave)
  IF mapped_leave_type IS NULL THEN
    RETURN NEW;
  END IF;

  UPDATE leave_balances
  SET
    pending_days = pending_days + NEW.total_days,
    updated_at = CURRENT_TIMESTAMP
  WHERE employee_id = NEW.employee_id
    AND leave_type = mapped_leave_type
    AND year = EXTRACT(YEAR FROM NEW.start_date);

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Update the initialize_leave_balances function to use correct leave types
CREATE OR REPLACE FUNCTION initialize_leave_balances()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.role = 'employee' OR NEW.role = 'manager' THEN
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

-- Note: No changes needed to the triggers themselves, just the functions
