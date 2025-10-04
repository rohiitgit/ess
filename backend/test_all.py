#!/usr/bin/env python3
"""
ESS Portal Comprehensive Test Suite
Tests all API endpoints with detailed validation
"""

import requests
import json
import sys
from datetime import datetime, timedelta

API_URL = "http://localhost:5000/api/v1"
TEST_PASSWORD = "admin123"

# Colors for output
GREEN = '\033[92m'
RED = '\033[91m'
YELLOW = '\033[93m'
BLUE = '\033[94m'
RESET = '\033[0m'

passed = 0
failed = 0

def pass_test(name):
    global passed
    passed += 1
    print(f"{GREEN}✓ PASS{RESET}: {name}")

def fail_test(name, reason):
    global failed
    failed += 1
    print(f"{RED}✗ FAIL{RESET}: {name}")
    print(f"  {RED}{reason}{RESET}")

def section(name):
    print(f"\n{'='*50}")
    print(f"{YELLOW}{name}{RESET}")
    print('='*50)

# Test Health Check
section("1. HEALTH CHECK")
try:
    r = requests.get(f"{API_URL}/health", timeout=5)
    if r.status_code == 200 and r.json().get('success'):
        pass_test("Health endpoint")
    else:
        fail_test("Health endpoint", f"Status: {r.status_code}")
except Exception as e:
    fail_test("Health endpoint", str(e))

# Test Authentication
section("2. AUTHENTICATION")

# Login as admin
try:
    r = requests.post(f"{API_URL}/auth/login", json={
        "email": "admin@essportal.com",
        "password": TEST_PASSWORD
    }, timeout=5)
    if r.status_code == 200:
        admin_token = r.json()['data']['token']
        pass_test("Admin login")
    else:
        fail_test("Admin login", f"Status: {r.status_code}")
        admin_token = None
except Exception as e:
    fail_test("Admin login", str(e))
    admin_token = None

# Login as manager
try:
    r = requests.post(f"{API_URL}/auth/login", json={
        "email": "manager@essportal.com",
        "password": TEST_PASSWORD
    }, timeout=5)
    if r.status_code == 200:
        manager_token = r.json()['data']['token']
        pass_test("Manager login")
    else:
        fail_test("Manager login", f"Status: {r.status_code}")
        manager_token = None
except Exception as e:
    fail_test("Manager login", str(e))
    manager_token = None

# Login as employee
try:
    r = requests.post(f"{API_URL}/auth/login", json={
        "email": "employee@essportal.com",
        "password": TEST_PASSWORD
    }, timeout=5)
    if r.status_code == 200:
        employee_token = r.json()['data']['token']
        pass_test("Employee login")
    else:
        fail_test("Employee login", f"Status: {r.status_code}")
        employee_token = None
except Exception as e:
    fail_test("Employee login", str(e))
    employee_token = None
    sys.exit(1)

# Test invalid login
try:
    r = requests.post(f"{API_URL}/auth/login", json={
        "email": "invalid@test.com",
        "password": "wrong"
    }, timeout=5)
    if r.status_code in [400, 401]:
        pass_test("Invalid login rejected")
    else:
        fail_test("Invalid login", f"Expected 400/401, got {r.status_code}")
except Exception as e:
    fail_test("Invalid login", str(e))

# Test protected route without token
try:
    r = requests.get(f"{API_URL}/auth/profile", timeout=5)
    if r.status_code == 401:
        pass_test("Protected route requires auth")
    else:
        fail_test("Protected route", f"Expected 401, got {r.status_code}")
except Exception as e:
    fail_test("Protected route", str(e))

# Test Profile Management
section("3. PROFILE MANAGEMENT")

try:
    r = requests.get(f"{API_URL}/profile",
                    headers={"Authorization": f"Bearer {employee_token}"}, timeout=5)
    if r.status_code == 200:
        pass_test("Get profile")
    else:
        fail_test("Get profile", f"Status: {r.status_code}")
except Exception as e:
    fail_test("Get profile", str(e))

try:
    r = requests.put(f"{API_URL}/profile",
                    headers={"Authorization": f"Bearer {employee_token}"},
                    json={"firstName": "TestUser", "lastName": "Updated"}, timeout=5)
    if r.status_code == 200:
        pass_test("Update profile")
    else:
        fail_test("Update profile", f"Status: {r.status_code}")
except Exception as e:
    fail_test("Update profile", str(e))

# Test Attendance Management
section("4. ATTENDANCE MANAGEMENT")

