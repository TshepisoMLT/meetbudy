import { useAuth, useClerk, useUser } from '@clerk/expo';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import useSWR from 'swr';

import { DiscoverScreen } from '@/components/DiscoverScreen';
import { NetworkScreen } from '@/components/NetworkScreen';
import { OnboardingScreen } from '@/components/OnboardingScreen';
import { palette } from '@/constants/palette';
import { createMeetBudySupabase } from '@/lib/supabase';

type Goal = 'collaborator' | 'mentor' | 'mentee' | 'co-founder' | 'study buddy' | 'job' | 'just networking';

type Profile = {
  id: string;
  username: string | null;
  full_name: string | null;
  avatar_url: string | null;
  headline: string | null;
  bio: string | null;
  city: string | null;
  country_code: string | null;
  experience_level: 'student' | 'junior' | 'mid' | 'senior' | 'lead' | null;
  skills: string[] | null;
  looking_for: Goal[] | null;
  github_username: string | null;
  currently_building: string | null;
  onboarding_complete: boolean;
};

export function ProfileSyncScreen() {
  const { userId, getToken } = useAuth();
  const { user } = useUser();
  const { signOut } = useClerk();
  const supabase = useMemo(() => createMeetBudySupabase(getToken), [getToken]);
  const [editing, setEditing] = useState(false);
  const [activeTab, setActiveTab] = useState<'discover' | 'network'>('discover');
  const { data: profile, error, isLoading, mutate } = useSWR<Profile | null>(
    supabase && userId ? `profile:${userId}` : null,
    async () => {
      const { data, error: queryError } = await supabase!
        .from('profiles')
        .select('id, username, full_name, avatar_url, headline, bio, city, country_code, experience_level, skills, looking_for, github_username, currently_building, onboarding_complete')
        .eq('id', userId!)
        .maybeSingle();
      if (queryError) throw queryError;
      return data as Profile | null;
    },
    { revalidateOnFocus: true, shouldRetryOnError: false },
  );

  const displayName = [user?.firstName, user?.lastName].filter(Boolean).join(' ') || user?.emailAddresses[0]?.emailAddress || 'Developer';

  if (!supabase) {
    return <SetupNotice onSignOut={() => void signOut()} />;
  }

  if (isLoading) {
    return (
      <SafeAreaView style={styles.loadingPage}>
        <ActivityIndicator color={palette.accent} size="large" />
        <Text style={styles.loadingText}>Getting your developer card ready…</Text>
      </SafeAreaView>
    );
  }

  if (error) {
    const migrationMissing = error.message.toLowerCase().includes('profiles') || error.message.toLowerCase().includes('schema cache');
    return (
      <SafeAreaView style={styles.errorPage}>
        <View style={styles.errorCard}>
          <View style={styles.errorIcon}><Text style={styles.errorIconText}>!</Text></View>
          <Text style={styles.errorTitle}>{migrationMissing ? 'Finish the database setup' : 'Couldn’t load your profile'}</Text>
          <Text style={styles.errorBody}>{migrationMissing ? 'The profiles table is not available yet. Apply the migrations in supabase/migrations, then try again.' : error.message}</Text>
          <Pressable accessibilityRole="button" onPress={() => void mutate()} style={styles.retryButton}><Text style={styles.retryLabel}>Try again</Text></Pressable>
          <Pressable accessibilityRole="button" onPress={() => void signOut()} style={styles.signOutButton}><Text style={styles.signOutLabel}>Sign out</Text></Pressable>
        </View>
      </SafeAreaView>
    );
  }

  if (profile?.onboarding_complete && editing) {
    return (
      <OnboardingScreen
        userId={userId ?? ''}
        initialProfile={profile}
        displayName={displayName}
        supabase={supabase}
        onSaved={async () => {
          await mutate();
          setEditing(false);
        }}
      />
    );
  }

  if (!profile?.onboarding_complete) {
    return (
      <OnboardingScreen
        userId={userId ?? ''}
        initialProfile={profile ?? null}
        displayName={displayName}
        supabase={supabase}
        onSaved={() => mutate()}
      />
    );
  }

  return (
    <View style={styles.appPage}>
      <View style={styles.screen}>
        {activeTab === 'discover' ? (
          <DiscoverScreen
            userId={userId ?? ''}
            profile={{ city: profile.city ?? '', country_code: profile.country_code ?? '', skills: profile.skills ?? [], looking_for: profile.looking_for ?? [] }}
            supabase={supabase}
            onEditProfile={() => setEditing(true)}
          />
        ) : <NetworkScreen userId={userId ?? ''} supabase={supabase} />}
      </View>
      <View style={styles.tabBar} accessibilityRole="tablist">
        <Pressable accessibilityRole="tab" accessibilityState={{ selected: activeTab === 'discover' }} onPress={() => setActiveTab('discover')} style={styles.tabButton}>
          <Text style={[styles.tabIcon, activeTab === 'discover' && styles.tabActive]}>⌕</Text>
          <Text style={[styles.tabLabel, activeTab === 'discover' && styles.tabActive]}>Discover</Text>
        </Pressable>
        <Pressable accessibilityRole="tab" accessibilityState={{ selected: activeTab === 'network' }} onPress={() => setActiveTab('network')} style={styles.tabButton}>
          <Text style={[styles.tabIcon, activeTab === 'network' && styles.tabActive]}>◎</Text>
          <Text style={[styles.tabLabel, activeTab === 'network' && styles.tabActive]}>Buddies</Text>
        </Pressable>
      </View>
    </View>
  );
}

