#!/bin/bash

# ESS Portal Comprehensive Test Suite
# Tests all API endpoints with detailed validation

set -e

# Configuration
API_BASE_URL="${API_BASE_URL:-http://localhost:5000/api/v1}"
COLOR_GREEN='\033[0;32m'
COLOR_RED='\033[0;31m'
COLOR_YELLOW='\033[1;33m'
COLOR_BLUE='\033[0;34m'
COLOR_NC='\033[0m'

# Test credentials
ADMIN_EMAIL="admin@essportal.com"
MANAGER_EMAIL="manager@essportal.com"
EMPLOYEE_EMAIL="employee@essportal.com"
TEST_PASSWORD="admin123"

# Global variables
ADMIN_TOKEN=""
MANAGER_TOKEN=""
EMPLOYEE_TOKEN=""
TESTS_PASSED=0
TESTS_FAILED=0
TESTS_TOTAL=0

# Function to print colored output
print_success() {
    echo -e "${COLOR_GREEN}✓ PASS${COLOR_NC}: $1"
    ((TESTS_PASSED++))
    ((TESTS_TOTAL++))
}

print_fail() {
    echo -e "${COLOR_RED}✗ FAIL${COLOR_NC}: $1"
    echo -e "${COLOR_RED}  $2${COLOR_NC}"
    ((TESTS_FAILED++))
    ((TESTS_TOTAL++))
}

print_info() {
    echo -e "${COLOR_BLUE}ℹ${COLOR_NC} $1"
}

print_section() {
    echo ""
    echo "=================================================="
    echo -e "${COLOR_YELLOW}$1${COLOR_NC}"
    echo "=================================================="
}

# Function to test API endpoint
test_api() {
    local test_name=$1
    local method=$2
    local endpoint=$3
    local token=$4
    local data=$5
    local expected_status=${6:-200}

    local auth_header=""
    if [ -n "$token" ]; then
        auth_header="-H \"Authorization: Bearer $token\""
    fi

    local response
    if [ "$method" = "GET" ]; then
        response=$(curl -s -w "\nHTTP_CODE:%{http_code}" "$API_BASE_URL$endpoint" \
            $([ -n "$token" ] && echo "-H \"Authorization: Bearer $token\"") 2>&1)
    elif [ "$method" = "POST" ]; then
        response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST "$API_BASE_URL$endpoint" \
            -H "Content-Type: application/json" \
            $([ -n "$token" ] && echo "-H \"Authorization: Bearer $token\"") \
            -d "$data" 2>&1)
    elif [ "$method" = "PUT" ]; then
        response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X PUT "$API_BASE_URL$endpoint" \
            -H "Content-Type: application/json" \
            $([ -n "$token" ] && echo "-H \"Authorization: Bearer $token\"") \
            -d "$data" 2>&1)
    elif [ "$method" = "DELETE" ]; then
        response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X DELETE "$API_BASE_URL$endpoint" \
            $([ -n "$token" ] && echo "-H \"Authorization: Bearer $token\"") 2>&1)
    fi

    local http_code=$(echo "$response" | tail -1 | grep -o '[0-9]\+$')
    local body=$(echo "$response" | sed '$d')

    if [ "$http_code" -eq "$expected_status" ]; then
        print_success "$test_name (Status: $http_code)"
        return 0
    else
        print_fail "$test_name" "Expected status $expected_status but got $http_code - Response: $(echo $body | head -c 100)"
        return 1
    fi
}

# Test health check
test_health() {
    print_section "1. HEALTH CHECK"
    test_api "Health endpoint" "GET" "/health" "" "" 200
}