try:
    r = requests.get(f"{API_URL}/attendance/today",
                    headers={"Authorization": f"Bearer {employee_token}"}, timeout=5)
    if r.status_code == 200:
        pass_test("Get today's attendance")
    else:
        fail_test("Get today's attendance", f"Status: {r.status_code}")
except Exception as e:
    fail_test("Get today's attendance", str(e))

try:
    r = requests.post(f"{API_URL}/attendance/check-in",
                     headers={"Authorization": f"Bearer {employee_token}"}, timeout=5)
    if r.status_code == 200:
        pass_test("Check-in")

        # Test duplicate check-in
        r2 = requests.post(f"{API_URL}/attendance/check-in",
                          headers={"Authorization": f"Bearer {employee_token}"}, timeout=5)
        if r2.status_code == 400:
            pass_test("Duplicate check-in prevented")
        else:
            fail_test("Duplicate check-in", f"Expected 400, got {r2.status_code}")
    else:
        fail_test("Check-in", f"Status: {r.status_code}")
except Exception as e:
    fail_test("Check-in", str(e))

try:
    r = requests.get(f"{API_URL}/attendance/my-attendance",
                    headers={"Authorization": f"Bearer {employee_token}"}, timeout=5)
    if r.status_code == 200:
        pass_test("Get attendance history")
    else:
        fail_test("Get attendance history", f"Status: {r.status_code}")
except Exception as e:
    fail_test("Get attendance history", str(e))

try:
    r = requests.get(f"{API_URL}/attendance/my-stats",
                    headers={"Authorization": f"Bearer {employee_token}"}, timeout=5)
    if r.status_code == 200:
        pass_test("Get attendance stats")
    else:
        fail_test("Get attendance stats", f"Status: {r.status_code}")
except Exception as e:
    fail_test("Get attendance stats", str(e))

if manager_token:
    try:
        r = requests.get(f"{API_URL}/attendance/team",
                        headers={"Authorization": f"Bearer {manager_token}"}, timeout=5)
        if r.status_code == 200:
            pass_test("Manager get team attendance")
        else:
            fail_test("Manager team attendance", f"Status: {r.status_code}")
    except Exception as e:
        fail_test("Manager team attendance", str(e))

# Employee should not access team attendance
try:
    r = requests.get(f"{API_URL}/attendance/team",
                    headers={"Authorization": f"Bearer {employee_token}"}, timeout=5)
    if r.status_code == 403:
        pass_test("Employee blocked from team attendance (RBAC)")
    else:
        fail_test("RBAC team attendance", f"Expected 403, got {r.status_code}")
except Exception as e:
    fail_test("RBAC team attendance", str(e))

# Test Leave Management
section("5. LEAVE MANAGEMENT")

try:
    r = requests.get(f"{API_URL}/leaves/my-leaves",
                    headers={"Authorization": f"Bearer {employee_token}"}, timeout=5)
    if r.status_code == 200:
        pass_test("Get my leaves")
    else:
        fail_test("Get my leaves", f"Status: {r.status_code}")
except Exception as e:
    fail_test("Get my leaves", str(e))

try:
    r = requests.get(f"{API_URL}/leaves/stats",
                    headers={"Authorization": f"Bearer {employee_token}"}, timeout=5)
    if r.status_code == 200:
        pass_test("Get leave stats")
    else:
        fail_test("Get leave stats", f"Status: {r.status_code}")
except Exception as e:
    fail_test("Get leave stats", str(e))

# Apply for leave
start_date = (datetime.now() + timedelta(days=7)).strftime('%Y-%m-%d')
end_date = (datetime.now() + timedelta(days=9)).strftime('%Y-%m-%d')

try:
    r = requests.post(f"{API_URL}/leaves/apply",
                     headers={"Authorization": f"Bearer {employee_token}"},
                     json={
                         "leaveType": "sick_leave",
                         "startDate": start_date,
                         "endDate": end_date,
                         "reason": "Medical appointment and recovery period"
                     }, timeout=5)
    if r.status_code in [200, 201]:
        leave_id = r.json()['data']['id']
        pass_test(f"Apply for leave (ID: {leave_id})")

        # Manager approves leave
        if manager_token:
            try:
                r2 = requests.put(f"{API_URL}/leaves/{leave_id}/status",
                                 headers={"Authorization": f"Bearer {manager_token}"},
                                 json={"status": "approved", "managerComments": "Approved"}, timeout=5)
                if r2.status_code == 200:
                    pass_test("Manager approve leave")
                else:
                    fail_test("Manager approve leave", f"Status: {r2.status_code}")
            except Exception as e:
                fail_test("Manager approve leave", str(e))
    else:
        fail_test("Apply for leave", f"Status: {r.status_code}")
