-- ESS Portal Database Schema
-- PostgreSQL Database Schema for Employee Self Service Portal

-- Make sure you're connected to the ess_app database
-- \c ess_app;

-- Create role enum type
CREATE TYPE user_role AS ENUM ('admin', 'manager', 'employee');

-- Users table
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    role user_role NOT NULL DEFAULT 'employee',
    department VARCHAR(100),
    designation VARCHAR(100),
    manager_id INTEGER,
    date_joined DATE DEFAULT CURRENT_DATE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    profile_photo_path VARCHAR(500),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for users table
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_manager_id ON users(manager_id);
CREATE INDEX IF NOT EXISTS idx_users_active ON users(is_active);

-- Add foreign key constraint for manager_id
ALTER TABLE users ADD CONSTRAINT fk_users_manager_id
FOREIGN KEY (manager_id) REFERENCES users(id) ON DELETE SET NULL;

-- Employee Documents table
CREATE TABLE IF NOT EXISTS employee_documents (
    id SERIAL PRIMARY KEY,
    employee_id INTEGER NOT NULL,
    document_type VARCHAR(100) NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    original_name VARCHAR(255) NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    file_size INTEGER NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    description TEXT,
    upload_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for employee_documents table
CREATE INDEX IF NOT EXISTS idx_employee_documents_employee_id ON employee_documents(employee_id);
CREATE INDEX IF NOT EXISTS idx_employee_documents_document_type ON employee_documents(document_type);
CREATE INDEX IF NOT EXISTS idx_employee_documents_upload_date ON employee_documents(upload_date);

-- Add foreign key constraint for employee_id
ALTER TABLE employee_documents ADD CONSTRAINT fk_employee_documents_employee_id
FOREIGN KEY (employee_id) REFERENCES users(id) ON DELETE CASCADE;

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_employee_documents_updated_at BEFORE UPDATE ON employee_documents
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create leave request status enum
CREATE TYPE leave_status AS ENUM ('pending', 'approved', 'rejected', 'cancelled');

-- Create leave types enum
CREATE TYPE leave_type AS ENUM ('sick_leave', 'casual_leave', 'earned_leave', 'maternity_leave', 'paternity_leave', 'emergency_leave', 'unpaid_leave');

-- Leave Requests table
CREATE TABLE IF NOT EXISTS leave_requests (
    id SERIAL PRIMARY KEY,
    employee_id INTEGER NOT NULL,
    manager_id INTEGER,
    leave_type leave_type NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    total_days INTEGER NOT NULL,
    reason TEXT NOT NULL,
    status leave_status NOT NULL DEFAULT 'pending',
    manager_comments TEXT,
    applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    approved_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Attendance table
CREATE TABLE IF NOT EXISTS attendance (
    id SERIAL PRIMARY KEY,
    employee_id INTEGER NOT NULL,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    check_in_time TIMESTAMP,
    check_out_time TIMESTAMP,
    total_hours DECIMAL(4,2),
    status VARCHAR(20) DEFAULT 'present',
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(employee_id, date)
);

-- HR Document Templates table
CREATE TABLE IF NOT EXISTS hr_document_templates (
    id SERIAL PRIMARY KEY,
    template_name VARCHAR(255) NOT NULL,
    template_type VARCHAR(100) NOT NULL,
    template_content TEXT NOT NULL,
    placeholders TEXT, -- JSON array of placeholder names
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_by INTEGER NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- HR Document Requests table
CREATE TABLE IF NOT EXISTS hr_document_requests (
    id SERIAL PRIMARY KEY,
    employee_id INTEGER NOT NULL,
    template_id INTEGER NOT NULL,
    manager_id INTEGER,
    request_reason TEXT,
    status VARCHAR(50) NOT NULL DEFAULT 'pending',
    manager_comments TEXT,
    generated_file_path VARCHAR(500),
    requested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    approved_at TIMESTAMP,
    generated_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for leave_requests table
CREATE INDEX IF NOT EXISTS idx_leave_requests_employee_id ON leave_requests(employee_id);
CREATE INDEX IF NOT EXISTS idx_leave_requests_manager_id ON leave_requests(manager_id);
CREATE INDEX IF NOT EXISTS idx_leave_requests_status ON leave_requests(status);
CREATE INDEX IF NOT EXISTS idx_leave_requests_start_date ON leave_requests(start_date);

-- Create indexes for attendance table
CREATE INDEX IF NOT EXISTS idx_attendance_employee_id ON attendance(employee_id);
CREATE INDEX IF NOT EXISTS idx_attendance_date ON attendance(date);
CREATE INDEX IF NOT EXISTS idx_attendance_employee_date ON attendance(employee_id, date);

-- Create indexes for hr_document_templates table
CREATE INDEX IF NOT EXISTS idx_hr_document_templates_type ON hr_document_templates(template_type);
CREATE INDEX IF NOT EXISTS idx_hr_document_templates_active ON hr_document_templates(is_active);

-- Create indexes for hr_document_requests table
CREATE INDEX IF NOT EXISTS idx_hr_document_requests_employee_id ON hr_document_requests(employee_id);
CREATE INDEX IF NOT EXISTS idx_hr_document_requests_template_id ON hr_document_requests(template_id);
CREATE INDEX IF NOT EXISTS idx_hr_document_requests_manager_id ON hr_document_requests(manager_id);
CREATE INDEX IF NOT EXISTS idx_hr_document_requests_status ON hr_document_requests(status);

-- Add foreign key constraints
ALTER TABLE leave_requests ADD CONSTRAINT fk_leave_requests_employee_id
FOREIGN KEY (employee_id) REFERENCES users(id) ON DELETE CASCADE;

ALTER TABLE leave_requests ADD CONSTRAINT fk_leave_requests_manager_id
FOREIGN KEY (manager_id) REFERENCES users(id) ON DELETE SET NULL;

ALTER TABLE attendance ADD CONSTRAINT fk_attendance_employee_id
FOREIGN KEY (employee_id) REFERENCES users(id) ON DELETE CASCADE;

ALTER TABLE hr_document_templates ADD CONSTRAINT fk_hr_document_templates_created_by
FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE;

ALTER TABLE hr_document_requests ADD CONSTRAINT fk_hr_document_requests_employee_id
FOREIGN KEY (employee_id) REFERENCES users(id) ON DELETE CASCADE;

ALTER TABLE hr_document_requests ADD CONSTRAINT fk_hr_document_requests_template_id
FOREIGN KEY (template_id) REFERENCES hr_document_templates(id) ON DELETE CASCADE;

ALTER TABLE hr_document_requests ADD CONSTRAINT fk_hr_document_requests_manager_id
FOREIGN KEY (manager_id) REFERENCES users(id) ON DELETE SET NULL;

-- Create additional triggers for updated_at
CREATE TRIGGER update_leave_requests_updated_at BEFORE UPDATE ON leave_requests
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_attendance_updated_at BEFORE UPDATE ON attendance
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_hr_document_templates_updated_at BEFORE UPDATE ON hr_document_templates
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_hr_document_requests_updated_at BEFORE UPDATE ON hr_document_requests
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert default admin user (password: admin123)
-- Password hash for 'admin123' with bcrypt rounds 10
INSERT INTO users (email, password_hash, first_name, last_name, role, department, designation)
VALUES (
    'admin@essportal.com',
    '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
    'System',
    'Administrator',
    'admin',
    'IT',
    'System Administrator'
) ON CONFLICT (email) DO NOTHING;

-- Insert sample manager and employee users
INSERT INTO users (email, password_hash, first_name, last_name, role, department, designation, manager_id)
VALUES
    ('manager@essportal.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'John', 'Manager', 'manager', 'Engineering', 'Engineering Manager', 1),
    ('employee@essportal.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Jane', 'Employee', 'employee', 'Engineering', 'Software Developer', 2)
ON CONFLICT (email) DO NOTHING;

-- Insert default HR document templates
INSERT INTO hr_document_templates (template_name, template_type, template_content, placeholders, created_by)
VALUES
(
    'Joining Letter',
    'joining_letter',
    'Dear {EMPLOYEE_NAME},

We are pleased to confirm your appointment as {DESIGNATION} in the {DEPARTMENT} department of our organization, effective from {DATE_JOINED}.

Your terms and conditions of employment are as follows:

1. Your monthly salary will be as per the offer letter shared with you.
2. You will be reporting to {MANAGER_NAME}, {MANAGER_DESIGNATION}.
3. Your working hours will be from 9:00 AM to 6:00 PM, Monday to Friday.
4. You are entitled to leave as per company policy.

We welcome you to our organization and look forward to your valuable contribution.

Best regards,
HR Department
{COMPANY_NAME}

Date: {CURRENT_DATE}',
    '["EMPLOYEE_NAME", "DESIGNATION", "DEPARTMENT", "DATE_JOINED", "MANAGER_NAME", "MANAGER_DESIGNATION", "COMPANY_NAME", "CURRENT_DATE"]',
    1
),
(
    'Relieving Letter',
    'relieving_letter',
    'To Whom It May Concern,

This is to certify that {EMPLOYEE_NAME} was employed with our organization as {DESIGNATION} in the {DEPARTMENT} department from {DATE_JOINED} to {LAST_WORKING_DAY}.

During the tenure of employment, {EMPLOYEE_NAME} has been relieved from all duties and responsibilities. All company property, documents, and confidential information have been returned.

We wish {EMPLOYEE_NAME} success in future endeavors.

This letter is issued upon request without any liability on the part of the company.

Best regards,
HR Department
{COMPANY_NAME}

Date: {CURRENT_DATE}',
    '["EMPLOYEE_NAME", "DESIGNATION", "DEPARTMENT", "DATE_JOINED", "LAST_WORKING_DAY", "COMPANY_NAME", "CURRENT_DATE"]',
    1
),
(
    'Experience Certificate',
    'experience_certificate',
    'TO WHOM IT MAY CONCERN

This is to certify that {EMPLOYEE_NAME} worked with our organization as {DESIGNATION} in the {DEPARTMENT} department from {DATE_JOINED} to {LAST_WORKING_DAY}.

During the period of employment, {EMPLOYEE_NAME} was found to be hardworking, sincere, and dedicated. {EMPLOYEE_NAME} has handled responsibilities with utmost professionalism and has been an asset to our organization.

We wish {EMPLOYEE_NAME} all the best for future endeavors.

This certificate is issued upon request without any liability on the part of the company.

For {COMPANY_NAME}

{AUTHORIZED_SIGNATORY}
HR Manager

Date: {CURRENT_DATE}',
    '["EMPLOYEE_NAME", "DESIGNATION", "DEPARTMENT", "DATE_JOINED", "LAST_WORKING_DAY", "COMPANY_NAME", "AUTHORIZED_SIGNATORY", "CURRENT_DATE"]',
    1
),
(
    'Address Verification Letter',
    'address_verification',
    'TO WHOM IT MAY CONCERN

This is to certify that {EMPLOYEE_NAME} is currently employed with our organization as {DESIGNATION} in the {DEPARTMENT} department since {DATE_JOINED}.

As per our records, the current address of {EMPLOYEE_NAME} is:
{EMPLOYEE_ADDRESS}

This certificate is issued for address verification purposes upon request.

For {COMPANY_NAME}

{AUTHORIZED_SIGNATORY}
HR Manager

Date: {CURRENT_DATE}',
    '["EMPLOYEE_NAME", "DESIGNATION", "DEPARTMENT", "DATE_JOINED", "EMPLOYEE_ADDRESS", "COMPANY_NAME", "AUTHORIZED_SIGNATORY", "CURRENT_DATE"]',
    1
),
(
    'Employment Verification Letter',
    'employment_verification',
    'TO WHOM IT MAY CONCERN

This is to certify that {EMPLOYEE_NAME} is currently employed with our organization in the capacity of {DESIGNATION} in the {DEPARTMENT} department since {DATE_JOINED}.

{EMPLOYEE_NAME} is a permanent employee of our organization and is in good standing.

This letter is issued for employment verification purposes upon request.

For {COMPANY_NAME}

{AUTHORIZED_SIGNATORY}
HR Manager

Date: {CURRENT_DATE}',
    '["EMPLOYEE_NAME", "DESIGNATION", "DEPARTMENT", "DATE_JOINED", "COMPANY_NAME", "AUTHORIZED_SIGNATORY", "CURRENT_DATE"]',
    1
)
ON CONFLICT DO NOTHING;

-- Display created tables
\dt;