# Test authentication
test_authentication() {
    print_section "2. AUTHENTICATION & AUTHORIZATION"

    # Test login with invalid credentials
    print_info "Testing invalid login..."
    local response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST "$API_BASE_URL/auth/login" \
        -H "Content-Type: application/json" \
        -d '{"email":"invalid@test.com","password":"wrong"}')
    local http_code=$(echo "$response" | grep "HTTP_CODE" | cut -d':' -f2)

    if [ "$http_code" -eq 401 ] || [ "$http_code" -eq 400 ]; then
        print_success "Invalid login rejected correctly"
    else
        print_fail "Invalid login should be rejected" "Got status $http_code"
    fi

    # Login as admin
    print_info "Logging in as Admin..."
    local response=$(curl -s -X POST "$API_BASE_URL/auth/login" \
        -H "Content-Type: application/json" \
        -d "{\"email\":\"$ADMIN_EMAIL\",\"password\":\"$TEST_PASSWORD\"}")

    ADMIN_TOKEN=$(echo $response | jq -r '.data.token' 2>/dev/null)
    if [ -n "$ADMIN_TOKEN" ] && [ "$ADMIN_TOKEN" != "null" ]; then
        print_success "Admin login successful"
    else
        print_fail "Admin login failed" "Response: $response"
        return 1
    fi

    # Login as manager
    print_info "Logging in as Manager..."
    response=$(curl -s -X POST "$API_BASE_URL/auth/login" \
        -H "Content-Type: application/json" \
        -d "{\"email\":\"$MANAGER_EMAIL\",\"password\":\"$TEST_PASSWORD\"}")

    MANAGER_TOKEN=$(echo $response | jq -r '.data.token' 2>/dev/null)
    if [ -n "$MANAGER_TOKEN" ] && [ "$MANAGER_TOKEN" != "null" ]; then
        print_success "Manager login successful"
    else
        print_fail "Manager login failed" "No token received"
    fi

    # Login as employee
    print_info "Logging in as Employee..."
    response=$(curl -s -X POST "$API_BASE_URL/auth/login" \
        -H "Content-Type: application/json" \
        -d "{\"email\":\"$EMPLOYEE_EMAIL\",\"password\":\"$TEST_PASSWORD\"}")

    EMPLOYEE_TOKEN=$(echo $response | jq -r '.data.token' 2>/dev/null)
    if [ -n "$EMPLOYEE_TOKEN" ] && [ "$EMPLOYEE_TOKEN" != "null" ]; then
        print_success "Employee login successful"
    else
        print_fail "Employee login failed" "No token received"
    fi

    # Test get profile
    test_api "Get employee profile" "GET" "/auth/profile" "$EMPLOYEE_TOKEN" "" 200

    # Test accessing protected route without token
    print_info "Testing protected route without token..."
    response=$(curl -s -w "\nHTTP_CODE:%{http_code}" "$API_BASE_URL/auth/profile")
    http_code=$(echo "$response" | grep "HTTP_CODE" | cut -d':' -f2)

    if [ "$http_code" -eq 401 ]; then
        print_success "Protected route requires authentication"
    else
        print_fail "Protected route should require token" "Got status $http_code"
    fi

    # Test invalid token
    print_info "Testing invalid token..."
    response=$(curl -s -w "\nHTTP_CODE:%{http_code}" "$API_BASE_URL/auth/profile" \
        -H "Authorization: Bearer invalid.token.here")
    http_code=$(echo "$response" | grep "HTTP_CODE" | cut -d':' -f2)

    if [ "$http_code" -eq 401 ] || [ "$http_code" -eq 403 ]; then
        print_success "Invalid token rejected correctly"
    else
        print_fail "Invalid token should be rejected" "Got status $http_code"
    fi
}

# Test profile management
test_profile() {
    print_section "3. PROFILE MANAGEMENT"

    test_api "Get user profile" "GET" "/profile" "$EMPLOYEE_TOKEN" "" 200

    # Test profile update
    print_info "Testing profile update..."
    local update_data='{"firstName":"TestFirstName","lastName":"TestLastName","department":"Engineering","designation":"Senior Developer"}'
    test_api "Update profile" "PUT" "/profile" "$EMPLOYEE_TOKEN" "$update_data" 200

    # Verify update
    print_info "Verifying profile update..."
    response=$(curl -s "$API_BASE_URL/profile" -H "Authorization: Bearer $EMPLOYEE_TOKEN")
    first_name=$(echo $response | jq -r '.data.firstName' 2>/dev/null)

    if [ "$first_name" = "TestFirstName" ]; then
        print_success "Profile update verified"
    else
        print_fail "Profile update not reflected" "Expected 'TestFirstName', got '$first_name'"
    fi
}