except Exception as e:
    fail_test("Apply for leave", str(e))

# Test invalid date range
try:
    r = requests.post(f"{API_URL}/leaves/apply",
                     headers={"Authorization": f"Bearer {employee_token}"},
                     json={
                         "leaveType": "sick_leave",
                         "startDate": "2025-12-31",
                         "endDate": "2025-12-01",
                         "reason": "Should fail"
                     }, timeout=5)
    if r.status_code == 400:
        pass_test("Invalid date range rejected")
    else:
        fail_test("Invalid date range", f"Expected 400, got {r.status_code}")
except Exception as e:
    fail_test("Invalid date range", str(e))

if manager_token:
    try:
        r = requests.get(f"{API_URL}/leaves/team",
                        headers={"Authorization": f"Bearer {manager_token}"}, timeout=5)
        if r.status_code == 200:
            pass_test("Manager get team leaves")
        else:
            fail_test("Manager team leaves", f"Status: {r.status_code}")
    except Exception as e:
        fail_test("Manager team leaves", str(e))

# Test HR Documents
section("6. HR DOCUMENT MANAGEMENT")

try:
    r = requests.get(f"{API_URL}/hr-documents/templates",
                    headers={"Authorization": f"Bearer {employee_token}"}, timeout=5)
    if r.status_code == 200:
        pass_test("Get HR templates")
    else:
        fail_test("Get HR templates", f"Status: {r.status_code}")
except Exception as e:
    fail_test("Get HR templates", str(e))

try:
    r = requests.get(f"{API_URL}/hr-documents/requests/my-requests",
                    headers={"Authorization": f"Bearer {employee_token}"}, timeout=5)
    if r.status_code == 200:
        pass_test("Get my HR requests")
    else:
        fail_test("Get my HR requests", f"Status: {r.status_code}")
except Exception as e:
    fail_test("Get my HR requests", str(e))

# Request document
try:
    r = requests.post(f"{API_URL}/hr-documents/requests",
                     headers={"Authorization": f"Bearer {employee_token}"},
                     json={"templateId": 1, "requestReason": "Required for visa application"}, timeout=5)
    if r.status_code in [200, 201]:
        request_id = r.json()['data']['id']
        pass_test(f"Request HR document (ID: {request_id})")

        # Admin approves and generates
        if admin_token:
            try:
                r2 = requests.put(f"{API_URL}/hr-documents/requests/{request_id}/status",
                                 headers={"Authorization": f"Bearer {admin_token}"},
                                 json={"status": "approved", "managerComments": "Approved"}, timeout=5)
                if r2.status_code == 200:
                    pass_test("Admin approve document request & PDF generation")

                    # Test download
                    import time
                    time.sleep(1)  # Wait for generation
                    r3 = requests.get(f"{API_URL}/hr-documents/requests/{request_id}/download",
                                     headers={"Authorization": f"Bearer {employee_token}"}, timeout=5)
                    if r3.status_code == 200 and len(r3.content) > 100:
                        pass_test(f"Download generated document ({len(r3.content)} bytes)")
                    else:
                        fail_test("Download document", f"Status: {r3.status_code}, Size: {len(r3.content)}")
                else:
                    fail_test("Approve document", f"Status: {r2.status_code}")
            except Exception as e:
                fail_test("Approve document", str(e))
    else:
        fail_test("Request document", f"Status: {r.status_code}")
except Exception as e:
    fail_test("Request document", str(e))

if admin_token:
    try:
        r = requests.get(f"{API_URL}/hr-documents/requests/stats",
                        headers={"Authorization": f"Bearer {admin_token}"}, timeout=5)
        if r.status_code == 200:
            pass_test("Admin get HR stats")
        else:
            fail_test("Admin HR stats", f"Status: {r.status_code}")
    except Exception as e:
        fail_test("Admin HR stats", str(e))

# Test Reports
section("7. REPORTS & EXPORTS")

today = datetime.now().strftime('%Y-%m-%d')
last_month = (datetime.now() - timedelta(days=30)).strftime('%Y-%m-%d')

try:
    r = requests.get(f"{API_URL}/reports/my-attendance",
                    params={"startDate": last_month, "endDate": today},
                    headers={"Authorization": f"Bearer {employee_token}"}, timeout=5)
    if r.status_code == 200:
        pass_test("Get my attendance report")
    else:
        fail_test("My attendance report", f"Status: {r.status_code}")
