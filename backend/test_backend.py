import requests
import json

# Base URL where your Flask app is running
BASE_URL = "http://127.0.0.1:5000"

def test_registration():
    print("--- TESTING REGISTRATION ---")
    
    # Random email to avoid "User already exists" errors on repeated tests
    import random
    rand_id = random.randint(1, 9999)
    email = f"testuser{rand_id}@example.com"
    
    payload = {
        "full_name": "Test User",
        "email": email,
        "password": "securepassword123"
    }

    try:
        response = requests.post(f"{BASE_URL}/api/register", json=payload)
        
        if response.status_code == 201:
            data = response.json()
            print(f"✅ SUCCESS! Database Connected.")
            print(f"   User Created: {data['full_name']}")
            print(f"   Generated UID: {data['uid']}")
            return data['uid'], email
        else:
            print(f"❌ FAILED. Status Code: {response.status_code}")
            print(f"   Error: {response.text}")
            return None, None
            
    except requests.exceptions.ConnectionError:
        print("❌ FAILED. Could not connect to Flask.")
        print("   Make sure 'app.py' is running in a separate terminal!")
        return None, None

def test_login(email):
    print("\n--- TESTING LOGIN ---")
    if not email:
        print("Skipping login test (Registration failed).")
        return

    payload = {
        "email": email,
        "password": "securepassword123"
    }

    response = requests.post(f"{BASE_URL}/api/login", json=payload)
    
    if response.status_code == 200:
        data = response.json()
        print(f"✅ SUCCESS! Login Verified.")
        print(f"   Logged in as: {data['user']['full_name']} (ID: {data['user']['id']})")
    else:
        print(f"❌ FAILED. Status Code: {response.status_code}")
        print(f"   Error: {response.text}")

if __name__ == "__main__":
    # 1. First, try to register a user
    uid, email = test_registration()
    
    # 2. If that worked, try to log in with that user
    if uid:
        test_login(email)