# Test attendance management
test_attendance() {
    print_section "4. ATTENDANCE MANAGEMENT"

    test_api "Get today's attendance" "GET" "/attendance/today" "$EMPLOYEE_TOKEN" "" 200
    test_api "Check-in" "POST" "/attendance/check-in" "$EMPLOYEE_TOKEN" "" 200

    # Test duplicate check-in
    print_info "Testing duplicate check-in prevention..."
    response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST "$API_BASE_URL/attendance/check-in" \
        -H "Authorization: Bearer $EMPLOYEE_TOKEN")
    http_code=$(echo "$response" | grep "HTTP_CODE" | cut -d':' -f2)

    if [ "$http_code" -eq 400 ]; then
        print_success "Duplicate check-in prevented"
    else
        print_fail "Duplicate check-in should be prevented" "Got status $http_code"
    fi

    test_api "Get attendance history" "GET" "/attendance/my-attendance?page=1&limit=10" "$EMPLOYEE_TOKEN" "" 200
    test_api "Get attendance stats" "GET" "/attendance/my-stats" "$EMPLOYEE_TOKEN" "" 200

    # Test date range
    local today=$(date +%Y-%m-%d)
    local last_month=$(date -d "30 days ago" +%Y-%m-%d)
    test_api "Get attendance by date range" "GET" "/attendance/date-range?startDate=$last_month&endDate=$today" "$EMPLOYEE_TOKEN" "" 200

    # Test manager team attendance
    if [ -n "$MANAGER_TOKEN" ]; then
        test_api "Get team attendance (Manager)" "GET" "/attendance/team" "$MANAGER_TOKEN" "" 200
    fi

    # Test employee cannot access team attendance
    print_info "Testing employee cannot access team attendance..."
    response=$(curl -s -w "\nHTTP_CODE:%{http_code}" "$API_BASE_URL/attendance/team" \
        -H "Authorization: Bearer $EMPLOYEE_TOKEN")
    http_code=$(echo "$response" | grep "HTTP_CODE" | cut -d':' -f2)

    if [ "$http_code" -eq 403 ]; then
        print_success "Employee correctly blocked from team attendance"
    else
        print_fail "Employee should not access team attendance" "Got status $http_code"
    fi
}

# Test leave management
test_leaves() {
    print_section "5. LEAVE MANAGEMENT"

    test_api "Get my leaves" "GET" "/leaves/my-leaves?page=1&limit=20" "$EMPLOYEE_TOKEN" "" 200
    test_api "Get leave statistics" "GET" "/leaves/stats" "$EMPLOYEE_TOKEN" "" 200

    # Test apply leave
    print_info "Testing leave application..."
    local start_date=$(date -d "+7 days" +%Y-%m-%d)
    local end_date=$(date -d "+9 days" +%Y-%m-%d)
    local leave_data="{\"leaveType\":\"sick_leave\",\"startDate\":\"$start_date\",\"endDate\":\"$end_date\",\"reason\":\"Medical appointment and recovery period\"}"

    response=$(curl -s -X POST "$API_BASE_URL/leaves/apply" \
        -H "Content-Type: application/json" \
        -H "Authorization: Bearer $EMPLOYEE_TOKEN" \
        -d "$leave_data")

    local leave_id=$(echo $response | jq -r '.data.id' 2>/dev/null)
    if [ -n "$leave_id" ] && [ "$leave_id" != "null" ]; then
        print_success "Leave application submitted (ID: $leave_id)"

        # Test manager can see team leaves
        if [ -n "$MANAGER_TOKEN" ]; then
            test_api "Get team leaves (Manager)" "GET" "/leaves/team?status=pending" "$MANAGER_TOKEN" "" 200

            # Test leave approval
            print_info "Testing leave approval..."
            local approval_data='{"status":"approved","managerComments":"Approved. Get well soon!"}'
            test_api "Approve leave (Manager)" "PUT" "/leaves/$leave_id/status" "$MANAGER_TOKEN" "$approval_data" 200

            # Verify leave status
            response=$(curl -s "$API_BASE_URL/leaves/$leave_id" -H "Authorization: Bearer $EMPLOYEE_TOKEN")
            status=$(echo $response | jq -r '.data.status' 2>/dev/null)

            if [ "$status" = "approved" ]; then
                print_success "Leave status updated to approved"
            else
                print_fail "Leave status not updated" "Expected 'approved', got '$status'"
            fi
        fi
    else
        print_fail "Leave application failed" "Response: $response"
    fi

    # Test invalid date range
    print_info "Testing invalid date range..."
    local invalid_leave='{"leaveType":"sick_leave","startDate":"2025-12-31","endDate":"2025-12-01","reason":"This should fail"}'
    response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST "$API_BASE_URL/leaves/apply" \
        -H "Content-Type: application/json" \
        -H "Authorization: Bearer $EMPLOYEE_TOKEN" \
        -d "$invalid_leave")
    http_code=$(echo "$response" | grep "HTTP_CODE" | cut -d':' -f2)

    if [ "$http_code" -eq 400 ]; then
        print_success "Invalid date range rejected"
    else
        print_fail "Invalid date range should be rejected" "Got status $http_code"
    fi
}

