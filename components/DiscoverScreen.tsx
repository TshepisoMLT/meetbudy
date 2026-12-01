import { useDeferredValue, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { SupabaseClient } from '@supabase/supabase-js';
import useSWR from 'swr';

import { palette } from '@/constants/palette';
import { getConnectionState } from '@/lib/connection-state';

type Profile = {
  id: string;
  username: string;
  full_name: string;
  avatar_url: string | null;
  headline: string;
  bio: string | null;
  city: string;
  country_code: string;
  experience_level: string;
  skills: string[];
  looking_for: string[];
  github_username: string | null;
  currently_building: string | null;
  match_score: number;
};

type CurrentProfile = Pick<Profile, 'city' | 'country_code' | 'skills' | 'looking_for'>;
type DiscoveryFilter = 'for-you' | 'same-city' | 'goal-match';

const filterOptions: { label: string; value: DiscoveryFilter }[] = [
  { label: 'For you', value: 'for-you' },
  { label: 'Same city', value: 'same-city' },
  { label: 'Goal match', value: 'goal-match' },
];

const experienceOptions = [
  { label: 'Any level', value: '' },
  { label: 'Student', value: 'student' },
  { label: 'Junior', value: 'junior' },
  { label: 'Mid-level', value: 'mid' },
  { label: 'Senior', value: 'senior' },
  { label: 'Lead', value: 'lead' },
];

export function DiscoverScreen({
  userId,
  profile,
  supabase,
  onEditProfile,
}: {
  userId: string;
  profile: CurrentProfile;
  supabase: SupabaseClient;
  onEditProfile: () => void;
}) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<DiscoveryFilter>('for-you');
  const [selectedSkill, setSelectedSkill] = useState('');
  const [selectedExperience, setSelectedExperience] = useState('');
  const [connectionBusyId, setConnectionBusyId] = useState('');
  const [connectionError, setConnectionError] = useState('');
  const deferredSearch = useDeferredValue(search.trim().toLowerCase());
  const { data: connections, mutate: mutateConnections } = useSWR(
    `discover-connections:${userId}`,
    async () => {
      const [requestsResult, buddiesResult] = await Promise.all([
        supabase.from('buddy_requests').select('id, sender_id, receiver_id, status').in('status', ['pending', 'accepted']),
        supabase.from('buddies').select('user_a, user_b'),
      ]);
      if (requestsResult.error) throw requestsResult.error;
      if (buddiesResult.error) throw buddiesResult.error;
      return { requests: requestsResult.data ?? [], buddies: buddiesResult.data ?? [] };
    },
    { revalidateOnFocus: true, shouldRetryOnError: false },
  );

  async function connectWith(candidate: Profile) {
    setConnectionBusyId(candidate.id);
    setConnectionError('');
    const incoming = connections?.requests.find((request) => request.sender_id === candidate.id && request.receiver_id === userId && request.status === 'pending');
    const result = incoming
      ? await supabase.from('buddy_requests').update({ status: 'accepted', responded_at: new Date().toISOString() }).eq('id', incoming.id).eq('status', 'pending')
      : await supabase.from('buddy_requests').insert({ sender_id: userId, receiver_id: candidate.id, note: '' });
    if (result.error) setConnectionError(result.error.message);
    else await mutateConnections();
    setConnectionBusyId('');
  }
  const goalMatch = profile.looking_for.includes('mentor') ? 'mentee' : 'mentor';
  const { data, error, isLoading, mutate } = useSWR<Profile[]>(
    `discover:${userId}:${deferredSearch}:${filter}:${selectedSkill}:${selectedExperience}`,
    async () => {
      const { data: rows, error: queryError } = await supabase.rpc('discover_profiles', {
        p_search: deferredSearch || null,
        p_city_only: filter === 'same-city',
        p_goal: filter === 'goal-match' ? goalMatch : null,
        p_skill: selectedSkill || null,
        p_experience_level: selectedExperience || null,
      });
      if (queryError) throw queryError;
      return (rows ?? []) as Profile[];
    },
    { revalidateOnFocus: true },
  );
  const profiles = data ?? [];

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.topBar}>
          <View style={styles.brandRow}>
            <View style={styles.brandMark}><Text style={styles.brandMarkText}>M</Text></View>
            <Text style={styles.brandName}>MeetBudy</Text>
          </View>
          <Pressable accessibilityRole="button" onPress={onEditProfile} style={styles.editButton}>
            <Text style={styles.editButtonText}>My dev card</Text>
          </Pressable>
        </View>

        <View style={styles.headingBlock}>
          <Text style={styles.eyebrow}>YOUR NEXT COLLABORATION STARTS HERE</Text>
          <Text style={styles.title}>Meet your people.</Text>
          <Text style={styles.subtitle}>Find developers to build, learn, and grow with.</Text>
        </View>

        <View style={styles.searchBox}>
          <Text style={styles.searchIcon} accessibilityElementsHidden>⌕</Text>
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search name, @username, or skill"
            placeholderTextColor={palette.faint}
            style={styles.searchInput}
            accessibilityLabel="Search developers"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
          />
          {search ? <Pressable accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => setSearch('')} style={styles.clearButton}><Text style={styles.clearText}>×</Text></Pressable> : null}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
          {filterOptions.map((option) => (
            <Pressable key={option.value} accessibilityRole="button" accessibilityState={{ selected: filter === option.value }} onPress={() => setFilter(option.value)} style={[styles.filterChip, filter === option.value && styles.filterChipActive]}>
              <Text style={[styles.filterLabel, filter === option.value && styles.filterLabelActive]}>{option.label}</Text>
            </Pressable>
          ))}
        </ScrollView>

        <Text style={styles.filterSectionLabel}>STACK</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtersCompact}>
          <FilterChip label="Any stack" selected={!selectedSkill} onPress={() => setSelectedSkill('')} />
          {profile.skills.map((skill) => <FilterChip key={skill} label={skill} selected={selectedSkill === skill} onPress={() => setSelectedSkill(selectedSkill === skill ? '' : skill)} />)}
        </ScrollView>

        <Text style={styles.filterSectionLabel}>EXPERIENCE</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtersCompact}>
          {experienceOptions.map((option) => <FilterChip key={option.value || 'any'} label={option.label} selected={selectedExperience === option.value} onPress={() => setSelectedExperience(option.value)} />)}
        </ScrollView>

        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>{search ? 'Search results' : filter === 'same-city' ? `Developers in ${profile.city}` : filter === 'goal-match' ? 'People with matching goals' : 'Suggested for you'}</Text>
            <Text style={styles.sectionMeta}>{isLoading ? 'Finding your people…' : `${profiles.length} ${profiles.length === 1 ? 'developer' : 'developers'}`}</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Refresh suggestions" onPress={() => void mutate()} style={styles.refreshButton}>
            <Text style={styles.refreshLabel}>Refresh</Text>
          </Pressable>
        </View>

        {isLoading ? (
          <View style={styles.stateCard}><ActivityIndicator color={palette.accent} /><Text style={styles.stateText}>Finding developers to match your interests…</Text></View>
        ) : error ? (
          <View style={styles.stateCard}>
            <View style={styles.stateIcon}><Text style={styles.stateIconText}>!</Text></View>
            <Text style={styles.stateTitle}>Couldn’t load developers</Text>
            <Text style={styles.stateText}>{error.message.includes('profiles') || error.message.includes('schema cache') ? 'The discovery database migration is not ready yet. Apply the migrations in supabase/migrations, then refresh.' : error.message}</Text>
            <Pressable accessibilityRole="button" onPress={() => void mutate()} style={styles.retryButton}><Text style={styles.retryText}>Try again</Text></Pressable>
          </View>
        ) : profiles.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyArtwork}>
              <View style={styles.orbitOne} /><View style={styles.orbitTwo} />
              <View style={styles.emptyCore}><Text style={styles.emptyCoreText}>M</Text></View>
            </View>
            <Text style={styles.emptyTitle}>{search || selectedSkill || selectedExperience ? 'No matches yet' : filter === 'same-city' ? 'You’re the first one here' : 'Your community is growing'}</Text>
            <Text style={styles.emptyText}>{search || selectedSkill || selectedExperience ? 'Try a different search or clear one of the filters.' : filter === 'same-city' ? 'Invite a developer from your city to join you.' : 'As real developers join, their dev cards will show up here. No made-up profiles—just people building things.'}</Text>
            {search || selectedSkill || selectedExperience || filter !== 'for-you' ? (
              <Pressable accessibilityRole="button" onPress={() => { setSearch(''); setSelectedSkill(''); setSelectedExperience(''); setFilter('for-you'); }} style={styles.retryButton}>
                <Text style={styles.retryText}>Clear search & filters</Text>
              </Pressable>
            ) : null}
          </View>
        ) : (
          <View style={styles.cards}>
            {connectionError ? <Text accessibilityRole="alert" style={styles.connectionError}>{connectionError}</Text> : null}
            {profiles.map((candidate) => {
              const state = getConnectionState(
                userId,
                candidate.id,
                connections?.requests ?? [],
                (connections?.buddies ?? []).map((buddy) => buddy.user_a === userId ? buddy.user_b : buddy.user_a),
              );
              const connectionLabel = state === 'buddies' ? 'Buddies' : state === 'requested' ? 'Requested' : state === 'incoming' ? 'Accept request' : 'Send Buddy request';
              return <DeveloperCard key={candidate.id} candidate={candidate} currentProfile={profile} connectionLabel={connectionLabel} connectionBusy={connectionBusyId === candidate.id} onConnect={() => void connectWith(candidate)} />;
            })}
          </View>
        )}
        <View style={styles.footerNote}><Text style={styles.footerText}>City-level location only · Your exact location is never shared</Text></View>
      </ScrollView>
    </SafeAreaView>
  );
}

