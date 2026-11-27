import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText, AlertBox, Button, TextField } from '../../components/ui';
import { Icon } from '../../components/icons';
import { useDocumentTitle } from '../../hooks/useAsync';
import { useRouter } from '../../navigation/Router';
import { useAuth } from '../../state/AuthContext';
import { useFeedback } from '../../state/FeedbackContext';
import { colors, radius, spacing } from '../../theme';
import { AuthShell } from './AuthShell';

export function LoginScreen() {
  useDocumentTitle('Sign in');
  const { login, busy } = useAuth();
  const router = useRouter();
  const { toast } = useFeedback();
  const justVerified = router.route.params.verified === '1';
  const [email, setEmail] = useState(() => router.route.params.email ?? '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const submit = async () => {
    setError(null);
    const nextErrors: Record<string, string> = {};
    if (!email.trim()) nextErrors.email = 'Enter your email address.';
    if (!password) nextErrors.password = 'Enter your password.';
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    try {
      const user = await login(email, password);
      toast(`Welcome back, ${user.firstName}.`, 'success');
      if (router.canGoBack) router.goBack();
      else router.reset('home');
    } catch (err: any) {
      setError(err?.message ?? 'Unable to sign in.');
    }
  };

  const passwordToggle = (
    <Pressable
      onPress={() => setShowPassword(value => !value)}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
      style={({ pressed }) => [styles.eyeButton, pressed && { opacity: 0.6 }]}
    >
      <Icon name={showPassword ? 'eye-off' : 'eye'} size={18} color={colors.muted} />
    </Pressable>
  );

  return (
    <AuthShell
      icon="user"
      title="Welcome back"
      subtitle={`Sign in to follow orders, save addresses and keep your wishlist in one place.`}
      footer={
        <AppText variant="tiny" color={colors.faint} style={{ textAlign: 'center' }}>
          Protected by encrypted sign-in and rotating sessions.
        </AppText>
      }
    >
      {justVerified ? (
        <AlertBox tone="success" message="Your email is verified. Sign in with your new password to continue." />
      ) : null}
      {error ? <AlertBox tone="danger" message={error} /> : null}

      <TextField
        label="Email address"
        value={email}
        onChangeText={setEmail}
        placeholder="you@example.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        error={fieldErrors.email}
      />
      <View style={{ gap: 6 }}>
        <TextField
          label="Password"
          value={password}
          onChangeText={setPassword}
          placeholder="Your password"
          secureTextEntry={!showPassword}
          autoComplete="password"
          error={fieldErrors.password}
          onSubmitEditing={submit}
          right={passwordToggle}
        />
        <View style={{ alignItems: 'flex-end' }}>
          <AppText variant="small" weight="600" color={colors.primary} onPress={() => router.navigate('forgot-password')}>
            Forgot password?
          </AppText>
        </View>
      </View>

      <Button label="Sign in" onPress={submit} loading={busy} full size="lg" />

      <View style={styles.dividerRow}>
        <View style={styles.dividerLine} />
        <AppText variant="tiny" color={colors.faint}>New to Safwan?</AppText>
        <View style={styles.dividerLine} />
      </View>

      <Button label="Create an account" variant="outline" onPress={() => router.replace('register')} full />

      <Pressable
        onPress={() => router.navigate('contact')}
        accessibilityRole="link"
        accessibilityLabel="Contact support"
        style={({ pressed }) => [styles.supportRow, pressed && { opacity: 0.7 }]}
      >
        <View style={styles.supportIcon}>
          <Icon name="chat" size={15} color={colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <AppText variant="small" weight="600" color={colors.inkSoft}>Trouble signing in?</AppText>
          <AppText variant="tiny" color={colors.muted}>Talk to our team — we usually reply within the hour.</AppText>
        </View>
        <AppText variant="small" color={colors.primary}>→</AppText>
      </Pressable>
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  eyeButton: {
    width: 40,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer' as any,
  },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  dividerLine: { flex: 1, height: 1, backgroundColor: colors.border },
  supportRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceAlt,
    cursor: 'pointer' as any,
  },
  supportIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