# Test HR documents
test_hr_documents() {
    print_section "6. HR DOCUMENT MANAGEMENT"

    test_api "Get HR templates" "GET" "/hr-documents/templates" "$EMPLOYEE_TOKEN" "" 200
    test_api "Get my HR requests" "GET" "/hr-documents/requests/my-requests" "$EMPLOYEE_TOKEN" "" 200

    # Test document request
    print_info "Testing document request..."
    local request_data='{"templateId":1,"requestReason":"Required for visa application processing"}'

    response=$(curl -s -X POST "$API_BASE_URL/hr-documents/requests" \
        -H "Content-Type: application/json" \
        -H "Authorization: Bearer $EMPLOYEE_TOKEN" \
        -d "$request_data")

    local request_id=$(echo $response | jq -r '.data.id' 2>/dev/null)
    if [ -n "$request_id" ] && [ "$request_id" != "null" ]; then
        print_success "HR document request submitted (ID: $request_id)"

        # Test manager/admin can see team requests
        if [ -n "$ADMIN_TOKEN" ]; then
            test_api "Get team HR requests (Admin)" "GET" "/hr-documents/requests/team" "$ADMIN_TOKEN" "" 200
            test_api "Get HR request stats (Admin)" "GET" "/hr-documents/requests/stats" "$ADMIN_TOKEN" "" 200

            # Test document approval and generation
            print_info "Testing document approval and PDF generation..."
            local approval_data='{"status":"approved","managerComments":"Approved for processing"}'

            response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X PUT "$API_BASE_URL/hr-documents/requests/$request_id/status" \
                -H "Content-Type: application/json" \
                -H "Authorization: Bearer $ADMIN_TOKEN" \
                -d "$approval_data")
            http_code=$(echo "$response" | grep "HTTP_CODE" | cut -d':' -f2)

            if [ "$http_code" -eq 200 ]; then
                print_success "Document approved and generated"

                # Wait a moment for generation
                sleep 1

                # Test document download
                print_info "Testing document download..."
                response=$(curl -s -w "\nHTTP_CODE:%{http_code}" \
                    "$API_BASE_URL/hr-documents/requests/$request_id/download" \
                    -H "Authorization: Bearer $EMPLOYEE_TOKEN" \
                    -o /tmp/test_document.pdf)
                http_code=$(echo "$response" | grep "HTTP_CODE" | cut -d':' -f2)

                if [ "$http_code" -eq 200 ] && [ -f /tmp/test_document.pdf ]; then
                    local file_size=$(stat -f%z /tmp/test_document.pdf 2>/dev/null || stat -c%s /tmp/test_document.pdf)
                    if [ "$file_size" -gt 100 ]; then
                        print_success "Document downloaded successfully (${file_size} bytes)"
                        rm -f /tmp/test_document.pdf
                    else
                        print_fail "Downloaded file too small" "Size: ${file_size} bytes"
                    fi
                else
                    print_fail "Document download failed" "Status: $http_code"
                fi
            else
                print_fail "Document approval failed" "Status: $http_code"
            fi
        fi
    else
        print_fail "HR document request failed" "Response: $response"
    fi
}

