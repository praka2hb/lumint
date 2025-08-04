import { getApiBaseUrl, getSocketBaseUrl } from './config';

export const debugBackendConnection = async () => {
  console.log('\n🔍 DEBUGGING BACKEND CONNECTION');
  console.log('=====================================');
  
  const apiUrl = getApiBaseUrl();
  const socketUrl = getSocketBaseUrl();
  
  console.log('📍 API URL:', apiUrl);
  console.log('📍 Socket URL:', socketUrl);
  
  // Test 1: Health check
  console.log('\n1️⃣ Testing API health endpoint...');
  try {
    const response = await fetch(`${apiUrl}/health`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ API Health check passed:', data);
    } else {
      console.log('❌ API Health check failed:', response.status, response.statusText);
    }
  } catch (error) {
    console.log('❌ API Health check error:', error);
  }
  
  // Test 2: Socket.IO connection test
  console.log('\n2️⃣ Testing Socket.IO connection...');
  try {
    // Import socket.io-client dynamically to avoid import issues
    const io = require('socket.io-client');
    
    const testSocket = io(socketUrl, {
      transports: ['websocket', 'polling'],
      timeout: 10000,
      forceNew: true,
    });
    
    testSocket.on('connect', () => {
      console.log('✅ Socket.IO connection successful!');
      console.log('🆔 Socket ID:', testSocket.id);
      
      // Test custom event
      testSocket.emit('test-event', { message: 'Testing from frontend' });
      
      setTimeout(() => {
        testSocket.disconnect();
        console.log('🔌 Test socket disconnected');
      }, 2000);
    });
    
    testSocket.on('connect_error', (error: any) => {
      console.log('❌ Socket.IO connection failed:', error);
    });
    
    testSocket.on('disconnect', (reason: string) => {
      console.log('🔌 Socket.IO disconnected:', reason);
    });
    
  } catch (error) {
    console.log('❌ Socket.IO test error:', error);
  }
  
  // Test 3: Check active streams endpoint
  console.log('\n3️⃣ Testing active streams endpoint...');
  try {
    const response = await fetch(`${apiUrl}/streams/active`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ Active streams endpoint working:', data);
    } else {
      console.log('❌ Active streams endpoint failed:', response.status, response.statusText);
    }
  } catch (error) {
    console.log('❌ Active streams endpoint error:', error);
  }
  
  console.log('\n🎯 DEBUGGING COMPLETE');
  console.log('=====================================\n');
};

// Auto-run debug on development startup
if (__DEV__) {
  setTimeout(() => {
    debugBackendConnection();
  }, 3000);
} 