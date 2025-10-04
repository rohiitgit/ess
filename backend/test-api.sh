#!/bin/bash

# ESS Portal API Test Script
# This script tests all major API endpoints to ensure they're working correctly

set -e

# Configuration
API_BASE_URL="${API_BASE_URL:-http://localhost:5000/api/v1}"
COLOR_GREEN='\033[0;32m'
COLOR_RED='\033[0;31m'
COLOR_YELLOW='\033[1;33m'
COLOR_NC='\033[0m' # No Color

# Test credentials
ADMIN_EMAIL="admin@essportal.com"
MANAGER_EMAIL="manager@essportal.com"
EMPLOYEE_EMAIL="employee@essportal.com"
TEST_PASSWORD="admin123"

# Global variables
ADMIN_TOKEN=""
MANAGER_TOKEN=""
EMPLOYEE_TOKEN=""

# Function to print colored output
print_success() {
    echo -e "${COLOR_GREEN}✓ $1${COLOR_NC}"
}

print_error() {
    echo -e "${COLOR_RED}✗ $1${COLOR_NC}"
}

print_info() {
    echo -e "${COLOR_YELLOW}ℹ $1${COLOR_NC}"
}

# Function to test API endpoint
test_endpoint() {
    local method=$1
    local endpoint=$2
    local token=$3
    local data=$4
    local description=$5

    echo ""
    print_info "Testing: $description"
    echo "  Method: $method"
    echo "  Endpoint: $endpoint"

    local auth_header=""
    if [ -n "$token" ]; then
        auth_header="-H 'Authorization: Bearer $token'"
    fi

    local response
    if [ "$method" = "GET" ]; then
        response=$(eval curl -s -w "\nHTTP_CODE:%{http_code}" "$API_BASE_URL$endpoint" $auth_header)
    elif [ "$method" = "POST" ]; then
        response=$(eval curl -s -w "\nHTTP_CODE:%{http_code}" -X POST "$API_BASE_URL$endpoint" \
            -H "'Content-Type: application/json'" \
            $auth_header \
            -d "'$data'")
    elif [ "$method" = "PUT" ]; then
        response=$(eval curl -s -w "\nHTTP_CODE:%{http_code}" -X PUT "$API_BASE_URL$endpoint" \
            -H "'Content-Type: application/json'" \
            $auth_header \
            -d "'$data'")
    fi

    local http_code=$(echo "$response" | grep "HTTP_CODE" | cut -d':' -f2)
    local body=$(echo "$response" | sed '/HTTP_CODE/d')

    if [ "$http_code" -ge 200 ] && [ "$http_code" -lt 300 ]; then
        print_success "Status: $http_code"
        echo "  Response: $(echo $body | jq -r '.message' 2>/dev/null || echo $body | head -c 100)"
        return 0
    else
        print_error "Status: $http_code"
        echo "  Response: $body"
        return 1
    fi
}

# Test health check
test_health() {
    echo ""
    echo "========================================="
    echo "Testing Health Check"
    echo "========================================="
    test_endpoint "GET" "/health" "" "" "Health check endpoint"
}

# Test authentication
test_auth() {
    echo ""
    echo "========================================="
    echo "Testing Authentication"
    echo "========================================="

    # Login as admin
    print_info "Logging in as Admin..."
    local response=$(curl -s -X POST "$API_BASE_URL/auth/login" \
        -H "Content-Type: application/json" \
        -d "{\"email\": \"$ADMIN_EMAIL\", \"password\": \"$TEST_PASSWORD\"}")

    ADMIN_TOKEN=$(echo $response | jq -r '.data.token' 2>/dev/null)
    if [ -n "$ADMIN_TOKEN" ] && [ "$ADMIN_TOKEN" != "null" ]; then
        print_success "Admin login successful"
    else
        print_error "Admin login failed"
        echo "Response: $response"
        return 1
    fi

    # Login as manager
    print_info "Logging in as Manager..."
    response=$(curl -s -X POST "$API_BASE_URL/auth/login" \
        -H "Content-Type: application/json" \
        -d "{\"email\": \"$MANAGER_EMAIL\", \"password\": \"$TEST_PASSWORD\"}")

    MANAGER_TOKEN=$(echo $response | jq -r '.data.token' 2>/dev/null)
    if [ -n "$MANAGER_TOKEN" ] && [ "$MANAGER_TOKEN" != "null" ]; then
        print_success "Manager login successful"
    else
        print_error "Manager login failed"
    fi

    # Login as employee
    print_info "Logging in as Employee..."
    response=$(curl -s -X POST "$API_BASE_URL/auth/login" \
        -H "Content-Type: application/json" \
        -d "{\"email\": \"$EMPLOYEE_EMAIL\", \"password\": \"$TEST_PASSWORD\"}")

    EMPLOYEE_TOKEN=$(echo $response | jq -r '.data.token' 2>/dev/null)
    if [ -n "$EMPLOYEE_TOKEN" ] && [ "$EMPLOYEE_TOKEN" != "null" ]; then
        print_success "Employee login successful"
    else
        print_error "Employee login failed"
    fi

    # Get profile
    test_endpoint "GET" "/auth/profile" "$EMPLOYEE_TOKEN" "" "Get user profile"
}

