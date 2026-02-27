import requests
import sys
import json
from datetime import datetime, timezone
import time

class FinancialAppAPITester:
    def __init__(self, base_url="https://financial-hub-108.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.created_account_id = None
        self.created_transaction_id = None

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        default_headers = {'Content-Type': 'application/json'}
        if self.token:
            default_headers['Authorization'] = f'Bearer {self.token}'
        if headers:
            default_headers.update(headers)

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        print(f"   Method: {method}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=default_headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=default_headers, timeout=10)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=default_headers, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=default_headers, timeout=10)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json() if response.content else {}
                    if response_data:
                        print(f"   Response: {json.dumps(response_data, indent=2)[:200]}...")
                except:
                    response_data = {}
                return success, response_data
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_data = response.json()
                    print(f"   Error Response: {json.dumps(error_data, indent=2)}")
                except:
                    print(f"   Raw Response: {response.text[:200]}...")
                return False, {}

        except requests.exceptions.Timeout:
            print(f"❌ Failed - Request timeout")
            return False, {}
        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_user_registration(self):
        """Test user registration"""
        timestamp = datetime.now().strftime('%H%M%S')
        user_data = {
            "name": f"Test User {timestamp}",
            "email": f"test_{timestamp}@example.com",
            "password": "TestPass123!"
        }
        success, response = self.run_test(
            "User Registration",
            "POST",
            "auth/register",
            200,
            data=user_data
        )
        if success and 'token' in response:
            self.token = response['token']
            print(f"   ✅ Token received: {self.token[:20]}...")
            return True, user_data
        return False, user_data

    def test_user_login(self, user_data):
        """Test user login"""
        login_data = {
            "email": user_data["email"],
            "password": user_data["password"]
        }
        success, response = self.run_test(
            "User Login",
            "POST",
            "auth/login",
            200,
            data=login_data
        )
        if success and 'token' in response:
            self.token = response['token']
            print(f"   ✅ Login token received: {self.token[:20]}...")
            return True
        return False

    def test_get_current_user(self):
        """Test getting current user info"""
        success, response = self.run_test(
            "Get Current User",
            "GET",
            "auth/me",
            200
        )
        return success

    def test_create_account(self):
        """Test creating a new account"""
        account_data = {
            "name": "Test Checking Account",
            "type": "checking",
            "balance": 1000.0,
            "currency": "BRL"
        }
        success, response = self.run_test(
            "Create Account",
            "POST",
            "accounts",
            200,
            data=account_data
        )
        if success and 'id' in response:
            self.created_account_id = response['id']
            print(f"   ✅ Account created with ID: {self.created_account_id}")
            return True
        return False

    def test_get_accounts(self):
        """Test getting user accounts"""
        success, response = self.run_test(
            "Get Accounts",
            "GET",
            "accounts",
            200
        )
        if success:
            print(f"   ✅ Found {len(response)} accounts")
        return success

    def test_get_categories(self):
        """Test getting categories"""
        success, response = self.run_test(
            "Get Categories",
            "GET",
            "categories",
            200
        )
        if success:
            print(f"   ✅ Found {len(response)} categories")
            return success, response
        return False, []

    def test_create_transaction(self, categories):
        """Test creating a transaction"""
        if not self.created_account_id:
            print("   ❌ Cannot create transaction without account")
            return False

        # Find an expense category
        expense_categories = [cat for cat in categories if cat.get('type') == 'expense']
        if not expense_categories:
            print("   ❌ No expense categories found")
            return False

        transaction_data = {
            "account_id": self.created_account_id,
            "type": "expense",
            "amount": 50.0,
            "category": expense_categories[0]['name'],
            "description": "Test transaction",
            "date": datetime.now(timezone.utc).isoformat()
        }
        success, response = self.run_test(
            "Create Transaction",
            "POST",
            "transactions",
            200,
            data=transaction_data
        )
        if success and 'id' in response:
            self.created_transaction_id = response['id']
            print(f"   ✅ Transaction created with ID: {self.created_transaction_id}")
            return True
        return False

    def test_get_transactions(self):
        """Test getting transactions"""
        success, response = self.run_test(
            "Get Transactions",
            "GET",
            "transactions",
            200
        )
        if success:
            print(f"   ✅ Found {len(response)} transactions")
        return success

    def test_dashboard_summary(self):
        """Test dashboard summary endpoint"""
        success, response = self.run_test(
            "Dashboard Summary",
            "GET",
            "dashboard/summary",
            200
        )
        if success:
            expected_fields = ['total_balance', 'month_income', 'month_expenses', 'accounts_count', 'recent_transactions']
            for field in expected_fields:
                if field in response:
                    print(f"   ✅ Found field: {field}")
                else:
                    print(f"   ❌ Missing field: {field}")
                    return False
        return success

    def test_monthly_reports(self):
        """Test monthly reports endpoint"""
        success, response = self.run_test(
            "Monthly Reports",
            "GET",
            "reports/monthly?months=6",
            200
        )
        return success

    def test_category_reports(self):
        """Test category reports endpoint"""
        success, response = self.run_test(
            "Category Reports",
            "GET",
            "reports/by-category",
            200
        )
        return success

    def test_delete_transaction(self):
        """Test deleting a transaction"""
        if not self.created_transaction_id:
            print("   ❌ Cannot delete transaction - no transaction created")
            return False

        success, response = self.run_test(
            "Delete Transaction",
            "DELETE",
            f"transactions/{self.created_transaction_id}",
            200
        )
        return success

    def test_delete_account(self):
        """Test deleting an account"""
        if not self.created_account_id:
            print("   ❌ Cannot delete account - no account created")
            return False

        success, response = self.run_test(
            "Delete Account",
            "DELETE",
            f"accounts/{self.created_account_id}",
            200
        )
        return success

def main():
    print("🚀 Starting Financial App API Testing...")
    print(f"⏰ Test started at: {datetime.now().isoformat()}")
    
    tester = FinancialAppAPITester()
    
    # Run authentication tests
    print("\n" + "="*50)
    print("🔐 AUTHENTICATION TESTS")
    print("="*50)
    
    success, user_data = tester.test_user_registration()
    if not success:
        print("❌ Registration failed, stopping tests")
        return 1

    if not tester.test_user_login(user_data):
        print("❌ Login failed, stopping tests")
        return 1

    if not tester.test_get_current_user():
        print("❌ Get current user failed")

    # Run account management tests
    print("\n" + "="*50)
    print("🏦 ACCOUNT MANAGEMENT TESTS")
    print("="*50)
    
    if not tester.test_create_account():
        print("❌ Account creation failed")
        return 1

    if not tester.test_get_accounts():
        print("❌ Get accounts failed")

    # Run category tests
    print("\n" + "="*50)
    print("📂 CATEGORY TESTS")
    print("="*50)
    
    success, categories = tester.test_get_categories()
    if not success:
        print("❌ Get categories failed")
        return 1

    # Run transaction tests
    print("\n" + "="*50)
    print("💰 TRANSACTION TESTS")
    print("="*50)
    
    if not tester.test_create_transaction(categories):
        print("❌ Transaction creation failed")
        return 1

    if not tester.test_get_transactions():
        print("❌ Get transactions failed")

    # Run dashboard and reports tests
    print("\n" + "="*50)
    print("📊 DASHBOARD & REPORTS TESTS")
    print("="*50)
    
    if not tester.test_dashboard_summary():
        print("❌ Dashboard summary failed")

    if not tester.test_monthly_reports():
        print("❌ Monthly reports failed")

    if not tester.test_category_reports():
        print("❌ Category reports failed")

    # Clean up tests
    print("\n" + "="*50)
    print("🧹 CLEANUP TESTS")
    print("="*50)
    
    if not tester.test_delete_transaction():
        print("❌ Delete transaction failed")

    if not tester.test_delete_account():
        print("❌ Delete account failed")

    # Print final results
    print("\n" + "="*60)
    print("📊 FINAL TEST RESULTS")
    print("="*60)
    print(f"✅ Tests passed: {tester.tests_passed}")
    print(f"❌ Tests failed: {tester.tests_run - tester.tests_passed}")
    print(f"📊 Total tests: {tester.tests_run}")
    print(f"🎯 Success rate: {(tester.tests_passed/tester.tests_run*100):.1f}%")
    print(f"⏰ Test completed at: {datetime.now().isoformat()}")

    # Return exit code based on success
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed!")
        return 0
    else:
        print("💥 Some tests failed!")
        return 1

if __name__ == "__main__":
    sys.exit(main())