except Exception as e:
    fail_test("My attendance report", str(e))

if manager_token:
    try:
        r = requests.get(f"{API_URL}/reports/team-attendance",
                        params={"startDate": last_month, "endDate": today},
                        headers={"Authorization": f"Bearer {manager_token}"}, timeout=5)
        if r.status_code == 200:
            pass_test("Manager team attendance report")
        else:
            fail_test("Team attendance report", f"Status: {r.status_code}")
    except Exception as e:
        fail_test("Team attendance report", str(e))

# PDF export
try:
    r = requests.get(f"{API_URL}/reports/export/pdf",
                    params={"startDate": last_month, "endDate": today, "reportType": "employee"},
                    headers={"Authorization": f"Bearer {employee_token}"}, timeout=10)
    if r.status_code == 200 and len(r.content) > 100:
        pass_test(f"Export PDF report ({len(r.content)} bytes)")
    else:
        fail_test("PDF export", f"Status: {r.status_code}, Size: {len(r.content)}")
except Exception as e:
    fail_test("PDF export", str(e))

# Excel export
try:
    r = requests.get(f"{API_URL}/reports/export/excel",
                    params={"startDate": last_month, "endDate": today, "reportType": "employee"},
                    headers={"Authorization": f"Bearer {employee_token}"}, timeout=10)
    if r.status_code == 200 and len(r.content) > 100:
        pass_test(f"Export Excel report ({len(r.content)} bytes)")
    else:
        fail_test("Excel export", f"Status: {r.status_code}, Size: {len(r.content)}")
except Exception as e:
    fail_test("Excel export", str(e))

# Test Security
section("8. SECURITY TESTS")

# SQL injection
try:
    r = requests.post(f"{API_URL}/auth/login",
                     json={"email": "admin@test.com' OR '1'='1--", "password": "test"}, timeout=5)
    if r.status_code in [400, 401]:
        pass_test("SQL injection blocked")
    else:
        fail_test("SQL injection", f"Expected 400/401, got {r.status_code}")
except Exception as e:
    fail_test("SQL injection", str(e))

# Empty fields
try:
    r = requests.post(f"{API_URL}/auth/login",
                     json={"email": "", "password": ""}, timeout=5)
    if r.status_code == 400:
        pass_test("Empty fields rejected")
    else:
        fail_test("Empty fields", f"Expected 400, got {r.status_code}")
except Exception as e:
    fail_test("Empty fields", str(e))

# Invalid email
try:
    r = requests.post(f"{API_URL}/auth/login",
                     json={"email": "notanemail", "password": "test"}, timeout=5)
    if r.status_code == 400:
        pass_test("Invalid email rejected")
    else:
        fail_test("Invalid email", f"Expected 400, got {r.status_code}")
except Exception as e:
    fail_test("Invalid email", str(e))

# RBAC - employee accessing admin endpoint
try:
    r = requests.post(f"{API_URL}/hr-documents/templates",
                     headers={"Authorization": f"Bearer {employee_token}"},
                     json={"templateName": "Test", "templateType": "joining_letter",
                          "templateContent": "Test"}, timeout=5)
    if r.status_code == 403:
        pass_test("RBAC prevents employee from admin endpoint")
    else:
        fail_test("RBAC admin endpoint", f"Expected 403, got {r.status_code}")
except Exception as e:
    fail_test("RBAC admin endpoint", str(e))

# Summary
print("\n" + "="*50)
print(f"{YELLOW}TEST SUMMARY{RESET}")
print("="*50)
print(f"Total Tests: {passed + failed}")
print(f"{GREEN}Passed: {passed}{RESET}")
print(f"{RED}Failed: {failed}{RESET}")

if failed == 0:
    print(f"\n{GREEN}✓ ALL TESTS PASSED!{RESET}\n")
    print("Tested Features:")
    print("  ✓ Health check")
    print("  ✓ Authentication (login, invalid credentials, token validation)")
    print("  ✓ Profile management (get, update)")
    print("  ✓ Attendance (check-in, duplicate prevention, history, stats, team view)")
    print("  ✓ Leaves (apply, approve, invalid dates, manager view)")
    print("  ✓ HR Documents (templates, request, approve, PDF generation, download)")
    print("  ✓ Reports (attendance reports, PDF export, Excel export)")
    print("  ✓ Security (SQL injection, validation, RBAC)")
    sys.exit(0)
else:
    print(f"\n{RED}✗ SOME TESTS FAILED{RESET}")
    print(f"Pass rate: {(passed/(passed+failed))*100:.1f}%")
    sys.exit(1)