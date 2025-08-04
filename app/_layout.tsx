// Polyfill for react-native-svg
import { Buffer } from 'buffer';
global.Buffer = Buffer;

import { WalletSession } from '@/utils/walletSession';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { Stack, usePathname, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import 'react-native-reanimated';

import { ProfileProvider } from '@/contexts/ProfileContext';
import { StreamingProvider } from '@/contexts/StreamingContext';
import { useColorScheme } from '@/hooks/useColorScheme';

// Import development helper for auto backend checking in development
import '@/utils/developmentHelper';
// Import debug connection test
import '@/utils/debugConnection';

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [loaded] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
  });
  const [isAuthChecked, setIsAuthChecked] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const checkAuth = async () => {
      const pubkey = await WalletSession.getPublicKey();
      setIsAuthChecked(true);
      // If not authenticated and trying to access (tabs), redirect to landing
      if (!pubkey && pathname.startsWith('/(tabs)')) {
        router.replace('/landing');
      }
      // If authenticated and on landing, redirect to (tabs)
      if (pubkey && pathname === '/landing') {
        router.replace('/(tabs)');
      }
    };
    checkAuth();
  }, [pathname]);

  if (!loaded) {
    // Async font loading only occurs in development.
    return null;
  }

  if (!isAuthChecked) {
    return null; // or a loading spinner
  }

  return (
    <ProfileProvider>
      <StreamingProvider>
        <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen 
              name="landing" 
              options={{ 
                headerShown: false,
                gestureEnabled: false // Prevent back gesture from landing
              }} 
            />
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="streaming" options={{ headerShown: false }} />
            <Stack.Screen name="viewer" options={{ headerShown: false }} />
            <Stack.Screen name="+not-found" />
          </Stack>
          <StatusBar style="auto" />
        </ThemeProvider>
      </StreamingProvider>
    </ProfileProvider>
  );
}
