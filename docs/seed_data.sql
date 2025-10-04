-- Seed data for ESS Portal


-- Insert sample users (password is 'password123' hashed with bcrypt)
INSERT INTO users (email, password_hash, role, first_name, last_name, department, designation, date_joined) VALUES
('admin@company.com', '$2b$10$rOCmHOKLPwBJvNrFWWWJi.6C9kn6PvzPPZ7tNJ8yUhNkXGKH8Yc3i', 'admin', 'Admin', 'User', 'Human Resources', 'HR Manager', '2024-01-01'),
('john.manager@company.com', '$2b$10$rOCmHOKLPwBJvNrFWWWJi.6C9kn6PvzPPZ7tNJ8yUhNkXGKH8Yc3i', 'manager', 'John', 'Smith', 'Engineering', 'Engineering Manager', '2024-01-15'),
('jane.doe@company.com', '$2b$10$rOCmHOKLPwBJvNrFWWWJi.6C9kn6PvzPPZ7tNJ8yUhNkXGKH8Yc3i', 'employee', 'Jane', 'Doe', 'Engineering', 'Software Developer', '2024-02-01'),
('bob.wilson@company.com', '$2b$10$rOCmHOKLPwBJvNrFWWWJi.6C9kn6PvzPPZ7tNJ8yUhNkXGKH8Yc3i', 'employee', 'Bob', 'Wilson', 'Engineering', 'Senior Developer', '2024-01-20');

-- Update manager relationships (John Smith is manager for Jane and Bob)
UPDATE users SET manager_id = (SELECT id FROM users WHERE email = 'john.manager@company.com')
WHERE email IN ('jane.doe@company.com', 'bob.wilson@company.com');

-- Insert HR document templates
INSERT INTO hr_document_templates (template_name, template_type, template_content, placeholders, created_by) VALUES
('Standard Joining Letter', 'joining_letter',
'Dear {firstName} {lastName},

We are pleased to welcome you to our organization as {designation} in the {department} department.

Your employment with us will commence from {dateJoined}. We look forward to your valuable contributions.

Best regards,
HR Department',
JSON_ARRAY('firstName', 'lastName', 'designation', 'department', 'dateJoined'),
(SELECT id FROM users WHERE email = 'admin@company.com')),

('Employee Verification Letter', 'employee_verification',
'To Whom It May Concern,

This is to certify that {firstName} {lastName} is currently employed with our organization as {designation} in the {department} department since {dateJoined}.

This letter is issued upon the request of the employee for official purposes.

Best regards,
HR Department',
JSON_ARRAY('firstName', 'lastName', 'designation', 'department', 'dateJoined'),
(SELECT id FROM users WHERE email = 'admin@company.com'));

-- Insert sample attendance records
INSERT INTO attendance (user_id, date, check_in_time, check_out_time, total_hours, status) VALUES
((SELECT id FROM users WHERE email = 'jane.doe@company.com'), '2024-09-23', '2024-09-23 09:00:00', '2024-09-23 18:00:00', 8.0, 'present'),
((SELECT id FROM users WHERE email = 'jane.doe@company.com'), '2024-09-22', '2024-09-22 09:15:00', '2024-09-22 18:00:00', 7.75, 'late'),
((SELECT id FROM users WHERE email = 'bob.wilson@company.com'), '2024-09-23', '2024-09-23 08:45:00', '2024-09-23 17:45:00', 8.0, 'present'),
((SELECT id FROM users WHERE email = 'bob.wilson@company.com'), '2024-09-22', '2024-09-22 09:00:00', '2024-09-22 18:00:00', 8.0, 'present');

-- Insert sample leave requests
INSERT INTO leave_requests (employee_id, manager_id, leave_type, start_date, end_date, total_days, reason, status) VALUES
((SELECT id FROM users WHERE email = 'jane.doe@company.com'), (SELECT id FROM users WHERE email = 'john.manager@company.com'), 'sick_leave', '2024-09-25', '2024-09-25', 1, 'Fever and cold', 'pending'),
((SELECT id FROM users WHERE email = 'bob.wilson@company.com'), (SELECT id FROM users WHERE email = 'john.manager@company.com'), 'casual_leave', '2024-10-01', '2024-10-02', 2, 'Personal work', 'approved');