# Test attendance
test_attendance() {
    echo ""
    echo "========================================="
    echo "Testing Attendance Management"
    echo "========================================="

    test_endpoint "GET" "/attendance/today" "$EMPLOYEE_TOKEN" "" "Get today's attendance"
    test_endpoint "POST" "/attendance/check-in" "$EMPLOYEE_TOKEN" "" "Check in"
    test_endpoint "GET" "/attendance/my-attendance?page=1&limit=10" "$EMPLOYEE_TOKEN" "" "Get attendance history"
    test_endpoint "GET" "/attendance/my-stats" "$EMPLOYEE_TOKEN" "" "Get attendance stats"

    if [ -n "$MANAGER_TOKEN" ]; then
        test_endpoint "GET" "/attendance/team" "$MANAGER_TOKEN" "" "Get team attendance (Manager)"
    fi
}

# Test leave management
test_leaves() {
    echo ""
    echo "========================================="
    echo "Testing Leave Management"
    echo "========================================="

    test_endpoint "GET" "/leaves/my-leaves" "$EMPLOYEE_TOKEN" "" "Get my leaves"
    test_endpoint "GET" "/leaves/stats" "$EMPLOYEE_TOKEN" "" "Get leave statistics"

    if [ -n "$MANAGER_TOKEN" ]; then
        test_endpoint "GET" "/leaves/team?status=all" "$MANAGER_TOKEN" "" "Get team leaves (Manager)"
    fi
}

# Test HR documents
test_hr_documents() {
    echo ""
    echo "========================================="
    echo "Testing HR Document Management"
    echo "========================================="

    test_endpoint "GET" "/hr-documents/templates" "$EMPLOYEE_TOKEN" "" "Get HR templates"
    test_endpoint "GET" "/hr-documents/requests/my-requests" "$EMPLOYEE_TOKEN" "" "Get my HR requests"

    if [ -n "$MANAGER_TOKEN" ]; then
        test_endpoint "GET" "/hr-documents/requests/team" "$MANAGER_TOKEN" "" "Get team HR requests (Manager)"
    fi

    if [ -n "$ADMIN_TOKEN" ]; then
        test_endpoint "GET" "/hr-documents/requests/stats" "$ADMIN_TOKEN" "" "Get HR request stats (Admin)"
    fi
}

# Test reports
test_reports() {
    echo ""
    echo "========================================="
    echo "Testing Reports"
    echo "========================================="

    local today=$(date +%Y-%m-%d)
    local last_month=$(date -d "30 days ago" +%Y-%m-%d)

    test_endpoint "GET" "/reports/my-attendance?startDate=$last_month&endDate=$today" "$EMPLOYEE_TOKEN" "" "Get my attendance report"

    if [ -n "$MANAGER_TOKEN" ]; then
        test_endpoint "GET" "/reports/team-attendance?startDate=$last_month&endDate=$today" "$MANAGER_TOKEN" "" "Get team attendance report (Manager)"
        test_endpoint "GET" "/reports/departments" "$MANAGER_TOKEN" "" "Get departments"
        test_endpoint "GET" "/reports/team-members" "$MANAGER_TOKEN" "" "Get team members"
    fi
}

# Main execution
main() {
    echo "========================================="
    echo "ESS Portal API Testing Script"
    echo "========================================="
    echo "API Base URL: $API_BASE_URL"
    echo ""

    # Check if jq is installed
    if ! command -v jq &> /dev/null; then
        print_error "jq is not installed. Please install jq for JSON parsing."
        echo "  Ubuntu/Debian: sudo apt-get install jq"
        echo "  macOS: brew install jq"
        exit 1
    fi

    # Run tests
    test_health
    test_auth

    if [ -n "$EMPLOYEE_TOKEN" ]; then
        test_attendance
        test_leaves
        test_hr_documents
        test_reports
    else
        print_error "Cannot run tests without authentication"
        exit 1
    fi

    echo ""
    echo "========================================="
    echo "Test Summary"
    echo "========================================="
    print_success "API testing completed!"
    echo ""
    echo "Tokens obtained:"
    echo "  Admin: ${ADMIN_TOKEN:0:20}..."
    echo "  Manager: ${MANAGER_TOKEN:0:20}..."
    echo "  Employee: ${EMPLOYEE_TOKEN:0:20}..."
    echo ""
}

# Run main function
main "$@"