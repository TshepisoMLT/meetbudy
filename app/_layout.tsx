import { ClerkProvider } from '@clerk/expo';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import Constants from 'expo-constants';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { SetupScreen } from '@/components/SetupScreen';
import { tokenCache } from '@clerk/expo/token-cache';

const clerkPublishableKey =
  Constants.expoConfig?.extra?.clerkPublishableKey ||
  process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      {clerkPublishableKey ? (
        <ClerkProvider publishableKey={clerkPublishableKey} tokenCache={tokenCache}>
          <Stack screenOptions={{ headerShown: false, animation: 'fade' }}>
            <Stack.Screen name="index" />
          </Stack>
        </ClerkProvider>
      ) : (
        <SetupScreen />
      )}
    </SafeAreaProvider>
  );
}
