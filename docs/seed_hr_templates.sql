-- Insert default HR document templates for the ESS Portal
-- Run this after the main schema is created

-- Get the admin user ID (assuming admin@essportal.com exists)
-- You can replace this with the actual admin user ID

-- Joining Letter Template
INSERT INTO hr_document_templates (template_name, template_type, template_content, placeholders, created_by) VALUES (
  'Standard Joining Letter',
  'joining_letter',
  'COMPANY LETTERHEAD

Date: {CURRENT_DATE}

To,
{EMPLOYEE_NAME}
{EMAIL}

Subject: Welcome to [Company Name] - Joining Letter

Dear {FIRST_NAME},

We are pleased to inform you that you have been selected for the position of {DESIGNATION} in the {DEPARTMENT} department at [Company Name]. We welcome you to our organization and look forward to your valuable contribution.

Your employment with us will commence from {DATE_JOINED}. Please report to your immediate supervisor at 9:00 AM on your first day.

Terms and Conditions:
1. You will be on probation for a period of 6 months from your date of joining.
2. Your initial gross salary and other benefits have been communicated to you separately.
3. You are expected to maintain confidentiality of all company information.
4. Please bring all required documents and complete the joining formalities on your first day.

We are confident that you will be a valuable addition to our team and wish you a successful career with us.

Welcome aboard!

Yours sincerely,

[Manager Name]
[Designation]
[Company Name]

Employee ID: {EMPLOYEE_ID}',
  '["EMPLOYEE_NAME", "FIRST_NAME", "EMAIL", "DESIGNATION", "DEPARTMENT", "DATE_JOINED", "CURRENT_DATE", "EMPLOYEE_ID"]',
  1
) ON CONFLICT (template_name) DO NOTHING;

-- Experience Certificate Template
INSERT INTO hr_document_templates (template_name, template_type, template_content, placeholders, created_by) VALUES (
  'Standard Experience Certificate',
  'experience_certificate',
  'COMPANY LETTERHEAD

EXPERIENCE CERTIFICATE

Date: {CURRENT_DATE}

To Whom It May Concern,

This is to certify that {EMPLOYEE_NAME} was employed with [Company Name] as {DESIGNATION} in the {DEPARTMENT} department from {DATE_JOINED} to [DATE_LEFT].

During the tenure of employment, {FIRST_NAME} has shown dedication and commitment towards the assigned responsibilities. {FIRST_NAME} has been a valuable team member and has contributed significantly to the organization.

{FIRST_NAME} is leaving the organization on [REASON_FOR_LEAVING] and we wish {FIRST_NAME} all the best for future endeavors.

This certificate is issued upon the request of the employee for official purposes.


Yours sincerely,

[Manager Name]
[Designation]
HR Department
[Company Name]

Note: This is a computer-generated certificate and does not require a signature.

Employee ID: {EMPLOYEE_ID}
Certificate Issue Date: {CURRENT_DATE}',
  '["EMPLOYEE_NAME", "FIRST_NAME", "DESIGNATION", "DEPARTMENT", "DATE_JOINED", "CURRENT_DATE", "EMPLOYEE_ID"]',
  1
) ON CONFLICT (template_name) DO NOTHING;

-- Address Verification Letter
INSERT INTO hr_document_templates (template_name, template_type, template_content, placeholders, created_by) VALUES (
  'Employee Address Verification Letter',
  'address_verification',
  'COMPANY LETTERHEAD

EMPLOYEE ADDRESS VERIFICATION LETTER

Date: {CURRENT_DATE}

To Whom It May Concern,

This is to certify that {EMPLOYEE_NAME} is currently employed with [Company Name] as {DESIGNATION} in the {DEPARTMENT} department since {DATE_JOINED}.

Employee Details:
- Full Name: {EMPLOYEE_NAME}
- Employee ID: {EMPLOYEE_ID}
- Designation: {DESIGNATION}
- Department: {DEPARTMENT}
- Email: {EMAIL}
- Date of Joining: {DATE_JOINED}

This letter is being issued for address verification and other official purposes as requested by the employee.

If you need any additional information, please feel free to contact us.


Yours sincerely,

[Manager Name]
[Designation]
HR Department
[Company Name]
[Company Address]
[Phone Number]
[Email]

This is a computer-generated letter issued on {CURRENT_DATE}.',
  '["EMPLOYEE_NAME", "FIRST_NAME", "DESIGNATION", "DEPARTMENT", "EMAIL", "DATE_JOINED", "CURRENT_DATE", "EMPLOYEE_ID"]',
  1
) ON CONFLICT (template_name) DO NOTHING;

