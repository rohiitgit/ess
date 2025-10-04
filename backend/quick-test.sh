#!/bin/bash

# Quick ESS Portal Test Suite
set -e

API_URL="http://localhost:5000/api/v1"
PASS=0
FAIL=0

pass() { echo "✓ $1"; ((PASS++)); }
fail() { echo "✗ $1: $2"; ((FAIL++)); }

echo "=== ESS Portal Quick Test Suite ==="
echo ""

# 1. Health Check
echo "1. Testing Health Check..."
RESP=$(curl -s "$API_URL/health")
if echo "$RESP" | grep -q "success"; then
    pass "Health check"
else
    fail "Health check" "No success in response"
fi

# 2. Authentication
echo -e "\n2. Testing Authentication..."
ADMIN_TOKEN=$(curl -s -X POST "$API_URL/auth/login" \
    -H "Content-Type: application/json" \
    -d '{"email":"admin@essportal.com","password":"admin123"}' | jq -r '.data.token')

if [ "$ADMIN_TOKEN" != "null" ] && [ -n "$ADMIN_TOKEN" ]; then
    pass "Admin login"
else
    fail "Admin login" "No token received"
    exit 1
fi

MANAGER_TOKEN=$(curl -s -X POST "$API_URL/auth/login" \
    -H "Content-Type: application/json" \
    -d '{"email":"manager@essportal.com","password":"admin123"}' | jq -r '.data.token')

if [ "$MANAGER_TOKEN" != "null" ] && [ -n "$MANAGER_TOKEN" ]; then
    pass "Manager login"
else
    fail "Manager login" "No token"
fi

EMPLOYEE_TOKEN=$(curl -s -X POST "$API_URL/auth/login" \
    -H "Content-Type: application/json" \
    -d '{"email":"employee@essportal.com","password":"admin123"}' | jq -r '.data.token')

if [ "$EMPLOYEE_TOKEN" != "null" ] && [ -n "$EMPLOYEE_TOKEN" ]; then
    pass "Employee login"
else
    fail "Employee login" "No token"
fi

# Test invalid login
STATUS=$(curl -s -w "%{http_code}" -o /dev/null -X POST "$API_URL/auth/login" \
    -H "Content-Type: application/json" \
    -d '{"email":"invalid@test.com","password":"wrong"}')
if [ "$STATUS" = "401" ] || [ "$STATUS" = "400" ]; then
    pass "Invalid login rejected"
else
    fail "Invalid login" "Expected 401/400, got $STATUS"
fi

# Test protected route without token
STATUS=$(curl -s -w "%{http_code}" -o /dev/null "$API_URL/auth/profile")
if [ "$STATUS" = "401" ]; then
    pass "Protected route requires auth"
else
    fail "Protected route" "Expected 401, got $STATUS"
fi

# 3. Profile Management
echo -e "\n3. Testing Profile Management..."
STATUS=$(curl -s -w "%{http_code}" -o /dev/null "$API_URL/profile" \
    -H "Authorization: Bearer $EMPLOYEE_TOKEN")
if [ "$STATUS" = "200" ]; then
    pass "Get profile"
else
    fail "Get profile" "Status $STATUS"
fi

STATUS=$(curl -s -w "%{http_code}" -o /dev/null -X PUT "$API_URL/profile" \
    -H "Authorization: Bearer $EMPLOYEE_TOKEN" \
    -H "Content-Type: application/json" \
    -d '{"firstName":"TestUser","lastName":"Updated"}')
if [ "$STATUS" = "200" ]; then
    pass "Update profile"
else
    fail "Update profile" "Status $STATUS"
fi

# 4. Attendance Management
echo -e "\n4. Testing Attendance Management..."
STATUS=$(curl -s -w "%{http_code}" -o /dev/null "$API_URL/attendance/today" \
    -H "Authorization: Bearer $EMPLOYEE_TOKEN")
if [ "$STATUS" = "200" ]; then
    pass "Get today's attendance"
else
    fail "Get today's attendance" "Status $STATUS"
fi

STATUS=$(curl -s -w "%{http_code}" -o /dev/null -X POST "$API_URL/attendance/check-in" \
    -H "Authorization: Bearer $EMPLOYEE_TOKEN")
if [ "$STATUS" = "200" ]; then
    pass "Check-in"
else
    fail "Check-in" "Status $STATUS"
fi

