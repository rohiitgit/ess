#!/bin/bash

# ESS Portal API Route Testing Script
# Tests all endpoints to verify functionality after leave type fix

BASE_URL="http://localhost:5000/api/v1"
TEST_RESULTS_FILE="test_results.json"
FAILED_TESTS=0
PASSED_TESTS=0

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo "=================================="
echo "ESS Portal API Testing Suite"
echo "=================================="
echo ""

# Function to test endpoint
test_endpoint() {
    local method=$1
    local endpoint=$2
    local description=$3
    local data=$4
    local token=$5
    local expected_status=$6

    echo -n "Testing: $description ... "

    if [ -n "$token" ]; then
        if [ -n "$data" ]; then
            response=$(curl -s -w "\n%{http_code}" -X $method "$BASE_URL$endpoint" \
                -H "Content-Type: application/json" \
                -H "Authorization: Bearer $token" \
                -d "$data")
        else
            response=$(curl -s -w "\n%{http_code}" -X $method "$BASE_URL$endpoint" \
                -H "Authorization: Bearer $token")
        fi
    else
        if [ -n "$data" ]; then
            response=$(curl -s -w "\n%{http_code}" -X $method "$BASE_URL$endpoint" \
                -H "Content-Type: application/json" \
                -d "$data")
        else
            response=$(curl -s -w "\n%{http_code}" -X $method "$BASE_URL$endpoint")
        fi
    fi

    http_code=$(echo "$response" | tail -n 1)
    body=$(echo "$response" | sed '$d')

    if [ "$http_code" = "$expected_status" ]; then
        echo -e "${GREEN}✓ PASS${NC} (HTTP $http_code)"
        ((PASSED_TESTS++))
        return 0
    else
        echo -e "${RED}✗ FAIL${NC} (Expected $expected_status, got $http_code)"
        echo "  Response: $body" | head -c 200
        echo ""
        ((FAILED_TESTS++))
        return 1
    fi
}

# Global variables for tokens
ADMIN_TOKEN=""
MANAGER_TOKEN=""
EMPLOYEE_TOKEN=""
TEST_EMPLOYEE_ID=""
TEST_LEAVE_ID=""

echo "======================================"
echo "1. HEALTH & SYSTEM CHECKS"
echo "======================================"
test_endpoint "GET" "/health" "Health Check" "" "" "200"
echo ""

echo "======================================"
echo "2. AUTHENTICATION TESTS"
echo "======================================"

# Test signup with new user
RANDOM_EMAIL="test_$(date +%s)@test.com"
test_endpoint "POST" "/auth/signup" "Signup - New Employee" \
    "{\"email\":\"$RANDOM_EMAIL\",\"password\":\"Test@123\",\"firstName\":\"Test\",\"lastName\":\"Employee\",\"department\":\"IT\",\"designation\":\"Developer\"}" \
    "" "201"

# Test login with admin
echo -n "Testing: Login - Admin ... "
response=$(curl -s -X POST "$BASE_URL/auth/login" \
    -H "Content-Type: application/json" \
    -d '{"email":"admin@essportal.com","password":"admin123"}')

if echo "$response" | grep -q '"success":true'; then
    ADMIN_TOKEN=$(echo "$response" | grep -o '"token":"[^"]*' | cut -d'"' -f4)
    echo -e "${GREEN}✓ PASS${NC}"
    ((PASSED_TESTS++))
else
    echo -e "${RED}✗ FAIL${NC}"
    echo "  Response: $response"
    ((FAILED_TESTS++))
fi

# Test login with manager
echo -n "Testing: Login - Manager ... "
response=$(curl -s -X POST "$BASE_URL/auth/login" \
    -H "Content-Type: application/json" \
    -d '{"email":"manager@essportal.com","password":"admin123"}')

if echo "$response" | grep -q '"success":true'; then
    MANAGER_TOKEN=$(echo "$response" | grep -o '"token":"[^"]*' | cut -d'"' -f4)
    echo -e "${GREEN}✓ PASS${NC}"
    ((PASSED_TESTS++))
else
    echo -e "${RED}✗ FAIL${NC}"
    ((FAILED_TESTS++))
fi

# Test login with employee
echo -n "Testing: Login - Employee ... "
response=$(curl -s -X POST "$BASE_URL/auth/login" \
    -H "Content-Type: application/json" \
    -d '{"email":"employee@essportal.com","password":"admin123"}')

if echo "$response" | grep -q '"success":true'; then
    EMPLOYEE_TOKEN=$(echo "$response" | grep -o '"token":"[^"]*' | cut -d'"' -f4)
    TEST_EMPLOYEE_ID=$(echo "$response" | grep -o '"id":[0-9]*' | head -1 | cut -d':' -f2)
    echo -e "${GREEN}✓ PASS${NC}"
    ((PASSED_TESTS++))