-- Employee Verification Letter
INSERT INTO hr_document_templates (template_name, template_type, template_content, placeholders, created_by) VALUES (
  'Employee Verification Letter',
  'employee_verification',
  'COMPANY LETTERHEAD

EMPLOYEE VERIFICATION LETTER

Date: {CURRENT_DATE}

To Whom It May Concern,

This letter serves to verify the employment of {EMPLOYEE_NAME} with [Company Name].

Employee Information:
- Full Name: {EMPLOYEE_NAME}
- Employee ID: {EMPLOYEE_ID}
- Designation: {DESIGNATION}
- Department: {DEPARTMENT}
- Employment Status: Active
- Date of Joining: {DATE_JOINED}
- Work Email: {EMAIL}

{FIRST_NAME} is a regular employee of our organization and is currently working with us in good standing. This verification is provided for official and legal purposes.

Should you require any additional information or clarification, please do not hesitate to contact our HR department.


Yours faithfully,

[Manager Name]
[Designation]
Human Resources Department
[Company Name]

Contact Information:
[Company Address]
Phone: [Phone Number]
Email: [HR Email]

Certificate Issued On: {CURRENT_DATE}',
  '["EMPLOYEE_NAME", "FIRST_NAME", "DESIGNATION", "DEPARTMENT", "EMAIL", "DATE_JOINED", "CURRENT_DATE", "EMPLOYEE_ID"]',
  1
) ON CONFLICT (template_name) DO NOTHING;

-- Salary Certificate Template
INSERT INTO hr_document_templates (template_name, template_type, template_content, placeholders, created_by) VALUES (
  'Salary Certificate',
  'salary_certificate',
  'COMPANY LETTERHEAD

SALARY CERTIFICATE

Date: {CURRENT_DATE}

To Whom It May Concern,

This is to certify that {EMPLOYEE_NAME} is employed with [Company Name] as {DESIGNATION} in the {DEPARTMENT} department since {DATE_JOINED}.

The employee is drawing a gross monthly salary of [GROSS_SALARY] as per the company records.

Salary Structure:
- Basic Salary: [BASIC_SALARY]
- House Rent Allowance: [HRA]
- Other Allowances: [OTHER_ALLOWANCES]
- Gross Monthly Salary: [GROSS_SALARY]

This certificate is issued for the purpose of [PURPOSE] as requested by the employee.

Note: This salary certificate is based on the current salary structure and is subject to statutory deductions as applicable.


Yours sincerely,

[Manager Name]
[Designation]
HR Department
[Company Name]

Employee Details:
- Employee ID: {EMPLOYEE_ID}
- Email: {EMAIL}
- Certificate Issue Date: {CURRENT_DATE}

This is a computer-generated certificate.',
  '["EMPLOYEE_NAME", "FIRST_NAME", "DESIGNATION", "DEPARTMENT", "EMAIL", "DATE_JOINED", "CURRENT_DATE", "EMPLOYEE_ID"]',
  1
) ON CONFLICT (template_name) DO NOTHING;

-- Relieving Letter Template
INSERT INTO hr_document_templates (template_name, template_type, template_content, placeholders, created_by) VALUES (
  'Standard Relieving Letter',
  'relieving_letter',
  'COMPANY LETTERHEAD

RELIEVING LETTER

Date: {CURRENT_DATE}

To,
{EMPLOYEE_NAME}
{EMAIL}

Subject: Relieving Letter

Dear {FIRST_NAME},

This letter acknowledges receipt of your resignation dated [RESIGNATION_DATE] from your position as {DESIGNATION} in the {DEPARTMENT} department.

Your resignation has been accepted and you are hereby relieved from your duties with [Company Name] effective [LAST_WORKING_DAY].

During your tenure with us from {DATE_JOINED} to [LAST_WORKING_DAY], you have been a valuable member of our organization. We appreciate your contributions and wish you success in your future endeavors.

Clearance Details:
- All company property has been returned: [YES/NO]
- Final settlement processed: [YES/NO]
- No dues certificate: [YES/NO]

We wish you all the best for your future career.


Yours sincerely,

[Manager Name]
[Designation]
HR Department
[Company Name]

Employee ID: {EMPLOYEE_ID}
Last Working Day: [LAST_WORKING_DAY]
Issue Date: {CURRENT_DATE}',
  '["EMPLOYEE_NAME", "FIRST_NAME", "DESIGNATION", "DEPARTMENT", "EMAIL", "DATE_JOINED", "CURRENT_DATE", "EMPLOYEE_ID"]',
  1
) ON CONFLICT (template_name) DO NOTHING;

-- Display message
SELECT 'HR Document Templates seeded successfully!' as message;
SELECT template_name, template_type, created_at FROM hr_document_templates ORDER BY template_type;