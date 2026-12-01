import { useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { SupabaseClient } from '@supabase/supabase-js';
import useSWR from 'swr';

import { palette } from '@/constants/palette';

type RequestRow = { id: string; sender_id: string; receiver_id: string; note: string; status: 'pending' | 'accepted'; created_at: string };
type BuddyRow = { user_a: string; user_b: string };
type NetworkProfile = { id: string; username: string; full_name: string; avatar_url: string | null; headline: string };

export function NetworkScreen({ userId, supabase }: { userId: string; supabase: SupabaseClient }) {
  const [busyId, setBusyId] = useState('');
  const [actionError, setActionError] = useState('');
  const { data, error, isLoading, mutate } = useSWR(`network:${userId}`, async () => {
    const [requestResult, buddyResult] = await Promise.all([
      supabase.from('buddy_requests').select('id, sender_id, receiver_id, note, status, created_at').in('status', ['pending', 'accepted']).order('created_at', { ascending: false }),
      supabase.from('buddies').select('user_a, user_b'),
    ]);
    if (requestResult.error) throw requestResult.error;
    if (buddyResult.error) throw buddyResult.error;
    const requests = (requestResult.data ?? []) as RequestRow[];
    const buddies = (buddyResult.data ?? []) as BuddyRow[];
    const otherIds = new Set<string>();
    requests.filter((request) => request.status === 'pending').forEach((request) => otherIds.add(request.sender_id === userId ? request.receiver_id : request.sender_id));
    buddies.forEach((buddy) => otherIds.add(buddy.user_a === userId ? buddy.user_b : buddy.user_a));
    const ids = [...otherIds];
    const peopleResult = ids.length
      ? await supabase.from('profiles').select('id, username, full_name, avatar_url, headline').in('id', ids)
      : { data: [], error: null };
    if (peopleResult.error) throw peopleResult.error;
    return { requests, buddies, people: (peopleResult.data ?? []) as NetworkProfile[] };
  }, { revalidateOnFocus: true, shouldRetryOnError: false });

  async function updateRequest(request: RequestRow, status: 'accepted' | 'declined' | 'cancelled') {
    setBusyId(request.id);
    setActionError('');
    const { error: updateError } = await supabase.from('buddy_requests').update({ status, responded_at: new Date().toISOString() }).eq('id', request.id).eq('status', 'pending');
    if (updateError) setActionError(updateError.message);
    else await mutate();
    setBusyId('');
  }

  const profileById = new Map((data?.people ?? []).map((person) => [person.id, person]));
  const incoming = (data?.requests ?? []).filter((request) => request.status === 'pending' && request.receiver_id === userId);
  const outgoing = (data?.requests ?? []).filter((request) => request.status === 'pending' && request.sender_id === userId);
  const buddyIds = (data?.buddies ?? []).map((buddy) => buddy.user_a === userId ? buddy.user_b : buddy.user_a);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.heading}>
          <Text style={styles.eyebrow}>YOUR COMMUNITY</Text>
          <Text style={styles.title}>Buddies</Text>
          <Text style={styles.subtitle}>Build your circle with people who share your interests.</Text>
        </View>
        {isLoading ? <View style={styles.state}><ActivityIndicator color={palette.accent} /><Text style={styles.body}>Loading your network…</Text></View> : null}
        {error ? <View style={styles.state}><Text style={styles.sectionTitle}>Couldn’t load your network</Text><Text style={styles.body}>{error.message}</Text><Pressable accessibilityRole="button" onPress={() => void mutate()} style={styles.primaryButton}><Text style={styles.primaryText}>Try again</Text></Pressable></View> : null}
        {actionError ? <Text accessibilityRole="alert" style={styles.error}>{actionError}</Text> : null}

        <SectionTitle title="Requests for you" count={incoming.length} />
        {!isLoading && incoming.length === 0 ? <Text style={styles.emptyText}>No new requests. Keep discovering developers who inspire you.</Text> : null}
        {incoming.map((request) => {
          const person = profileById.get(request.sender_id);
          if (!person) return null;
          return <PersonRow key={request.id} person={person} detail={request.note || 'Would like to connect'} busy={busyId === request.id} primaryLabel="Accept" secondaryLabel="Decline" onPrimary={() => void updateRequest(request, 'accepted')} onSecondary={() => void updateRequest(request, 'declined')} />;
        })}

        <SectionTitle title="Sent requests" count={outgoing.length} />
        {!isLoading && outgoing.length === 0 ? <Text style={styles.emptyText}>Requests you send will appear here.</Text> : null}
        {outgoing.map((request) => {
          const person = profileById.get(request.receiver_id);
          if (!person) return null;
          return <PersonRow key={request.id} person={person} detail="Waiting for a reply" busy={busyId === request.id} secondaryLabel="Cancel" onSecondary={() => void updateRequest(request, 'cancelled')} />;
        })}

        <SectionTitle title="Your buddies" count={buddyIds.length} />
        {!isLoading && buddyIds.length === 0 ? <Text style={styles.emptyText}>Your accepted connections will show up here. Send a Buddy request from Discover to get started.</Text> : null}
        {buddyIds.map((id) => {
          const person = profileById.get(id);
          return person ? <PersonRow key={id} person={person} detail={`@${person.username}`} /> : null;
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

function SectionTitle({ title, count }: { title: string; count: number }) {
  return <View style={styles.sectionHeading}><Text style={styles.sectionTitle}>{title}</Text><Text style={styles.count}>{count}</Text></View>;
}

function PersonRow({ person, detail, busy, primaryLabel, secondaryLabel, onPrimary, onSecondary }: { person: NetworkProfile; detail: string; busy?: boolean; primaryLabel?: string; secondaryLabel?: string; onPrimary?: () => void; onSecondary?: () => void }) {
  return (
    <View style={styles.personCard}>
      {person.avatar_url ? <Image source={{ uri: person.avatar_url }} accessibilityLabel={`${person.full_name} profile photo`} style={styles.avatar} /> : <View style={styles.avatarFallback}><Text style={styles.initial}>{person.full_name.slice(0, 1).toUpperCase()}</Text></View>}
      <View style={styles.identity}><Text style={styles.name} numberOfLines={1}>{person.full_name}</Text><Text style={styles.handle} numberOfLines={1}>@{person.username} · {detail}</Text></View>
      {primaryLabel ? <Pressable accessibilityRole="button" disabled={busy} onPress={onPrimary} style={styles.primaryButton}>{busy ? <ActivityIndicator color={palette.surface} /> : <Text style={styles.primaryText}>{primaryLabel}</Text>}</Pressable> : null}
      {secondaryLabel ? <Pressable accessibilityRole="button" disabled={busy} onPress={onSecondary} style={styles.secondaryButton}><Text style={styles.secondaryText}>{secondaryLabel}</Text></Pressable> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: palette.background },
  content: { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 28 },
  heading: { gap: 7, marginBottom: 24 },
  eyebrow: { color: palette.accent, fontSize: 10, fontWeight: '800', letterSpacing: 1.2 },
  title: { color: palette.ink, fontSize: 30, fontWeight: '800', letterSpacing: -0.7 },
  subtitle: { color: palette.muted, fontSize: 14, lineHeight: 20 },
  sectionHeading: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12, marginBottom: 10 },
  sectionTitle: { color: palette.ink, fontSize: 16, fontWeight: '800' },
  count: { overflow: 'hidden', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, color: palette.accent, backgroundColor: palette.accentSoft, fontSize: 11, fontWeight: '800' },
  personCard: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, marginBottom: 8, borderWidth: 1, borderColor: palette.border, borderRadius: 16, backgroundColor: palette.surface },
  avatar: { width: 44, height: 44, borderRadius: 15, backgroundColor: palette.accentSoft },
  avatarFallback: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 15, backgroundColor: palette.accentSoft },
  initial: { color: palette.accent, fontSize: 17, fontWeight: '800' },
  identity: { flex: 1, minWidth: 0, gap: 3 },
  name: { color: palette.ink, fontSize: 13, fontWeight: '800' },
  handle: { color: palette.muted, fontSize: 11 },
  primaryButton: { minHeight: 42, minWidth: 58, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, borderRadius: 12, backgroundColor: palette.accent },
  primaryText: { color: palette.surface, fontSize: 11, fontWeight: '800' },
  secondaryButton: { minHeight: 42, justifyContent: 'center', paddingHorizontal: 9, borderRadius: 12, backgroundColor: palette.background },
  secondaryText: { color: palette.muted, fontSize: 11, fontWeight: '700' },
  emptyText: { padding: 15, marginBottom: 10, borderRadius: 14, backgroundColor: palette.surface, color: palette.muted, fontSize: 13, lineHeight: 19 },
  state: { alignItems: 'center', gap: 12, padding: 18, marginBottom: 12, borderRadius: 16, backgroundColor: palette.surface },
  body: { color: palette.muted, fontSize: 13, textAlign: 'center' },
  error: { color: palette.error, fontSize: 12, marginBottom: 12 },
});
