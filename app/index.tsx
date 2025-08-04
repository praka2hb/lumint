import { router } from 'expo-router';
import { useEffect } from 'react';

export default function Index() {
  useEffect(() => {
    // Immediately navigate to landing page
    router.replace('/landing');
  }, []);

  return null; // Don't render anything as we're immediately redirecting
} 