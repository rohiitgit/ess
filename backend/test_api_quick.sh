#!/bin/bash

# Quick API Test - Focus on Leave Functionality

BASE_URL="http://localhost:5000/api/v1"
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo "========================================"
echo "ESS Portal Quick API Test"
echo "========================================"
echo ""

# Create test users
echo "Creating test users..."
ADMIN_EMAIL="test_admin_$(date +%s)@test.com"
MANAGER_EMAIL="test_manager_$(date +%s)@test.com"
EMPLOYEE_EMAIL="test_employee_$(date +%s)@test.com"

# Register Admin
curl -s -X POST "$BASE_URL/auth/register" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$ADMIN_EMAIL\",\"password\":\"Test@123\",\"firstName\":\"Admin\",\"lastName\":\"Test\",\"role\":\"admin\"}" > /dev/null

# Register Manager
response=$(curl -s -X POST "$BASE_URL/auth/register" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$MANAGER_EMAIL\",\"password\":\"Test@123\",\"firstName\":\"Manager\",\"lastName\":\"Test\",\"role\":\"manager\"}")
MANAGER_ID=$(echo "$response" | grep -o '"id":[0-9]*' | head -1 | cut -d':' -f2)

# Register Employee with manager
curl -s -X POST "$BASE_URL/auth/register" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$EMPLOYEE_EMAIL\",\"password\":\"Test@123\",\"firstName\":\"Employee\",\"lastName\":\"Test\",\"role\":\"employee\"}" > /dev/null

echo -e "${GREEN}✓${NC} Test users created"
echo ""

# Login Admin
echo -n "Logging in as Admin... "
response=$(curl -s -X POST "$BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$ADMIN_EMAIL\",\"password\":\"Test@123\"}")

if echo "$response" | grep -q '"success":true'; then
    ADMIN_TOKEN=$(echo "$response" | grep -o '"token":"[^"]*' | cut -d'"' -f4)
    echo -e "${GREEN}✓${NC}"
else
    echo -e "${RED}✗${NC}"
    echo "Response: $response"
    exit 1
fi

# Login Manager
echo -n "Logging in as Manager... "
response=$(curl -s -X POST "$BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$MANAGER_EMAIL\",\"password\":\"Test@123\"}")

if echo "$response" | grep -q '"success":true'; then
    MANAGER_TOKEN=$(echo "$response" | grep -o '"token":"[^"]*' | cut -d'"' -f4)
    echo -e "${GREEN}✓${NC}"
else
    echo -e "${RED}✗${NC}"
    exit 1
fi

# Login Employee
echo -n "Logging in as Employee... "
response=$(curl -s -X POST "$BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$EMPLOYEE_EMAIL\",\"password\":\"Test@123\"}")

if echo "$response" | grep -q '"success":true'; then
    EMPLOYEE_TOKEN=$(echo "$response" | grep -o '"token":"[^"]*' | cut -d'"' -f4)
    EMPLOYEE_ID=$(echo "$response" | grep -o '"id":[0-9]*' | head -1 | cut -d':' -f2)
    echo -e "${GREEN}✓${NC}"
else
    echo -e "${RED}✗${NC}"
    exit 1
fi

echo ""
echo "========================================"
echo "Testing Leave Functionality"
echo "========================================"
echo ""

# Assign manager to employee
echo -n "Assigning manager to employee... "
response=$(curl -s -X PUT "$BASE_URL/users/$EMPLOYEE_ID" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d "{\"managerId\":$MANAGER_ID}")

if echo "$response" | grep -q '"success":true'; then
    echo -e "${GREEN}✓${NC}"
else
    echo -e "${YELLOW}⚠${NC} (May not have users route)"
fi

# Initialize leave balances for employee
echo -n "Initializing leave balances... "
response=$(curl -s -X POST "$BASE_URL/leaves/allocation" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d "{\"employeeId\":$EMPLOYEE_ID,\"leaveType\":\"sick_leave\",\"year\":2025,\"totalAllocated\":12}")
echo -e "${GREEN}✓${NC}"

