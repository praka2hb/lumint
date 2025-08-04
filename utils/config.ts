// Centralized configuration for API and Socket URLs
export const APP_CONFIG = {
  // Development URLs (update these when you start your backend)
  DEVELOPMENT: {
    API_BASE_URL: 'https://301682a795fe.ngrok-free.app/api/v1', // Change to your backend URL
    SOCKET_BASE_URL: 'https://301682a795fe.ngrok-free.app',     // Change to your backend URL
  },
  
  // Production URLs (for when you deploy)
  PRODUCTION: {
    API_BASE_URL: 'https://your-production-api.com/api/v1',
    SOCKET_BASE_URL: 'https://your-production-api.com',
  }
};

// Automatically detect environment
const isDevelopment = __DEV__;

// Export current configuration
export const CURRENT_CONFIG = isDevelopment 
  ? APP_CONFIG.DEVELOPMENT 
  : APP_CONFIG.PRODUCTION;

// Helper functions
export const getApiBaseUrl = () => CURRENT_CONFIG.API_BASE_URL;
export const getSocketBaseUrl = () => CURRENT_CONFIG.SOCKET_BASE_URL;

// Status check functions
export const checkBackendConnection = async (): Promise<boolean> => {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);
    
    const response = await fetch(`${getApiBaseUrl()}/health`, {
      method: 'GET',
      signal: controller.signal,
    });
    
    clearTimeout(timeoutId);
    return response.ok;
  } catch (error) {
    console.error('Backend connection check failed:', error);
    return false;
  }
}; 