import { useAuth } from '@clerk/expo';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AuthScreen } from '@/components/AuthScreen';
import { ProfileSyncScreen } from '@/components/ProfileSyncScreen';
import { palette } from '@/constants/palette';

export default function IndexScreen() {
  const { isLoaded, isSignedIn } = useAuth();

  if (!isLoaded) {
    return (
      <SafeAreaView style={styles.loading}>
        <ActivityIndicator color={palette.accent} size="large" />
        <Text style={styles.loadingText}>Restoring your session…</Text>
      </SafeAreaView>
    );
  }

  return isSignedIn ? <ProfileSyncScreen /> : <AuthScreen />;
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.background,
    gap: 14,
  },
  loadingText: {
    color: palette.muted,
    fontSize: 15,
  },
});