else
    echo -e "${RED}✗ FAIL${NC}"
    ((FAILED_TESTS++))
fi

# Test invalid login
test_endpoint "POST" "/auth/login" "Login - Invalid Credentials" \
    '{"email":"wrong@test.com","password":"wrong"}' "" "401"

echo ""

echo "======================================"
echo "3. PROFILE TESTS"
echo "======================================"
test_endpoint "GET" "/profile/me" "Get My Profile" "" "$EMPLOYEE_TOKEN" "200"
test_endpoint "PUT" "/profile/me" "Update Profile" \
    '{"firstName":"Updated","lastName":"Name","department":"Engineering"}' "$EMPLOYEE_TOKEN" "200"
test_endpoint "GET" "/profile/me" "Get Profile After Update" "" "$EMPLOYEE_TOKEN" "200"
echo ""

echo "======================================"
echo "4. LEAVE BALANCE TESTS"
echo "======================================"
test_endpoint "GET" "/leaves/balances" "Get Leave Balances" "" "$EMPLOYEE_TOKEN" "200"
echo ""

echo "======================================"
echo "5. LEAVE APPLICATION TESTS (CRITICAL)"
echo "======================================"

# Calculate dates for leave application
START_DATE=$(date -d "+7 days" +%Y-%m-%d)
END_DATE=$(date -d "+9 days" +%Y-%m-%d)