function FilterChip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress} style={[styles.filterChipSmall, selected && styles.filterChipSmallActive]}>
      <Text style={[styles.filterLabelSmall, selected && styles.filterLabelSmallActive]}>{label}</Text>
    </Pressable>
  );
}

function DeveloperCard({ candidate, currentProfile, connectionLabel, connectionBusy, onConnect }: { candidate: Profile; currentProfile: CurrentProfile; connectionLabel: string; connectionBusy: boolean; onConnect: () => void }) {
  const sharedSkills = candidate.skills.filter((skill) => currentProfile.skills.includes(skill));
  const isSameCity = candidate.city.toLowerCase() === currentProfile.city.toLowerCase() && candidate.country_code === currentProfile.country_code;

  return (
    <View style={styles.card}>
      <View style={styles.cardTop}>
        <Avatar profile={candidate} />
        <View style={styles.identity}>
          <Text style={styles.name} numberOfLines={1}>{candidate.full_name}</Text>
          <Text style={styles.username} numberOfLines={1}>@{candidate.username}</Text>
          <Text style={styles.headline} numberOfLines={2}>{candidate.headline}</Text>
        </View>
        {isSameCity ? <View style={styles.cityBadge}><Text style={styles.cityBadgeText}>Nearby</Text></View> : null}
      </View>

      <View style={styles.metaRow}>
        <Text style={styles.metaText}>{candidate.city}, {candidate.country_code}</Text>
        <View style={styles.metaDot} />
        <Text style={styles.metaText}>{formatExperience(candidate.experience_level)}</Text>
      </View>

      {candidate.currently_building ? (
        <View style={styles.buildingBox}>
          <Text style={styles.buildingLabel}>BUILDING</Text>
          <Text style={styles.buildingText} numberOfLines={2}>{candidate.currently_building}</Text>
        </View>
      ) : null}

      <View style={styles.tagRow}>
        {candidate.skills.slice(0, 4).map((skill) => <View key={skill} style={[styles.tag, sharedSkills.includes(skill) && styles.tagShared]}><Text style={[styles.tagText, sharedSkills.includes(skill) && styles.tagTextShared]}>{skill}</Text></View>)}
      </View>

      <View style={styles.cardBottom}>
        <Text style={styles.goalsText} numberOfLines={1}>Open to {candidate.looking_for.slice(0, 2).join(' · ')}</Text>
        {sharedSkills.length ? <Text style={styles.sharedText}>{sharedSkills.length} shared {sharedSkills.length === 1 ? 'skill' : 'skills'}</Text> : null}
      </View>
      <Pressable accessibilityRole="button" disabled={connectionBusy || connectionLabel === 'Buddies' || connectionLabel === 'Requested'} onPress={onConnect} style={[styles.connectButton, (connectionBusy || connectionLabel === 'Buddies' || connectionLabel === 'Requested') && styles.connectButtonQuiet]}>
        {connectionBusy ? <ActivityIndicator color={palette.accent} /> : <Text style={[styles.connectButtonLabel, (connectionLabel === 'Buddies' || connectionLabel === 'Requested') && styles.connectButtonLabelQuiet]}>{connectionLabel}</Text>}
      </Pressable>
    </View>
  );
}