# Test reports
test_reports() {
    print_section "7. REPORTS & EXPORTS"

    local today=$(date +%Y-%m-%d)
    local last_month=$(date -d "30 days ago" +%Y-%m-%d)

    test_api "Get my attendance report" "GET" "/reports/my-attendance?startDate=$last_month&endDate=$today&status=all" "$EMPLOYEE_TOKEN" "" 200

    if [ -n "$MANAGER_TOKEN" ]; then
        test_api "Get team attendance report (Manager)" "GET" "/reports/team-attendance?startDate=$last_month&endDate=$today" "$MANAGER_TOKEN" "" 200
        test_api "Get departments" "GET" "/reports/departments" "$MANAGER_TOKEN" "" 200
        test_api "Get team members (Manager)" "GET" "/reports/team-members" "$MANAGER_TOKEN" "" 200
    fi

    # Test PDF export
    print_info "Testing PDF export..."
    response=$(curl -s -w "\nHTTP_CODE:%{http_code}" \
        "$API_BASE_URL/reports/export/pdf?startDate=$last_month&endDate=$today&reportType=my-attendance" \
        -H "Authorization: Bearer $EMPLOYEE_TOKEN" \
        -o /tmp/test_report.pdf)
    http_code=$(echo "$response" | grep "HTTP_CODE" | cut -d':' -f2)

    if [ "$http_code" -eq 200 ] && [ -f /tmp/test_report.pdf ]; then
        local file_size=$(stat -f%z /tmp/test_report.pdf 2>/dev/null || stat -c%s /tmp/test_report.pdf)
        if [ "$file_size" -gt 100 ]; then
            print_success "PDF export successful (${file_size} bytes)"
            rm -f /tmp/test_report.pdf
        else
            print_fail "PDF export file too small" "Size: ${file_size} bytes"
        fi
    else
        print_fail "PDF export failed" "Status: $http_code"
    fi

    # Test Excel export
    print_info "Testing Excel export..."
    response=$(curl -s -w "\nHTTP_CODE:%{http_code}" \
        "$API_BASE_URL/reports/export/excel?startDate=$last_month&endDate=$today&reportType=my-attendance" \
        -H "Authorization: Bearer $EMPLOYEE_TOKEN" \
        -o /tmp/test_report.xlsx)
    http_code=$(echo "$response" | grep "HTTP_CODE" | cut -d':' -f2)

    if [ "$http_code" -eq 200 ] && [ -f /tmp/test_report.xlsx ]; then
        local file_size=$(stat -f%z /tmp/test_report.xlsx 2>/dev/null || stat -c%s /tmp/test_report.xlsx)
        if [ "$file_size" -gt 100 ]; then
            print_success "Excel export successful (${file_size} bytes)"
            rm -f /tmp/test_report.xlsx
        else
            print_fail "Excel export file too small" "Size: ${file_size} bytes"
        fi
    else
        print_fail "Excel export failed" "Status: $http_code"
    fi
}

# Test security and edge cases
test_security() {
    print_section "8. SECURITY & EDGE CASES"

    # Test SQL injection attempt
    print_info "Testing SQL injection prevention..."
    local sql_injection='{"email":"admin@test.com OR 1=1--","password":"test"}'
    response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST "$API_BASE_URL/auth/login" \
        -H "Content-Type: application/json" \
        -d "$sql_injection")
    http_code=$(echo "$response" | grep "HTTP_CODE" | cut -d':' -f2)

    if [ "$http_code" -eq 400 ] || [ "$http_code" -eq 401 ]; then
        print_success "SQL injection attempt blocked"
    else
        print_fail "SQL injection not properly handled" "Got status $http_code"
    fi

    # Test XSS in text field
    print_info "Testing XSS prevention..."
    local xss_data='{"firstName":"<script>alert(\"XSS\")</script>","lastName":"Test"}'
    response=$(curl -s -X PUT "$API_BASE_URL/profile" \
        -H "Content-Type: application/json" \
        -H "Authorization: Bearer $EMPLOYEE_TOKEN" \
        -d "$xss_data")

    # Verify it was sanitized or rejected
    response2=$(curl -s "$API_BASE_URL/profile" -H "Authorization: Bearer $EMPLOYEE_TOKEN")
    first_name=$(echo $response2 | jq -r '.data.firstName' 2>/dev/null)

    if [[ "$first_name" != *"<script>"* ]]; then
        print_success "XSS content sanitized"
    else
        print_fail "XSS content not sanitized" "Found script tag in response"
    fi

    # Test empty required fields
    print_info "Testing empty required fields..."
    response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST "$API_BASE_URL/auth/login" \
        -H "Content-Type: application/json" \
        -d '{"email":"","password":""}')
    http_code=$(echo "$response" | grep "HTTP_CODE" | cut -d':' -f2)

    if [ "$http_code" -eq 400 ]; then
        print_success "Empty fields validation working"
    else
        print_fail "Empty fields should be rejected" "Got status $http_code"
    fi

    # Test invalid email format
    print_info "Testing invalid email format..."
    response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST "$API_BASE_URL/auth/login" \
        -H "Content-Type: application/json" \
        -d '{"email":"notanemail","password":"test123"}')
    http_code=$(echo "$response" | grep "HTTP_CODE" | cut -d':' -f2)

    if [ "$http_code" -eq 400 ]; then
        print_success "Invalid email format rejected"
    else
        print_fail "Invalid email should be rejected" "Got status $http_code"
    fi

    # Test role-based access control
    print_info "Testing RBAC - employee accessing admin endpoint..."
    response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST "$API_BASE_URL/hr-documents/templates" \
        -H "Content-Type: application/json" \
        -H "Authorization: Bearer $EMPLOYEE_TOKEN" \
        -d '{"templateName":"Test","templateType":"joining_letter","templateContent":"Test content"}')
    http_code=$(echo "$response" | grep "HTTP_CODE" | cut -d':' -f2)

    if [ "$http_code" -eq 403 ]; then
        print_success "RBAC correctly prevents employee from admin endpoint"
    else
        print_fail "RBAC should prevent employee from admin endpoint" "Got status $http_code"
    fi
}