# Duplicate check-in should fail
STATUS=$(curl -s -w "%{http_code}" -o /dev/null -X POST "$API_URL/attendance/check-in" \
    -H "Authorization: Bearer $EMPLOYEE_TOKEN")
if [ "$STATUS" = "400" ]; then
    pass "Duplicate check-in prevented"
else
    fail "Duplicate check-in" "Should return 400, got $STATUS"
fi

STATUS=$(curl -s -w "%{http_code}" -o /dev/null "$API_URL/attendance/my-attendance" \
    -H "Authorization: Bearer $EMPLOYEE_TOKEN")
if [ "$STATUS" = "200" ]; then
    pass "Get attendance history"
else
    fail "Get attendance history" "Status $STATUS"
fi

STATUS=$(curl -s -w "%{http_code}" -o /dev/null "$API_URL/attendance/my-stats" \
    -H "Authorization: Bearer $EMPLOYEE_TOKEN")
if [ "$STATUS" = "200" ]; then
    pass "Get attendance stats"
else
    fail "Get attendance stats" "Status $STATUS"
fi

# Test manager team attendance
STATUS=$(curl -s -w "%{http_code}" -o /dev/null "$API_URL/attendance/team" \
    -H "Authorization: Bearer $MANAGER_TOKEN")
if [ "$STATUS" = "200" ]; then
    pass "Manager get team attendance"
else
    fail "Manager team attendance" "Status $STATUS"
fi

# Employee should not access team attendance
STATUS=$(curl -s -w "%{http_code}" -o /dev/null "$API_URL/attendance/team" \
    -H "Authorization: Bearer $EMPLOYEE_TOKEN")
if [ "$STATUS" = "403" ]; then
    pass "Employee blocked from team attendance"
else
    fail "RBAC team attendance" "Expected 403, got $STATUS"
fi

# 5. Leave Management
echo -e "\n5. Testing Leave Management..."
STATUS=$(curl -s -w "%{http_code}" -o /dev/null "$API_URL/leaves/my-leaves" \
    -H "Authorization: Bearer $EMPLOYEE_TOKEN")
if [ "$STATUS" = "200" ]; then
    pass "Get my leaves"
else
    fail "Get my leaves" "Status $STATUS"
fi

STATUS=$(curl -s -w "%{http_code}" -o /dev/null "$API_URL/leaves/stats" \
    -H "Authorization: Bearer $EMPLOYEE_TOKEN")
if [ "$STATUS" = "200" ]; then
    pass "Get leave stats"
else
    fail "Get leave stats" "Status $STATUS"
fi

# Apply leave
START_DATE=$(date -d "+7 days" +%Y-%m-%d)
END_DATE=$(date -d "+9 days" +%Y-%m-%d)
RESP=$(curl -s -X POST "$API_URL/leaves/apply" \
    -H "Authorization: Bearer $EMPLOYEE_TOKEN" \
    -H "Content-Type: application/json" \
    -d "{\"leaveType\":\"sick_leave\",\"startDate\":\"$START_DATE\",\"endDate\":\"$END_DATE\",\"reason\":\"Medical appointment and recovery period\"}")

LEAVE_ID=$(echo "$RESP" | jq -r '.data.id')
if [ "$LEAVE_ID" != "null" ] && [ -n "$LEAVE_ID" ]; then
    pass "Apply for leave (ID: $LEAVE_ID)"

    # Manager approves leave
    STATUS=$(curl -s -w "%{http_code}" -o /dev/null -X PUT "$API_URL/leaves/$LEAVE_ID/status" \
        -H "Authorization: Bearer $MANAGER_TOKEN" \
        -H "Content-Type: application/json" \
        -d '{"status":"approved","managerComments":"Approved"}')
    if [ "$STATUS" = "200" ]; then
        pass "Manager approve leave"
    else
        fail "Manager approve leave" "Status $STATUS"
    fi
else
    fail "Apply for leave" "No leave ID returned"
fi

# Test invalid date range
STATUS=$(curl -s -w "%{http_code}" -o /dev/null -X POST "$API_URL/leaves/apply" \
    -H "Authorization: Bearer $EMPLOYEE_TOKEN" \
    -H "Content-Type: application/json" \
    -d '{"leaveType":"sick_leave","startDate":"2025-12-31","endDate":"2025-12-01","reason":"Should fail"}')
