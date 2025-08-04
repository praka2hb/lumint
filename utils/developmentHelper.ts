import { checkBackendConnection, getApiBaseUrl, getSocketBaseUrl } from './config';

export interface BackendStatus {
  isConnected: boolean;
  apiUrl: string;
  socketUrl: string;
  error?: string;
  suggestions?: string[];
}

export const checkBackendStatus = async (): Promise<BackendStatus> => {
  const apiUrl = getApiBaseUrl();
  const socketUrl = getSocketBaseUrl();
  
  console.log('🔍 Checking backend connection...');
  console.log('📍 API URL:', apiUrl);
  console.log('📍 Socket URL:', socketUrl);
  
  try {
    const isConnected = await checkBackendConnection();
    
    if (isConnected) {
      console.log('✅ Backend is connected and healthy!');
      return {
        isConnected: true,
        apiUrl,
        socketUrl,
      };
    } else {
      console.log('❌ Backend connection failed');
      return {
        isConnected: false,
        apiUrl,
        socketUrl,
        error: 'Backend server is not responding',
        suggestions: [
          'Make sure your backend server is running',
          'Check if the URL in utils/config.ts is correct',
          'Verify your computer\'s IP address if using a physical device',
          'For Android emulator, try using 10.0.2.2 instead of localhost',
          'For physical device, use your computer\'s IP address (e.g., 192.168.1.100)',
        ],
      };
    }
  } catch (error) {
    console.error('❌ Backend check failed:', error);
    return {
      isConnected: false,
      apiUrl,
      socketUrl,
      error: `Connection error: ${error}`,
      suggestions: [
        'Check your network connection',
        'Verify the backend URL in utils/config.ts',
        'Make sure your backend server is running',
        'Check firewall settings',
      ],
    };
  }
};

export const logBackendSetupInstructions = () => {
  console.log('\n🚀 BACKEND SETUP INSTRUCTIONS:');
  console.log('================================');
  console.log('1. Update utils/config.ts with your backend URL');
  console.log('2. For local development:');
  console.log('   - Web: Use http://localhost:3000');
  console.log('   - Android Emulator: Use http://10.0.2.2:3000');
  console.log('   - Physical Device: Use http://YOUR_IP:3000 (e.g., http://192.168.1.100:3000)');
  console.log('3. Make sure your backend server is running');
  console.log('4. Test the connection using the checkBackendStatus() function');
  console.log('================================\n');
};

// Auto-check backend on development startup
if (__DEV__) {
  setTimeout(() => {
    checkBackendStatus().then((status) => {
      if (!status.isConnected) {
        console.log('\n⚠️  BACKEND CONNECTION ISSUE:');
        console.log(`❌ ${status.error}`);
        console.log('\n💡 Suggestions:');
        status.suggestions?.forEach((suggestion, index) => {
          console.log(`${index + 1}. ${suggestion}`);
        });
        logBackendSetupInstructions();
      }
    });
  }, 2000); // Check after 2 seconds to let the app initialize
} 