#!/bin/bash

echo "🧪 Testing Authentication System..."
echo

# Test 1: Health check
echo "1. Testing health check..."
curl -s http://localhost:3000/api/health | echo "Response: $(cat)"
echo

# Test 2: Register a new user (RESCUER)
echo "2. Testing user registration..."
curl -s -X POST http://localhost:3000/api/users/register \
  -H "Content-Type: application/json" \
  -d '{
    "phone": "0987654321",
    "name": "Test Rescuer",
    "role": "RESCUER"
  }' | echo "Response: $(cat)"
echo

# Test 3: Test protected route without token (should fail)
echo "3. Testing protected route without token (should fail)..."
curl -s http://localhost:3000/api/rescue-requests/stats | echo "Response: $(cat)"
echo

# Test 4: Login user and get JWT token
echo "4. Testing user login..."
LOGIN_RESPONSE=$(curl -s -X POST http://localhost:3000/api/users/login \
  -H "Content-Type: application/json" \
  -d '{
    "phone": "0987654321",
    "otp": "123456"
  }')

echo "Login response: $LOGIN_RESPONSE"

# Extract token using grep and sed
TOKEN=$(echo $LOGIN_RESPONSE | grep -o '"token":"[^"]*"' | sed 's/"token":"//' | sed 's/"//')
echo "Extracted token: $TOKEN"
echo

if [ ! -z "$TOKEN" ]; then
    # Test 5: Access protected route with token
    echo "5. Testing protected route with authentication..."
    curl -s http://localhost:3000/api/rescue-requests/stats \
      -H "Authorization: Bearer $TOKEN" | echo "Response: $(cat)"
    echo

    # Test 6: Test role-based access
    echo "6. Testing role-based access (RESCUER should see full data)..."
    curl -s http://localhost:3000/api/rescue-requests \
      -H "Authorization: Bearer $TOKEN" | echo "Response: $(cat)"
    echo
else
    echo "❌ Failed to get token, skipping protected route tests"
fi

echo "🎉 Authentication tests completed!"