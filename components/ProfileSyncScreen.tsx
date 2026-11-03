import { useAuth, useClerk, useUser } from '@clerk/expo';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { palette } from '@/constants/palette';
import { createMeetBudySupabase } from '@/lib/supabase';

type SyncState = 'loading' | 'success' | 'error' | 'missing-config';

export function ProfileSyncScreen() {
  const { userId, getToken } = useAuth();
  const { user } = useUser();
  const { signOut } = useClerk();
  const supabase = useMemo(() => createMeetBudySupabase(getToken), [getToken]);
  const [syncState, setSyncState] = useState<SyncState>('loading');
  const [syncError, setSyncError] = useState('');
  const [retryIndex, setRetryIndex] = useState(0);

  const syncProfile = useCallback(async () => {
    if (!supabase) {
      setSyncState('missing-config');
      return;
    }
    if (!userId) return;

    setSyncState('loading');
    setSyncError('');
    const { error } = await supabase
      .from('profiles')
      .upsert({ id: userId }, { onConflict: 'id', ignoreDuplicates: true });

    if (error) {
      setSyncError(error.message);
      setSyncState('error');
    } else {
      setSyncState('success');
    }
  }, [supabase, userId]);

  useEffect(() => {
    void syncProfile();
  }, [retryIndex, syncProfile]);

  const displayName = user?.firstName || user?.emailAddresses[0]?.emailAddress || 'Developer';

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.content}>
        <View style={styles.topRow}>
          <View style={styles.brandRow}>
            <View style={styles.brandMark}><Text style={styles.brandMarkText}>M</Text></View>
            <Text style={styles.brandName}>MeetBudy</Text>
          </View>
          <Pressable onPress={() => void signOut()} hitSlop={12}>
            <Text style={styles.signOut}>Sign out</Text>
          </Pressable>
        </View>

        <View style={styles.hero}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{displayName.slice(0, 1).toUpperCase()}</Text>
          </View>
          <Text style={styles.greeting}>You’re in, {displayName}.</Text>
          <Text style={styles.description}>
            Your account is ready. Next up: build your developer card and find your people.
          </Text>
        </View>

        <View style={styles.statusCard}>
          <View style={styles.statusTop}>
            <View style={[styles.statusDot, syncState === 'success' && styles.statusDotSuccess]} />
            <Text style={styles.statusTitle}>
              {syncState === 'loading' && 'Setting up your profile…'}
              {syncState === 'success' && 'Profile connected'}
              {syncState === 'missing-config' && 'Connect your Supabase project'}
              {syncState === 'error' && 'Profile could not sync'}
            </Text>
          </View>
          {syncState === 'success' ? (
            <Text style={styles.statusBody}>Your sign-in is saved and your profile is ready.</Text>
          ) : null}
          {syncState === 'loading' ? <ActivityIndicator color={palette.accent} /> : null}
          {syncState === 'missing-config' ? (
            <Text style={styles.statusBody}>
              Add the Supabase publishable key to .env, apply the profiles migration, and restart Expo.
            </Text>
          ) : null}
          {syncState === 'error' ? (
            <>
              <Text style={styles.statusBody}>{syncError}</Text>
              <Pressable onPress={() => setRetryIndex((index) => index + 1)} style={styles.retryButton}>
                <Text style={styles.retryLabel}>Try again</Text>
              </Pressable>
            </>
          ) : null}
        </View>

        <View style={styles.nextCard}>
          <Text style={styles.nextEyebrow}>COMING NEXT</Text>
          <Text style={styles.nextTitle}>Your dev card</Text>
          <Text style={styles.statusBody}>
            Add your skills, goals and city so other developers can discover you.
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: palette.background },
  content: { flex: 1, padding: 24, justifyContent: 'center', gap: 24 },
  topRow: { position: 'absolute', top: 20, left: 24, right: 24, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  brandMark: { height: 34, width: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: palette.accent },
  brandMarkText: { color: palette.surface, fontSize: 18, fontWeight: '900' },
  brandName: { color: palette.ink, fontSize: 16, fontWeight: '800' },
  signOut: { color: palette.muted, fontWeight: '700', fontSize: 14 },
  hero: { alignItems: 'center', gap: 12, marginTop: 34 },
  avatar: { width: 72, height: 72, alignItems: 'center', justifyContent: 'center', borderRadius: 24, backgroundColor: palette.accentSoft },
  avatarText: { color: palette.accent, fontSize: 28, fontWeight: '800' },
  greeting: { color: palette.ink, textAlign: 'center', fontSize: 28, lineHeight: 34, fontWeight: '800', letterSpacing: -0.7 },
  description: { maxWidth: 340, color: palette.muted, textAlign: 'center', fontSize: 15, lineHeight: 23 },
  statusCard: { gap: 12, padding: 19, borderRadius: 20, backgroundColor: palette.surface },
  statusTop: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  statusDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: palette.faint },
  statusDotSuccess: { backgroundColor: palette.success },
  statusTitle: { flex: 1, color: palette.ink, fontSize: 15, fontWeight: '800' },
  statusBody: { color: palette.muted, fontSize: 14, lineHeight: 21 },
  retryButton: { alignSelf: 'flex-start', paddingHorizontal: 14, paddingVertical: 9, borderRadius: 10, backgroundColor: palette.accentSoft },
  retryLabel: { color: palette.accent, fontWeight: '800', fontSize: 13 },
  nextCard: { gap: 6, padding: 19, borderWidth: 1, borderColor: palette.border, borderRadius: 20 },
  nextEyebrow: { color: palette.accent, fontSize: 10, letterSpacing: 1.2, fontWeight: '800' },
  nextTitle: { color: palette.ink, fontSize: 17, fontWeight: '800' },
});