if [ "$STATUS" = "400" ]; then
    pass "Invalid date range rejected"
else
    fail "Invalid date range" "Expected 400, got $STATUS"
fi

# Manager team leaves
STATUS=$(curl -s -w "%{http_code}" -o /dev/null "$API_URL/leaves/team" \
    -H "Authorization: Bearer $MANAGER_TOKEN")
if [ "$STATUS" = "200" ]; then
    pass "Manager get team leaves"
else
    fail "Manager team leaves" "Status $STATUS"
fi

# 6. HR Documents
echo -e "\n6. Testing HR Documents..."
STATUS=$(curl -s -w "%{http_code}" -o /dev/null "$API_URL/hr-documents/templates" \
    -H "Authorization: Bearer $EMPLOYEE_TOKEN")
if [ "$STATUS" = "200" ]; then
    pass "Get HR templates"
else
    fail "Get HR templates" "Status $STATUS"
fi

STATUS=$(curl -s -w "%{http_code}" -o /dev/null "$API_URL/hr-documents/requests/my-requests" \
    -H "Authorization: Bearer $EMPLOYEE_TOKEN")
if [ "$STATUS" = "200" ]; then
    pass "Get my HR requests"
else
    fail "Get my HR requests" "Status $STATUS"
fi

# Request document
RESP=$(curl -s -X POST "$API_URL/hr-documents/requests" \
    -H "Authorization: Bearer $EMPLOYEE_TOKEN" \
    -H "Content-Type: application/json" \
    -d '{"templateId":1,"requestReason":"Required for visa application"}')

REQUEST_ID=$(echo "$RESP" | jq -r '.data.id')
if [ "$REQUEST_ID" != "null" ] && [ -n "$REQUEST_ID" ]; then
    pass "Request HR document (ID: $REQUEST_ID)"

    # Admin approves and generates
    STATUS=$(curl -s -w "%{http_code}" -o /dev/null -X PUT "$API_URL/hr-documents/requests/$REQUEST_ID/status" \
        -H "Authorization: Bearer $ADMIN_TOKEN" \
        -H "Content-Type: application/json" \
        -d '{"status":"approved","managerComments":"Approved"}')
    if [ "$STATUS" = "200" ]; then
        pass "Admin approve document request"

        # Wait for generation
        sleep 1

        # Test download
        curl -s "$API_URL/hr-documents/requests/$REQUEST_ID/download" \
            -H "Authorization: Bearer $EMPLOYEE_TOKEN" \
            -o /tmp/test_doc.pdf
        if [ -f /tmp/test_doc.pdf ] && [ -s /tmp/test_doc.pdf ]; then
            SIZE=$(stat -f%z /tmp/test_doc.pdf 2>/dev/null || stat -c%s /tmp/test_doc.pdf)
            pass "Download generated document ($SIZE bytes)"
            rm -f /tmp/test_doc.pdf
        else
            fail "Download document" "File not created or empty"
        fi
    else
        fail "Approve document" "Status $STATUS"
    fi
else
    fail "Request document" "No request ID"
fi

# Admin stats
STATUS=$(curl -s -w "%{http_code}" -o /dev/null "$API_URL/hr-documents/requests/stats" \
    -H "Authorization: Bearer $ADMIN_TOKEN")
if [ "$STATUS" = "200" ]; then
    pass "Admin get HR stats"
else
    fail "Admin HR stats" "Status $STATUS"
fi

# 7. Reports
echo -e "\n7. Testing Reports..."
TODAY=$(date +%Y-%m-%d)
LAST_MONTH=$(date -d "30 days ago" +%Y-%m-%d)

STATUS=$(curl -s -w "%{http_code}" -o /dev/null "$API_URL/reports/my-attendance?startDate=$LAST_MONTH&endDate=$TODAY" \
    -H "Authorization: Bearer $EMPLOYEE_TOKEN")
if [ "$STATUS" = "200" ]; then
    pass "Get my attendance report"
else
    fail "My attendance report" "Status $STATUS"
fi

STATUS=$(curl -s -w "%{http_code}" -o /dev/null "$API_URL/reports/team-attendance?startDate=$LAST_MONTH&endDate=$TODAY" \
    -H "Authorization: Bearer $MANAGER_TOKEN")
if [ "$STATUS" = "200" ]; then
    pass "Manager team attendance report"
else
    fail "Team attendance report" "Status $STATUS"
fi

