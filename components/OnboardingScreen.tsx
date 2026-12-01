import { useState } from 'react';
import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { SupabaseClient } from '@supabase/supabase-js';

import { palette } from '@/constants/palette';

type Experience = 'student' | 'junior' | 'mid' | 'senior' | 'lead';
type Goal = 'collaborator' | 'mentor' | 'mentee' | 'co-founder' | 'study buddy' | 'job' | 'just networking';

type ProfileDraft = {
  username?: string | null;
  full_name?: string | null;
  headline?: string | null;
  bio?: string | null;
  experience_level?: Experience | null;
  skills?: string[] | null;
  looking_for?: Goal[] | null;
  city?: string | null;
  country_code?: string | null;
  github_username?: string | null;
  currently_building?: string | null;
};

const skillOptions = ['React Native', 'TypeScript', 'JavaScript', 'Python', 'Node.js', 'PostgreSQL', 'Figma', 'AI / ML', 'DevOps', 'Go'];
const experienceOptions: { label: string; value: Experience }[] = [
  { label: 'Student', value: 'student' },
  { label: 'Junior', value: 'junior' },
  { label: 'Mid-level', value: 'mid' },
  { label: 'Senior', value: 'senior' },
  { label: 'Lead', value: 'lead' },
];
const goalOptions: { label: string; value: Goal }[] = [
  { label: 'Collaborator', value: 'collaborator' },
  { label: 'Mentor', value: 'mentor' },
  { label: 'Mentee', value: 'mentee' },
  { label: 'Co-founder', value: 'co-founder' },
  { label: 'Study buddy', value: 'study buddy' },
  { label: 'New role', value: 'job' },
  { label: 'Networking', value: 'just networking' },
];