function Avatar({ profile }: { profile: Profile }) {
  if (profile.avatar_url) {
    return <Image source={{ uri: profile.avatar_url }} accessibilityLabel={`${profile.full_name}’s profile photo`} style={styles.avatar} />;
  }
  const initials = profile.full_name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('');
  return <View accessibilityLabel={`${profile.full_name} profile initials`} style={styles.avatarPlaceholder}><Text style={styles.avatarInitials}>{initials || 'D'}</Text></View>;
}

function formatExperience(value: string) {
  return value === 'mid' ? 'Mid-level' : `${value.charAt(0).toUpperCase()}${value.slice(1)}`;
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: palette.background },
  content: { paddingHorizontal: 20, paddingTop: 9, paddingBottom: 36 },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  brandMark: { width: 34, height: 34, borderRadius: 12, backgroundColor: palette.accent, alignItems: 'center', justifyContent: 'center' },
  brandMarkText: { color: palette.surface, fontSize: 18, fontWeight: '900' },
  brandName: { color: palette.ink, fontSize: 16, fontWeight: '800', letterSpacing: -0.3 },
  editButton: { minHeight: 44, paddingHorizontal: 13, justifyContent: 'center', borderRadius: 14, backgroundColor: palette.accentSoft },
  editButtonText: { color: palette.accent, fontSize: 12, fontWeight: '800' },
  headingBlock: { gap: 7, marginTop: 28, marginBottom: 18 },
  eyebrow: { color: palette.accent, fontSize: 9, fontWeight: '800', letterSpacing: 1.15 },
  title: { color: palette.ink, fontSize: 31, lineHeight: 37, fontWeight: '800', letterSpacing: -1 },
  subtitle: { color: palette.muted, fontSize: 14, lineHeight: 20 },
  searchBox: { minHeight: 52, flexDirection: 'row', alignItems: 'center', paddingLeft: 14, paddingRight: 8, borderRadius: 15, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface },
  searchIcon: { color: palette.muted, fontSize: 25, lineHeight: 29, marginRight: 9 },
  searchInput: { flex: 1, minHeight: 48, paddingVertical: 0, color: palette.ink, fontSize: 16 },
  clearButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  clearText: { color: palette.muted, fontSize: 25, lineHeight: 28 },
  filters: { gap: 9, paddingVertical: 15 },
  filtersCompact: { gap: 8, paddingTop: 8, paddingBottom: 13 },
  filterSectionLabel: { color: palette.faint, fontSize: 9, fontWeight: '800', letterSpacing: 1, marginTop: 2 },
  filterChipSmall: { minHeight: 44, paddingHorizontal: 12, justifyContent: 'center', borderRadius: 18, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface },
  filterChipSmallActive: { backgroundColor: palette.accentSoft, borderColor: palette.accent },
  filterLabelSmall: { color: palette.muted, fontSize: 11, fontWeight: '700' },
  filterLabelSmallActive: { color: palette.accent },
  filterChip: { minHeight: 44, paddingHorizontal: 15, justifyContent: 'center', borderRadius: 20, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface },
  filterChipActive: { backgroundColor: palette.ink, borderColor: palette.ink },
  filterLabel: { color: palette.muted, fontSize: 12, fontWeight: '700' },
  filterLabelActive: { color: palette.surface },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 1, marginBottom: 13 },
  sectionTitle: { color: palette.ink, fontSize: 17, fontWeight: '800', letterSpacing: -0.3 },
  sectionMeta: { color: palette.faint, fontSize: 12, marginTop: 3 },
  refreshButton: { minHeight: 44, paddingHorizontal: 10, justifyContent: 'center' },
  refreshLabel: { color: palette.accent, fontSize: 12, fontWeight: '800' },
  cards: { gap: 12 },
  card: { padding: 15, borderRadius: 18, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  avatar: { width: 56, height: 56, borderRadius: 18, backgroundColor: palette.accentSoft },
  avatarPlaceholder: { width: 56, height: 56, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.accentSoft },
  avatarInitials: { color: palette.accent, fontSize: 18, fontWeight: '800' },
  identity: { flex: 1, minWidth: 0, gap: 2 },
  name: { color: palette.ink, fontSize: 15, fontWeight: '800' },
  username: { color: palette.accent, fontSize: 12, fontWeight: '700' },
  headline: { color: palette.muted, fontSize: 12, lineHeight: 17, marginTop: 2 },
  cityBadge: { paddingHorizontal: 8, paddingVertical: 5, borderRadius: 10, backgroundColor: palette.accentSoft },
  cityBadgeText: { color: palette.accent, fontSize: 10, fontWeight: '800' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 14 },
  metaText: { color: palette.muted, fontSize: 11, fontWeight: '600' },
  metaDot: { width: 3, height: 3, borderRadius: 2, backgroundColor: palette.faint },
  buildingBox: { padding: 11, marginTop: 12, borderRadius: 12, backgroundColor: palette.background },
  buildingLabel: { color: palette.faint, fontSize: 9, fontWeight: '800', letterSpacing: 1 },
  buildingText: { color: palette.ink, fontSize: 12, lineHeight: 17, marginTop: 4 },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 13 },
  tag: { paddingHorizontal: 9, paddingVertical: 5, borderRadius: 9, backgroundColor: palette.background },
  tagShared: { backgroundColor: palette.accentSoft },
  tagText: { color: palette.muted, fontSize: 10, fontWeight: '700' },
  tagTextShared: { color: palette.accent },
  cardBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 13, paddingTop: 11, borderTopWidth: 1, borderTopColor: palette.border },
  goalsText: { flex: 1, color: palette.muted, fontSize: 11 },
  sharedText: { color: palette.accent, fontSize: 10, fontWeight: '800' },
  connectButton: { minHeight: 46, alignItems: 'center', justifyContent: 'center', marginTop: 12, borderRadius: 13, backgroundColor: palette.accent },
  connectButtonQuiet: { backgroundColor: palette.accentSoft },
  connectButtonLabel: { color: palette.surface, fontSize: 12, fontWeight: '800' },
  connectButtonLabelQuiet: { color: palette.accent },
  connectionError: { color: palette.error, fontSize: 12, marginBottom: 8 },
  stateCard: { minHeight: 190, padding: 22, alignItems: 'center', justifyContent: 'center', gap: 12, borderRadius: 18, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface },
  stateIcon: { width: 35, height: 35, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: palette.accentSoft },
  stateIconText: { color: palette.accent, fontSize: 18, fontWeight: '800' },
  stateTitle: { color: palette.ink, fontSize: 16, fontWeight: '800' },
  stateText: { maxWidth: 275, color: palette.muted, fontSize: 13, lineHeight: 19, textAlign: 'center' },
  retryButton: { minHeight: 44, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: palette.accent },
  retryText: { color: palette.surface, fontSize: 13, fontWeight: '800' },
  emptyCard: { alignItems: 'center', paddingHorizontal: 22, paddingTop: 24, paddingBottom: 25, borderRadius: 18, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface },
  emptyArtwork: { width: 122, height: 112, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  orbitOne: { position: 'absolute', width: 93, height: 93, borderRadius: 47, borderWidth: 1, borderColor: palette.border, transform: [{ rotate: '-28deg' }] },
  orbitTwo: { position: 'absolute', width: 62, height: 108, borderRadius: 32, borderWidth: 1, borderColor: palette.accentSoft, transform: [{ rotate: '36deg' }] },
  emptyCore: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 16, backgroundColor: palette.accent },
  emptyCoreText: { color: palette.surface, fontSize: 23, fontWeight: '900' },
  emptyTitle: { color: palette.ink, fontSize: 17, fontWeight: '800', textAlign: 'center' },
  emptyText: { maxWidth: 280, color: palette.muted, fontSize: 13, lineHeight: 19, textAlign: 'center', marginTop: 8 },
  footerNote: { alignItems: 'center', marginTop: 20 },
  footerText: { color: palette.faint, fontSize: 10, textAlign: 'center' },
});