# Main execution
main() {
    echo "=========================================="
    echo "ESS Portal - Comprehensive Test Suite"
    echo "=========================================="
    echo "API Base URL: $API_BASE_URL"
    echo "Started at: $(date)"
    echo ""

    # Check dependencies
    if ! command -v jq &> /dev/null; then
        echo "❌ jq is not installed. Please install jq for JSON parsing."
        exit 1
    fi

    # Run all test suites
    test_health
    test_authentication

    if [ -z "$EMPLOYEE_TOKEN" ]; then
        echo ""
        echo "❌ Cannot continue without authentication"
        exit 1
    fi

    test_profile
    test_attendance
    test_leaves
    test_hr_documents
    test_reports
    test_security

    # Print summary
    echo ""
    echo "=================================================="
    echo -e "${COLOR_YELLOW}TEST SUMMARY${COLOR_NC}"
    echo "=================================================="
    echo "Total Tests: $TESTS_TOTAL"
    echo -e "${COLOR_GREEN}Passed: $TESTS_PASSED${COLOR_NC}"
    echo -e "${COLOR_RED}Failed: $TESTS_FAILED${COLOR_NC}"

    if [ $TESTS_FAILED -eq 0 ]; then
        echo -e "\n${COLOR_GREEN}✓ ALL TESTS PASSED!${COLOR_NC}"
        echo ""
        echo "Test Coverage:"
        echo "  ✓ Health check"
        echo "  ✓ Authentication & authorization"
        echo "  ✓ Profile management"
        echo "  ✓ Attendance tracking (check-in, history, stats)"
        echo "  ✓ Leave management (apply, approve, workflow)"
        echo "  ✓ HR documents (request, approve, PDF generation)"
        echo "  ✓ Reports (PDF export, Excel export)"
        echo "  ✓ Security (SQL injection, XSS, RBAC, validation)"
        echo ""
        echo "Tokens for manual testing:"
        echo "  Admin: ${ADMIN_TOKEN:0:30}..."
        echo "  Manager: ${MANAGER_TOKEN:0:30}..."
        echo "  Employee: ${EMPLOYEE_TOKEN:0:30}..."
    else
        echo -e "\n${COLOR_RED}✗ SOME TESTS FAILED${COLOR_NC}"
        echo "Pass rate: $(awk "BEGIN {printf \"%.1f\", ($TESTS_PASSED/$TESTS_TOTAL)*100}")%"
    fi

    echo ""
    echo "Completed at: $(date)"
    echo "=================================================="
    echo ""

    # Return exit code based on results
    [ $TESTS_FAILED -eq 0 ] && exit 0 || exit 1
}

# Run main function
main "$@"