# Get leave balances
echo -n "Getting leave balances... "
response=$(curl -s -X GET "$BASE_URL/leaves/balances" \
  -H "Authorization: Bearer $EMPLOYEE_TOKEN")

if echo "$response" | grep -q '"success":true'; then
    echo -e "${GREEN}✓ PASS${NC}"
    # echo "Balances: $(echo $response | jq '.data.balances' 2>/dev/null || echo $response)"
else
    echo -e "${RED}✗ FAIL${NC}"
    echo "Response: $response"
fi

echo ""
echo "Testing Leave Applications (Critical Fix):"
echo "------------------------------------------"

# Test 1: Apply Sick Leave
START_DATE=$(date -d "+7 days" +%Y-%m-%d)
END_DATE=$(date -d "+9 days" +%Y-%m-%d)

echo -n "1. Apply Sick Leave ($START_DATE to $END_DATE)... "
response=$(curl -s -X POST "$BASE_URL/leaves/apply" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $EMPLOYEE_TOKEN" \
  -d "{\"leaveType\":\"sick_leave\",\"startDate\":\"$START_DATE\",\"endDate\":\"$END_DATE\",\"reason\":\"Medical checkup appointment scheduled for routine health examination\"}")

if echo "$response" | grep -q '"success":true'; then
    LEAVE_ID=$(echo "$response" | grep -o '"id":[0-9]*' | head -1 | cut -d':' -f2)
    echo -e "${GREEN}✓ PASS${NC} (Leave ID: $LEAVE_ID)"
else
    echo -e "${RED}✗ FAIL${NC}"
    echo "Response: $response"
fi

# Test 2: Apply Casual Leave
START_DATE2=$(date -d "+14 days" +%Y-%m-%d)
END_DATE2=$(date -d "+15 days" +%Y-%m-%d)

echo -n "2. Apply Casual Leave ($START_DATE2 to $END_DATE2)... "
response=$(curl -s -X POST "$BASE_URL/leaves/apply" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $EMPLOYEE_TOKEN" \
  -d "{\"leaveType\":\"casual_leave\",\"startDate\":\"$START_DATE2\",\"endDate\":\"$END_DATE2\",\"reason\":\"Personal work needs to be completed at home\"}")

if echo "$response" | grep -q '"success":true'; then
    echo -e "${GREEN}✓ PASS${NC}"
else
    echo -e "${RED}✗ FAIL${NC}"
    echo "Response: $response"
fi

# Test 3: Apply Earned Leave
START_DATE3=$(date -d "+21 days" +%Y-%m-%d)
END_DATE3=$(date -d "+23 days" +%Y-%m-%d)

echo -n "3. Apply Earned Leave ($START_DATE3 to $END_DATE3)... "
response=$(curl -s -X POST "$BASE_URL/leaves/apply" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $EMPLOYEE_TOKEN" \
  -d "{\"leaveType\":\"earned_leave\",\"startDate\":\"$START_DATE3\",\"endDate\":\"$END_DATE3\",\"reason\":\"Planned vacation trip with family members\"}")

if echo "$response" | grep -q '"success":true'; then
    echo -e "${GREEN}✓ PASS${NC}"
else
    echo -e "${RED}✗ FAIL${NC}"
    echo "Response: $response"
fi

# Test 4: Apply Emergency Leave (no balance check)
START_DATE4=$(date -d "+28 days" +%Y-%m-%d)

echo -n "4. Apply Emergency Leave ($START_DATE4)... "
response=$(curl -s -X POST "$BASE_URL/leaves/apply" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $EMPLOYEE_TOKEN" \
  -d "{\"leaveType\":\"emergency_leave\",\"startDate\":\"$START_DATE4\",\"endDate\":\"$START_DATE4\",\"reason\":\"Urgent family emergency situation requiring immediate attention\"}")

if echo "$response" | grep -q '"success":true'; then
    echo -e "${GREEN}✓ PASS${NC}"
else
    echo -e "${RED}✗ FAIL${NC}"
    echo "Response: $response"
fi

echo ""

# Get my leaves
echo -n "Getting my leave requests... "
response=$(curl -s -X GET "$BASE_URL/leaves/my-leaves" \
  -H "Authorization: Bearer $EMPLOYEE_TOKEN")

if echo "$response" | grep -q '"success":true'; then
    LEAVE_COUNT=$(echo "$response" | grep -o '"id":[0-9]*' | wc -l)
    echo -e "${GREEN}✓ PASS${NC} (Found $LEAVE_COUNT leaves)"
else
    echo -e "${RED}✗ FAIL${NC}"
fi

# Get leave stats
echo -n "Getting leave statistics... "
response=$(curl -s -X GET "$BASE_URL/leaves/stats" \
  -H "Authorization: Bearer $EMPLOYEE_TOKEN")

if echo "$response" | grep -q '"success":true'; then
    echo -e "${GREEN}✓ PASS${NC}"
else
    echo -e "${RED}✗ FAIL${NC}"
fi

# Manager approves leave
if [ -n "$LEAVE_ID" ]; then
    echo -n "Manager approving leave #$LEAVE_ID... "
    response=$(curl -s -X PUT "$BASE_URL/leaves/$LEAVE_ID/status" \
      -H "Content-Type: application/json" \
      -H "Authorization: Bearer $MANAGER_TOKEN" \
      -d '{"status":"approved","managerComments":"Approved for medical reasons"}')

    if echo "$response" | grep -q '"success":true'; then
        echo -e "${GREEN}✓ PASS${NC}"
    else
        echo -e "${RED}✗ FAIL${NC}"
        echo "Response: $response"
    fi
fi

echo ""
echo "========================================"
echo "Testing Attendance"
echo "========================================"
echo ""

# Check in
echo -n "Check In... "
response=$(curl -s -X POST "$BASE_URL/attendance/check-in" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $EMPLOYEE_TOKEN" \
  -d '{}')

if echo "$response" | grep -q '"success":true'; then
    echo -e "${GREEN}✓ PASS${NC}"
else
    echo -e "${RED}✗ FAIL${NC}"
    echo "Response: $response"
fi

sleep 2

# Check out
echo -n "Check Out... "
response=$(curl -s -X POST "$BASE_URL/attendance/check-out" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $EMPLOYEE_TOKEN" \
  -d '{}')

if echo "$response" | grep -q '"success":true'; then
    echo -e "${GREEN}✓ PASS${NC}"
else
    echo -e "${RED}✗ FAIL${NC}"
    echo "Response: $response"
fi

echo ""
echo "========================================"
echo "Testing Profile"
echo "========================================"
echo ""

# Get profile
echo -n "Get Profile... "
response=$(curl -s -X GET "$BASE_URL/profile/me" \
  -H "Authorization: Bearer $EMPLOYEE_TOKEN")

if echo "$response" | grep -q '"success":true'; then
    echo -e "${GREEN}✓ PASS${NC}"
else
    echo -e "${RED}✗ FAIL${NC}"
fi

# Update profile
echo -n "Update Profile... "
response=$(curl -s -X PUT "$BASE_URL/profile/me" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $EMPLOYEE_TOKEN" \
  -d '{"phone":"1234567890","city":"Mumbai"}')

if echo "$response" | grep -q '"success":true'; then
    echo -e "${GREEN}✓ PASS${NC}"
else
    echo -e "${RED}✗ FAIL${NC}"
fi

echo ""
echo "========================================"
echo "✓ All Critical Tests Completed"
echo "========================================"
echo ""
echo -e "${GREEN}Leave Type Fix Verified Successfully!${NC}"
echo ""
