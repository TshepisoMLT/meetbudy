import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { palette } from '@/constants/palette';

export function SetupScreen() {
  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.card}>
        <Text style={styles.eyebrow}>MEETBUDY SETUP</Text>
        <Text style={styles.title}>Connect your project</Text>
        <Text style={styles.body}>
          MeetBudy needs Clerk for sign-in and Supabase for developer profiles. Connect both integrations in Vercel, or add the public keys to your local Expo environment and restart the app.
        </Text>
        <Text style={styles.code}>EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY</Text>
        <Text style={styles.code}>EXPO_PUBLIC_SUPABASE_URL</Text>
        <Text style={styles.code}>EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    backgroundColor: palette.background,
  },
  card: {
    padding: 24,
    gap: 12,
    borderRadius: 24,
    backgroundColor: palette.surface,
  },
  eyebrow: {
    color: palette.accent,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  title: {
    color: palette.ink,
    fontSize: 28,
    fontWeight: '800',
  },
  body: {
    color: palette.muted,
    fontSize: 16,
    lineHeight: 24,
  },
  code: {
    color: palette.ink,
    backgroundColor: palette.codeBackground,
    overflow: 'hidden',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    fontFamily: 'monospace',
    fontSize: 12,
  },
});
