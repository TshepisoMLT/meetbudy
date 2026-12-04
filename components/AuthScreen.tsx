import { useSignIn, useSignUp } from '@clerk/expo/legacy';
import { useState } from 'react';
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

import { palette } from '@/constants/palette';

type AuthMode = 'sign-in' | 'sign-up';

type ClerkError = {
  errors?: Array<{ longMessage?: string; message?: string }>;
  message?: string;
};

function errorMessage(error: unknown) {
  const clerkError = error as ClerkError;
  return (
    clerkError.errors?.[0]?.longMessage ??
    clerkError.errors?.[0]?.message ??
    clerkError.message ??
    'Something went wrong. Please try again.'
  );
}

export function AuthScreen() {
  const { signIn, isLoaded: signInLoaded, setActive: setSignInActive } = useSignIn();
  const { signUp, isLoaded: signUpLoaded, setActive: setSignUpActive } = useSignUp();
  const [mode, setMode] = useState<AuthMode>('sign-up');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [needsVerification, setNeedsVerification] = useState(false);
  const [resetStep, setResetStep] = useState<'request' | 'verify' | null>(null);
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const isLoaded = signInLoaded && signUpLoaded;

  async function sendResetCode() {
    if (!signInLoaded || !signIn || busy || !email.trim()) return;
    setBusy(true);
    setError('');
    try {
      await signIn.create({ strategy: 'reset_password_email_code', identifier: email.trim() });
      setResetStep('verify');
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  async function completeReset() {
    if (!signInLoaded || !signIn || busy || !resetCode.trim() || newPassword.length === 0) return;
    setBusy(true);
    setError('');
    try {
      const result = await signIn.attemptFirstFactor({
        strategy: 'reset_password_email_code',
        code: resetCode.trim(),
        password: newPassword,
      });
      if (result.status === 'complete' && result.createdSessionId) {
        await setSignInActive({ session: result.createdSessionId });
      } else {
        setError('Password reset needs another step. Please try again.');
      }
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  function exitReset() {
    setResetStep(null);
    setResetCode('');
    setNewPassword('');
    setError('');
  }

  const heading = resetStep
    ? 'Reset your password'
    : needsVerification
      ? 'Check your inbox'
      : mode === 'sign-up'
        ? 'Find your people in tech.'
        : 'Welcome back.';

  const subheading =
    resetStep === 'request'
      ? 'Enter your account email and we will send you a reset code.'
      : resetStep === 'verify'
        ? `Enter the code we sent to ${email.trim()} and choose a new password.`
        : needsVerification
          ? `Enter the verification code we sent to ${email.trim()}.`
          : mode === 'sign-up'
            ? 'Meet collaborators, mentors, co-founders and dev friends.'
            : 'Sign in to pick up where you left off.';

  async function submitCredentials() {
    if (!isLoaded || busy) return;
    setBusy(true);
    setError('');

    try {
      if (mode === 'sign-up') {
        const result = await signUp.create({
          emailAddress: email.trim(),
          password,
        });

        if (result.status === 'complete' && result.createdSessionId) {
          await setSignUpActive({ session: result.createdSessionId });
          return;
        }

        await signUp.prepareEmailAddressVerification({ strategy: 'email_code' });
        setNeedsVerification(true);
      } else {
        const result = await signIn.create({
          identifier: email.trim(),
          password,
        });

        if (result.status === 'complete' && result.createdSessionId) {
          await setSignInActive({ session: result.createdSessionId });
          return;
        }

        setError('This account needs another verification step. Contact support to finish signing in.');
      }
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  async function verifyEmail() {
    if (!signUpLoaded || !signUp || !setSignUpActive || busy || verificationCode.trim().length === 0) return;
    setBusy(true);
    setError('');

    try {
      const result = await signUp.attemptEmailAddressVerification({ code: verificationCode.trim() });
      if (result.status === 'complete' && result.createdSessionId) {
        await setSignUpActive({ session: result.createdSessionId });
      } else {
        setError('That code did not finish verification. Check the code and try again.');
      }
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  async function resendCode() {
    if (!signUpLoaded || !signUp) return;
    setBusy(true);
    setError('');
    try {
      await signUp.prepareEmailAddressVerification({ strategy: 'email_code' });
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  function switchMode(nextMode: AuthMode) {
    setMode(nextMode);
    setNeedsVerification(false);
    setVerificationCode('');
    setError('');
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.brandRow}>
            <View style={styles.brandMark}>
              <Text style={styles.brandMarkText}>M</Text>
            </View>
            <Text style={styles.brandName}>MeetBudy</Text>
          </View>

          <View style={styles.intro}>
            <Text style={styles.eyebrow}>GOOD PEOPLE BUILD TOGETHER</Text>
            <Text style={styles.title}>{heading}</Text>
            <Text style={styles.subtitle}>{subheading}</Text>
          </View>

          <View style={styles.form}>
            {resetStep === 'request' ? (
              <>
                <Text style={styles.label}>Email</Text>
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  style={styles.input}
                  placeholder="you@example.com"
                  placeholderTextColor={palette.faint}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                  textContentType="emailAddress"
                  returnKeyType="send"
                  onSubmitEditing={sendResetCode}
                />
                {error ? <Text style={styles.error}>{error}</Text> : null}
                <ActionButton
                  title="Send reset code"
                  busy={busy}
                  disabled={!isLoaded || !email.trim()}
                  onPress={sendResetCode}
                />
                <Pressable disabled={busy} onPress={exitReset} style={styles.textButton}>
                  <Text style={styles.textButtonLabel}>Back to sign in</Text>
                </Pressable>
              </>
            ) : resetStep === 'verify' ? (
              <>
                <Text style={styles.label}>Reset code</Text>
                <TextInput
                  value={resetCode}
                  onChangeText={setResetCode}
                  style={styles.input}
                  placeholder="Enter code"
                  placeholderTextColor={palette.faint}
                  keyboardType="number-pad"
                  autoComplete="one-time-code"
                  textContentType="oneTimeCode"
                  returnKeyType="next"
                />
                <Text style={styles.label}>New password</Text>
                <TextInput
                  value={newPassword}
                  onChangeText={setNewPassword}
                  style={styles.input}
                  placeholder="At least 8 characters"
                  placeholderTextColor={palette.faint}
                  secureTextEntry
                  autoCapitalize="none"
                  autoComplete="new-password"
                  textContentType="newPassword"
                  returnKeyType="done"
                  onSubmitEditing={completeReset}
                />
                {error ? <Text style={styles.error}>{error}</Text> : null}
                <ActionButton
                  title="Set new password"
                  busy={busy}
                  disabled={!isLoaded || !resetCode.trim() || newPassword.length === 0}
                  onPress={completeReset}
                />
                <Pressable disabled={busy} onPress={sendResetCode} style={styles.textButton}>
                  <Text style={styles.textButtonLabel}>Send a new code</Text>
                </Pressable>
                <Pressable disabled={busy} onPress={exitReset} style={styles.textButton}>
                  <Text style={styles.textButtonLabel}>Back to sign in</Text>
                </Pressable>
              </>
            ) : needsVerification ? (
              <>
                <Text style={styles.label}>Email verification code</Text>
                <TextInput
                  value={verificationCode}
                  onChangeText={setVerificationCode}
                  style={styles.input}
                  placeholder="Enter code"
                  placeholderTextColor={palette.faint}
                  keyboardType="number-pad"
                  autoComplete="one-time-code"
                  textContentType="oneTimeCode"
                  returnKeyType="done"
                  onSubmitEditing={verifyEmail}
                />
                {error ? <Text style={styles.error}>{error}</Text> : null}
                <ActionButton
                  title="Verify email"
                  busy={busy}
                  disabled={!isLoaded || verificationCode.trim().length === 0}
                  onPress={verifyEmail}
                />
                <Pressable disabled={busy} onPress={resendCode} style={styles.textButton}>
                  <Text style={styles.textButtonLabel}>Send a new code</Text>
                </Pressable>
                <Pressable
                  disabled={busy}
                  onPress={() => setNeedsVerification(false)}
                  style={styles.textButton}
                >
                  <Text style={styles.textButtonLabel}>Back to sign up</Text>
                </Pressable>
              </>
            ) : (
              <>
                <Text style={styles.label}>Email</Text>
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  style={styles.input}
                  placeholder="you@example.com"
                  placeholderTextColor={palette.faint}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                  textContentType="emailAddress"
                  returnKeyType="next"
                />

                <Text style={styles.label}>Password</Text>
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  style={styles.input}
                  placeholder="At least 8 characters"
                  placeholderTextColor={palette.faint}
                  secureTextEntry
                  autoCapitalize="none"
                  autoComplete={mode === 'sign-up' ? 'new-password' : 'current-password'}
                  textContentType={mode === 'sign-up' ? 'newPassword' : 'password'}
                  returnKeyType="done"
                  onSubmitEditing={submitCredentials}
                />

                {error ? <Text style={styles.error}>{error}</Text> : null}

                <ActionButton
                  title={mode === 'sign-up' ? 'Create account' : 'Sign in'}
                  busy={busy}
                  disabled={!isLoaded || !email.trim() || password.length === 0}
                  onPress={submitCredentials}
                />

                {mode === 'sign-in' ? (
                  <Pressable
                    disabled={busy}
                    onPress={() => {
                      setError('');
                      setResetStep('request');
                    }}
                    style={styles.textButton}
                  >
                    <Text style={styles.textButtonLabel}>Forgot password?</Text>
                  </Pressable>
                ) : null}

                <View style={styles.switchRow}>
                  <Text style={styles.switchPrompt}>
                    {mode === 'sign-up' ? 'Already have an account?' : 'New to MeetBudy?'}
                  </Text>
                  <Pressable
                    disabled={busy}
                    onPress={() => switchMode(mode === 'sign-up' ? 'sign-in' : 'sign-up')}
                    hitSlop={8}
                  >
                    <Text style={styles.switchAction}>
                      {mode === 'sign-up' ? 'Sign in' : 'Create account'}
                    </Text>
                  </Pressable>
                </View>
              </>
            )}
          </View>

          <Text style={styles.footer}>A friendly place for the people who make things.</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function ActionButton({
  title,
  busy,
  disabled,
  onPress,
}: {
  title: string;
  busy: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || busy}
      style={({ pressed }) => [
        styles.actionButton,
        (disabled || busy) && styles.actionButtonDisabled,
        pressed && !disabled && styles.actionButtonPressed,
      ]}
    >
      {busy ? (
        <ActivityIndicator color={palette.surface} />
      ) : (
        <Text style={styles.actionButtonText}>{title}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safeArea: { flex: 1, backgroundColor: palette.background },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 26,
    paddingTop: 24,
    paddingBottom: 30,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 44 },
  brandMark: {
    height: 38,
    width: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 13,
    backgroundColor: palette.accent,
  },
  brandMarkText: { color: palette.surface, fontSize: 20, fontWeight: '900' },
  brandName: { color: palette.ink, fontSize: 18, fontWeight: '800', letterSpacing: -0.4 },
  intro: { gap: 10, marginBottom: 30 },
  eyebrow: { color: palette.accent, fontSize: 11, fontWeight: '800', letterSpacing: 1.3 },
  title: { color: palette.ink, fontSize: 35, lineHeight: 41, fontWeight: '800', letterSpacing: -1.1 },
  subtitle: { maxWidth: 350, color: palette.muted, fontSize: 16, lineHeight: 24 },
  form: {
    gap: 11,
    padding: 20,
    borderRadius: 22,
    backgroundColor: palette.surface,
    shadowColor: '#22264A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 18,
    elevation: 3,
  },
  label: { marginTop: 3, color: palette.ink, fontSize: 13, fontWeight: '700' },
  input: {
    height: 52,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: palette.border,
    color: palette.ink,
    backgroundColor: palette.surface,
    fontSize: 15,
  },
  error: { color: palette.error, fontSize: 13, lineHeight: 19 },
  actionButton: {
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 5,
    borderRadius: 13,
    backgroundColor: palette.accent,
  },
  actionButtonDisabled: { opacity: 0.52 },
  actionButtonPressed: { backgroundColor: palette.accentDark, transform: [{ scale: 0.99 }] },
  actionButtonText: { color: palette.surface, fontSize: 15, fontWeight: '800' },
  switchRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 5, marginTop: 8 },
  switchPrompt: { color: palette.muted, fontSize: 13 },
  switchAction: { color: palette.accent, fontSize: 13, fontWeight: '800' },
  textButton: { alignItems: 'center', paddingVertical: 6 },
  textButtonLabel: { color: palette.accent, fontSize: 13, fontWeight: '700' },
  footer: { marginTop: 26, color: palette.faint, textAlign: 'center', fontSize: 12 },
});