# PDF export
curl -s "$API_URL/reports/export/pdf?startDate=$LAST_MONTH&endDate=$TODAY&reportType=my-attendance" \
    -H "Authorization: Bearer $EMPLOYEE_TOKEN" \
    -o /tmp/test_report.pdf
if [ -f /tmp/test_report.pdf ] && [ -s /tmp/test_report.pdf ]; then
    SIZE=$(stat -f%z /tmp/test_report.pdf 2>/dev/null || stat -c%s /tmp/test_report.pdf)
    pass "Export PDF report ($SIZE bytes)"
    rm -f /tmp/test_report.pdf
else
    fail "PDF export" "File not created"
fi

# Excel export
curl -s "$API_URL/reports/export/excel?startDate=$LAST_MONTH&endDate=$TODAY&reportType=my-attendance" \
    -H "Authorization: Bearer $EMPLOYEE_TOKEN" \
    -o /tmp/test_report.xlsx
if [ -f /tmp/test_report.xlsx ] && [ -s /tmp/test_report.xlsx ]; then
    SIZE=$(stat -f%z /tmp/test_report.xlsx 2>/dev/null || stat -c%s /tmp/test_report.xlsx)
    pass "Export Excel report ($SIZE bytes)"
    rm -f /tmp/test_report.xlsx
else
    fail "Excel export" "File not created"
fi

# 8. Security Tests
echo -e "\n8. Testing Security..."

# SQL injection
STATUS=$(curl -s -w "%{http_code}" -o /dev/null -X POST "$API_URL/auth/login" \
    -H "Content-Type: application/json" \
    -d '{"email":"admin@test.com OR 1=1--","password":"test"}')
if [ "$STATUS" = "400" ] || [ "$STATUS" = "401" ]; then
    pass "SQL injection blocked"
else
    fail "SQL injection" "Expected 400/401, got $STATUS"
fi

# Empty fields
STATUS=$(curl -s -w "%{http_code}" -o /dev/null -X POST "$API_URL/auth/login" \
    -H "Content-Type: application/json" \
    -d '{"email":"","password":""}')
if [ "$STATUS" = "400" ]; then
    pass "Empty fields rejected"
else
    fail "Empty fields" "Expected 400, got $STATUS"
fi

# Invalid email format
STATUS=$(curl -s -w "%{http_code}" -o /dev/null -X POST "$API_URL/auth/login" \
    -H "Content-Type: application/json" \
    -d '{"email":"notanemail","password":"test"}')
if [ "$STATUS" = "400" ]; then
    pass "Invalid email rejected"
else
    fail "Invalid email" "Expected 400, got $STATUS"
fi

# RBAC - employee accessing admin endpoint
STATUS=$(curl -s -w "%{http_code}" -o /dev/null -X POST "$API_URL/hr-documents/templates" \
    -H "Authorization: Bearer $EMPLOYEE_TOKEN" \
    -H "Content-Type: application/json" \
    -d '{"templateName":"Test","templateType":"joining_letter","templateContent":"Test"}')
if [ "$STATUS" = "403" ]; then
    pass "RBAC prevents employee from admin endpoint"
else
    fail "RBAC admin endpoint" "Expected 403, got $STATUS"
fi

# Summary
echo ""
echo "================================"
echo "TEST SUMMARY"
echo "================================"
echo "Total: $((PASS + FAIL))"
echo "Passed: $PASS"
echo "Failed: $FAIL"
echo ""

if [ $FAIL -eq 0 ]; then
    echo "✓ ALL TESTS PASSED!"
    echo ""
    echo "Tested Features:"
    echo "  ✓ Health check"
    echo "  ✓ Authentication (login, invalid credentials, token validation)"
    echo "  ✓ Profile management (get, update)"
    echo "  ✓ Attendance (check-in, duplicate prevention, history, stats, team view)"
    echo "  ✓ Leaves (apply, approve, invalid dates, manager view)"
    echo "  ✓ HR Documents (templates, request, approve, PDF generation, download)"
    echo "  ✓ Reports (attendance reports, PDF export, Excel export)"
    echo "  ✓ Security (SQL injection, validation, RBAC)"
    exit 0
else
    echo "✗ SOME TESTS FAILED"
    echo "Pass rate: $(awk "BEGIN {printf \"%.1f\", ($PASS/($PASS+$FAIL))*100}")%"
    exit 1
fi