export function OnboardingScreen({
  userId,
  initialProfile,
  displayName,
  supabase,
  onSaved,
}: {
  userId: string;
  initialProfile: ProfileDraft | null;
  displayName: string;
  supabase: SupabaseClient;
  onSaved: () => Promise<unknown>;
}) {
  const [step, setStep] = useState(0);
  const [fullName, setFullName] = useState(initialProfile?.full_name ?? displayName);
  const [username, setUsername] = useState(initialProfile?.username ?? '');
  const [headline, setHeadline] = useState(initialProfile?.headline ?? '');
  const [bio, setBio] = useState(initialProfile?.bio ?? '');
  const [experience, setExperience] = useState<Experience | null>(initialProfile?.experience_level ?? null);
  const [skills, setSkills] = useState<string[]>(initialProfile?.skills ?? []);
  const [goals, setGoals] = useState<Goal[]>(initialProfile?.looking_for ?? []);
  const [city, setCity] = useState(initialProfile?.city ?? '');
  const [countryCode, setCountryCode] = useState(initialProfile?.country_code ?? 'ZA');
  const [github, setGithub] = useState(initialProfile?.github_username ?? '');
  const [building, setBuilding] = useState(initialProfile?.currently_building ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function toggleValue<T extends string>(values: T[], value: T, update: (next: T[]) => void) {
    update(values.includes(value) ? values.filter((item) => item !== value) : [...values, value]);
  }

  function continueStep() {
    setError('');
    const normalizedUsername = username.trim().replace(/^@/, '').toLowerCase();
    if (step === 0 && (!fullName.trim() || !/^[a-z0-9_]{3,30}$/.test(normalizedUsername) || !headline.trim())) {
      setError('Add your name, a username using 3–30 letters, numbers, or underscores, and a short headline.');
      return;
    }
    if (step === 1 && (!experience || skills.length === 0)) {
      setError('Choose your experience level and at least one part of your stack.');
      return;
    }
    setStep((current) => Math.min(current + 1, 2));
  }

  async function saveProfile() {
    setError('');
    if (goals.length === 0 || !city.trim() || countryCode.trim().length !== 2) {
      setError('Choose at least one goal and add your city and 2-letter country code.');
      return;
    }

    setSaving(true);
    try {
      const { error: saveError } = await supabase.from('profiles').upsert(
        {
          id: userId,
          username: username.trim().replace(/^@/, '').toLowerCase(),
          full_name: fullName.trim(),
          headline: headline.trim(),
          bio: bio.trim() || null,
          experience_level: experience,
          skills,
          looking_for: goals,
          city: city.trim(),
          country_code: countryCode.trim().toUpperCase(),
          github_username: github.trim().replace(/^@/, '') || null,
          currently_building: building.trim() || null,
          onboarding_complete: true,
        },
        { onConflict: 'id' },
      );

      if (saveError) {
        setError(saveError.message);
        return;
      }

      await onSaved();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Your developer card could not be saved. Try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <View style={styles.brandRow}>
              <View style={styles.brandMark}><Text style={styles.brandMarkText}>M</Text></View>
              <Text style={styles.brandName}>MeetBudy</Text>
            </View>
            <Text style={styles.stepLabel}>STEP {step + 1} OF 3</Text>
          </View>

          <View style={styles.progressTrack} accessibilityLabel={`Step ${step + 1} of 3`}>
            {[0, 1, 2].map((item) => <View key={item} style={[styles.progressSegment, item <= step && styles.progressActive]} />)}
          </View>

          <View style={styles.intro}>
            <Text style={styles.eyebrow}>YOUR DEVELOPER CARD</Text>
            <Text style={styles.title}>{step === 0 ? 'Let’s make your intro.' : step === 1 ? 'What do you build with?' : 'Who do you want to meet?'}</Text>
            <Text style={styles.subtitle}>{step === 0 ? 'A clear profile helps the right people find you.' : step === 1 ? 'Choose the skills you use and where you are in your journey.' : 'We’ll use your goals and city to make better introductions.'}</Text>
          </View>

          {step === 0 ? (
            <View style={styles.form}>
              <Field label="Your name"><TextInput value={fullName} onChangeText={setFullName} placeholder="Name people know you by" placeholderTextColor={palette.faint} style={styles.input} autoCapitalize="words" maxLength={80} /></Field>
              <Field label="Username"><TextInput value={username} onChangeText={(value) => setUsername(value.replace(/\s/g, '').replace(/^@/, ''))} placeholder="yourhandle" placeholderTextColor={palette.faint} style={styles.input} autoCapitalize="none" autoCorrect={false} maxLength={30} /></Field>
              <Field label="Headline"><TextInput value={headline} onChangeText={setHeadline} placeholder="e.g. Junior React Native developer" placeholderTextColor={palette.faint} style={styles.input} maxLength={90} /></Field>
              <Field label="About you · optional"><TextInput value={bio} onChangeText={setBio} placeholder="A little about what you enjoy building" placeholderTextColor={palette.faint} style={[styles.input, styles.multiline]} multiline maxLength={240} /></Field>
            </View>
          ) : null}

          {step === 1 ? (
            <View style={styles.form}>
              <Text style={styles.label}>Experience level</Text>
              <View style={styles.optionWrap}>{experienceOptions.map((option) => <Choice key={option.value} label={option.label} selected={experience === option.value} onPress={() => setExperience(option.value)} />)}</View>
              <Text style={styles.label}>Your stack <Text style={styles.labelHint}>Choose all that fit</Text></Text>
              <View style={styles.optionWrap}>{skillOptions.map((skill) => <Choice key={skill} label={skill} selected={skills.includes(skill)} onPress={() => toggleValue(skills, skill, setSkills)} />)}</View>
            </View>
          ) : null}

          {step === 2 ? (
            <View style={styles.form}>
              <Text style={styles.label}>I’m looking for <Text style={styles.labelHint}>Choose all that fit</Text></Text>
              <View style={styles.optionWrap}>{goalOptions.map((goal) => <Choice key={goal.value} label={goal.label} selected={goals.includes(goal.value)} onPress={() => toggleValue(goals, goal.value, setGoals)} />)}</View>
              <View style={styles.rowFields}>
                <Field label="City"><TextInput value={city} onChangeText={setCity} placeholder="Pretoria" placeholderTextColor={palette.faint} style={styles.input} autoCapitalize="words" maxLength={80} /></Field>
                <Field label="Country code"><TextInput value={countryCode} onChangeText={(value) => setCountryCode(value.slice(0, 2))} placeholder="ZA" placeholderTextColor={palette.faint} style={styles.input} autoCapitalize="characters" maxLength={2} /></Field>
              </View>
              <Field label="GitHub username · optional"><TextInput value={github} onChangeText={setGithub} placeholder="yourhandle" placeholderTextColor={palette.faint} style={styles.input} autoCapitalize="none" autoCorrect={false} maxLength={39} /></Field>
              <Field label="Currently building · optional"><TextInput value={building} onChangeText={setBuilding} placeholder="A side project, tool, or idea" placeholderTextColor={palette.faint} style={styles.input} maxLength={120} /></Field>
            </View>
          ) : null}

          {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}

          <View style={styles.actions}>
            {step > 0 ? <Pressable onPress={() => { setError(''); setStep((current) => current - 1); }} style={styles.backButton}><Text style={styles.backLabel}>Back</Text></Pressable> : null}
            {step < 2 ? (
              <Pressable accessibilityRole="button" onPress={continueStep} style={styles.primaryButton}>
                <Text style={styles.primaryLabel}>Continue</Text>
              </Pressable>
            ) : (
              <Pressable accessibilityRole="button" disabled={saving} onPress={saveProfile} style={[styles.primaryButton, saving && styles.disabledButton]}>
                {saving ? <ActivityIndicator color={palette.surface} /> : <Text style={styles.primaryLabel}>Finish my card</Text>}
              </Pressable>
            )}
          </View>
          <Text style={styles.privacyNote}>Your location is shown as city and country only.</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <View style={styles.field}><Text style={styles.label}>{label}</Text>{children}</View>;
}

function Choice({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress} style={[styles.choice, selected && styles.choiceSelected]}>
      <Text style={[styles.choiceLabel, selected && styles.choiceLabelSelected]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safeArea: { flex: 1, backgroundColor: palette.background },
  scrollContent: { flexGrow: 1, paddingHorizontal: 22, paddingTop: 10, paddingBottom: 28 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  brandMark: { width: 34, height: 34, borderRadius: 12, backgroundColor: palette.accent, alignItems: 'center', justifyContent: 'center' },
  brandMarkText: { color: palette.surface, fontSize: 18, fontWeight: '900' },
  brandName: { color: palette.ink, fontSize: 16, fontWeight: '800', letterSpacing: -0.3 },
  stepLabel: { color: palette.muted, fontSize: 11, letterSpacing: 1, fontWeight: '800' },
  progressTrack: { flexDirection: 'row', gap: 7, marginTop: 22 },
  progressSegment: { flex: 1, height: 4, borderRadius: 3, backgroundColor: palette.border },
  progressActive: { backgroundColor: palette.accent },
  intro: { gap: 8, marginTop: 27, marginBottom: 23 },
  eyebrow: { color: palette.accent, fontSize: 10, fontWeight: '800', letterSpacing: 1.3 },
  title: { color: palette.ink, fontSize: 30, lineHeight: 36, fontWeight: '800', letterSpacing: -0.9 },
  subtitle: { color: palette.muted, fontSize: 15, lineHeight: 22 },
  form: { gap: 17 },
  field: { flex: 1, gap: 7 },
  label: { color: palette.ink, fontSize: 13, fontWeight: '700' },
  labelHint: { color: palette.muted, fontSize: 12, fontWeight: '400' },
  input: { minHeight: 50, paddingHorizontal: 14, borderRadius: 13, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface, color: palette.ink, fontSize: 16 },
  multiline: { minHeight: 84, paddingTop: 13, textAlignVertical: 'top' },
  optionWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 9, marginTop: -8 },
  choice: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 22, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface },
  choiceSelected: { borderColor: palette.accent, backgroundColor: palette.accentSoft },
  choiceLabel: { color: palette.muted, fontSize: 13, fontWeight: '600' },
  choiceLabelSelected: { color: palette.accent, fontWeight: '800' },
  rowFields: { flexDirection: 'row', gap: 12 },
  error: { color: palette.error, fontSize: 13, lineHeight: 19, marginTop: 14 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 26 },
  backButton: { minHeight: 52, minWidth: 84, justifyContent: 'center', alignItems: 'center', borderRadius: 14, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface },
  backLabel: { color: palette.ink, fontSize: 14, fontWeight: '700' },
  primaryButton: { minHeight: 52, flex: 1, justifyContent: 'center', alignItems: 'center', borderRadius: 14, backgroundColor: palette.accent },
  disabledButton: { opacity: 0.65 },
  primaryLabel: { color: palette.surface, fontSize: 15, fontWeight: '800' },
  privacyNote: { color: palette.faint, fontSize: 12, textAlign: 'center', marginTop: 17 },
});
