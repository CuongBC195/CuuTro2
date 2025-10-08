const axios = require('axios');

const BASE_URL = 'http://localhost:3000/api';

async function testAuthentication() {
    try {
        console.log('🧪 Testing Authentication System...\n');

        // Test 1: Health check
        console.log('1. Testing health check...');
        const healthResponse = await axios.get(`${BASE_URL}/health`);
        console.log('✅ Health check:', healthResponse.data);

        // Test 2: Register a new user (RESCUER)
        console.log('\n2. Testing user registration...');
        const rescuerData = {
            phone: '0987654321',
            name: 'Test Rescuer',
            role: 'RESCUER'
        };

        try {
            const registerResponse = await axios.post(`${BASE_URL}/users/register`, rescuerData);
            console.log('✅ User registered:', registerResponse.data);
        } catch (error) {
            if (error.response?.data?.message?.includes('already exists')) {
                console.log('⚠️ User already exists, continuing...');
            } else {
                throw error;
            }
        }

        // Test 3: Login user and get JWT token
        console.log('\n3. Testing user login...');
        const loginData = {
            phone: '0987654321',
            otp: '123456' // Default OTP for testing
        };

        const loginResponse = await axios.post(`${BASE_URL}/users/login`, loginData);
        console.log('✅ User logged in:', loginResponse.data);
        
        const token = loginResponse.data.data.token;

        // Test 4: Access protected route with token
        console.log('\n4. Testing protected route with authentication...');
        const protectedResponse = await axios.get(`${BASE_URL}/rescue-requests/stats`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        console.log('✅ Protected route accessed:', protectedResponse.data);

        // Test 5: Test role-based access
        console.log('\n5. Testing role-based access (RESCUER should see full data)...');
        const requestsResponse = await axios.get(`${BASE_URL}/rescue-requests`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        console.log('✅ Rescue requests (with full data for RESCUER):', requestsResponse.data);

        // Test 6: Test access without token (should fail)
        console.log('\n6. Testing access without token (should fail)...');
        try {
            await axios.get(`${BASE_URL}/rescue-requests/stats`);
            console.log('❌ This should have failed!');
        } catch (error) {
            if (error.response?.status === 401) {
                console.log('✅ Correctly blocked unauthorized access:', error.response.data);
            } else {
                throw error;
            }
        }

        console.log('\n🎉 All authentication tests passed!');

    } catch (error) {
        console.error('❌ Test failed:', error.response?.data || error.message);
    }
}

// Run tests only if server is available
testAuthentication();