function SetupNotice({ onSignOut }: { onSignOut: () => void }) {
  return (
    <SafeAreaView style={styles.errorPage}>
      <View style={styles.errorCard}>
        <View style={styles.brandMark}><Text style={styles.brandMarkText}>M</Text></View>
        <Text style={styles.errorTitle}>Connect your Supabase project</Text>
        <Text style={styles.errorBody}>Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY to your Expo environment, then restart the app.</Text>
        <Pressable accessibilityRole="button" onPress={onSignOut} style={styles.signOutButton}><Text style={styles.signOutLabel}>Sign out</Text></Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  appPage: { flex: 1, backgroundColor: palette.background },
  screen: { flex: 1 },
  tabBar: { minHeight: 66, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', paddingBottom: 5, borderTopWidth: 1, borderTopColor: palette.border, backgroundColor: palette.surface },
  tabButton: { minWidth: 110, minHeight: 52, alignItems: 'center', justifyContent: 'center', gap: 2 },
  tabIcon: { color: palette.muted, fontSize: 18, lineHeight: 22, fontWeight: '700' },
  tabLabel: { color: palette.muted, fontSize: 11, fontWeight: '700' },
  tabActive: { color: palette.accent },
  loadingPage: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 13, backgroundColor: palette.background },
  loadingText: { color: palette.muted, fontSize: 14 },
  errorPage: { flex: 1, padding: 22, justifyContent: 'center', backgroundColor: palette.background },
  errorCard: { alignItems: 'center', padding: 24, gap: 13, borderRadius: 22, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface },
  brandMark: { width: 46, height: 46, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.accent },
  brandMarkText: { color: palette.surface, fontSize: 24, fontWeight: '900' },
  errorIcon: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.accentSoft },
  errorIconText: { color: palette.accent, fontSize: 20, fontWeight: '900' },
  errorTitle: { color: palette.ink, fontSize: 20, fontWeight: '800', textAlign: 'center' },
  errorBody: { color: palette.muted, fontSize: 14, lineHeight: 21, textAlign: 'center' },
  retryButton: { minHeight: 46, minWidth: 130, alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: palette.accent },
  retryLabel: { color: palette.surface, fontSize: 14, fontWeight: '800' },
  signOutButton: { minHeight: 44, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' },
  signOutLabel: { color: palette.muted, fontSize: 13, fontWeight: '700' },
});