# Test sick leave application
echo -n "Testing: Apply Sick Leave ... "
response=$(curl -s -X POST "$BASE_URL/leaves/apply" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $EMPLOYEE_TOKEN" \
    -d "{\"leaveType\":\"sick_leave\",\"startDate\":\"$START_DATE\",\"endDate\":\"$END_DATE\",\"reason\":\"Medical checkup appointment scheduled\"}")

if echo "$response" | grep -q '"success":true'; then
    TEST_LEAVE_ID=$(echo "$response" | grep -o '"id":[0-9]*' | head -1 | cut -d':' -f2)
    echo -e "${GREEN}✓ PASS${NC} (Leave ID: $TEST_LEAVE_ID)"
    ((PASSED_TESTS++))
else
    echo -e "${RED}✗ FAIL${NC}"
    echo "  Response: $response"
    ((FAILED_TESTS++))
fi

# Test casual leave application
START_DATE2=$(date -d "+14 days" +%Y-%m-%d)
END_DATE2=$(date -d "+15 days" +%Y-%m-%d)
echo -n "Testing: Apply Casual Leave ... "
response=$(curl -s -X POST "$BASE_URL/leaves/apply" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $EMPLOYEE_TOKEN" \
    -d "{\"leaveType\":\"casual_leave\",\"startDate\":\"$START_DATE2\",\"endDate\":\"$END_DATE2\",\"reason\":\"Personal work to be completed\"}")

if echo "$response" | grep -q '"success":true'; then
    echo -e "${GREEN}✓ PASS${NC}"
    ((PASSED_TESTS++))
else
    echo -e "${RED}✗ FAIL${NC}"
    echo "  Response: $response"
    ((FAILED_TESTS++))
fi

# Test emergency leave (no balance check)
START_DATE3=$(date -d "+21 days" +%Y-%m-%d)
END_DATE3=$(date -d "+21 days" +%Y-%m-%d)
echo -n "Testing: Apply Emergency Leave ... "
response=$(curl -s -X POST "$BASE_URL/leaves/apply" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $EMPLOYEE_TOKEN" \
    -d "{\"leaveType\":\"emergency_leave\",\"startDate\":\"$START_DATE3\",\"endDate\":\"$END_DATE3\",\"reason\":\"Family emergency situation\"}")

if echo "$response" | grep -q '"success":true'; then
    echo -e "${GREEN}✓ PASS${NC}"
    ((PASSED_TESTS++))
else
    echo -e "${RED}✗ FAIL${NC}"
    echo "  Response: $response"
    ((FAILED_TESTS++))
fi

# Test earned leave
START_DATE4=$(date -d "+28 days" +%Y-%m-%d)
END_DATE4=$(date -d "+30 days" +%Y-%m-%d)
echo -n "Testing: Apply Earned Leave ... "
response=$(curl -s -X POST "$BASE_URL/leaves/apply" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $EMPLOYEE_TOKEN" \
    -d "{\"leaveType\":\"earned_leave\",\"startDate\":\"$START_DATE4\",\"endDate\":\"$END_DATE4\",\"reason\":\"Planned vacation with family\"}")

if echo "$response" | grep -q '"success":true'; then
    echo -e "${GREEN}✓ PASS${NC}"
    ((PASSED_TESTS++))
else
    echo -e "${RED}✗ FAIL${NC}"
    echo "  Response: $response"
    ((FAILED_TESTS++))
fi

test_endpoint "GET" "/leaves/my-leaves" "Get My Leave Requests" "" "$EMPLOYEE_TOKEN" "200"
test_endpoint "GET" "/leaves/stats" "Get Leave Statistics" "" "$EMPLOYEE_TOKEN" "200"

# Test manager can see team leaves
test_endpoint "GET" "/leaves/team" "Manager - Get Team Leaves" "" "$MANAGER_TOKEN" "200"

# Test manager approve leave
if [ -n "$TEST_LEAVE_ID" ]; then
    test_endpoint "PUT" "/leaves/$TEST_LEAVE_ID/status" "Manager - Approve Leave" \
        '{"status":"approved","managerComments":"Approved for medical purposes"}' "$MANAGER_TOKEN" "200"
fi

echo ""

echo "======================================"
echo "6. ATTENDANCE TESTS"
echo "======================================"
test_endpoint "POST" "/attendance/check-in" "Check In" '{}' "$EMPLOYEE_TOKEN" "200"
sleep 2
test_endpoint "POST" "/attendance/check-out" "Check Out" '{}' "$EMPLOYEE_TOKEN" "200"
test_endpoint "GET" "/attendance/my-records" "Get My Attendance Records" "" "$EMPLOYEE_TOKEN" "200"
test_endpoint "GET" "/attendance/summary" "Get Attendance Summary" "" "$EMPLOYEE_TOKEN" "200"
echo ""

echo "======================================"
echo "7. REPORTS TESTS"
echo "======================================"
START_REPORT=$(date -d "-30 days" +%Y-%m-%d)
END_REPORT=$(date +%Y-%m-%d)
test_endpoint "GET" "/reports/attendance?startDate=$START_REPORT&endDate=$END_REPORT" \
    "Attendance Report" "" "$EMPLOYEE_TOKEN" "200"
test_endpoint "GET" "/reports/leave?startDate=$START_REPORT&endDate=$END_REPORT" \
    "Leave Report" "" "$EMPLOYEE_TOKEN" "200"
echo ""

echo "======================================"
echo "8. ADMIN TESTS"
echo "======================================"
test_endpoint "GET" "/reports/admin/attendance?startDate=$START_REPORT&endDate=$END_REPORT" \
    "Admin - Attendance Report" "" "$ADMIN_TOKEN" "200"
test_endpoint "GET" "/reports/admin/leave?startDate=$START_REPORT&endDate=$END_REPORT" \
    "Admin - Leave Report" "" "$ADMIN_TOKEN" "200"
echo ""

echo "======================================"
echo "9. AUTHORIZATION TESTS"
echo "======================================"
test_endpoint "GET" "/leaves/team" "Employee Access Team Leaves (Should Fail)" "" "$EMPLOYEE_TOKEN" "403"
test_endpoint "GET" "/reports/admin/attendance?startDate=$START_REPORT&endDate=$END_REPORT" \
    "Employee Access Admin Report (Should Fail)" "" "$EMPLOYEE_TOKEN" "403"
echo ""

echo "======================================"
echo "10. ERROR HANDLING TESTS"
echo "======================================"
test_endpoint "POST" "/leaves/apply" "Apply Leave - Invalid Date" \
    '{"leaveType":"sick_leave","startDate":"invalid","endDate":"invalid","reason":"test"}' \
    "$EMPLOYEE_TOKEN" "400"
test_endpoint "POST" "/leaves/apply" "Apply Leave - Missing Fields" \
    '{"leaveType":"sick_leave"}' "$EMPLOYEE_TOKEN" "400"
test_endpoint "GET" "/leaves/99999" "Get Non-existent Leave" "" "$EMPLOYEE_TOKEN" "404"
echo ""

echo "======================================"
echo "TEST SUMMARY"
echo "======================================"
TOTAL_TESTS=$((PASSED_TESTS + FAILED_TESTS))
echo -e "${GREEN}Passed: $PASSED_TESTS${NC}"
echo -e "${RED}Failed: $FAILED_TESTS${NC}"
echo "Total:  $TOTAL_TESTS"
echo ""

if [ $FAILED_TESTS -eq 0 ]; then
    echo -e "${GREEN}✓ ALL TESTS PASSED!${NC}"
    exit 0
else
    echo -e "${YELLOW}⚠ Some tests failed. Please review.${NC}"
    exit 1
fi
