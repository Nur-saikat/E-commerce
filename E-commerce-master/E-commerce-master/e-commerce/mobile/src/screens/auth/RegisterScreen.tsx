import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText, AlertBox, Button, TextField } from '../../components/ui';
import { Icon } from '../../components/icons';
import { OtpInput } from '../../components/OtpInput';
import { useDocumentTitle } from '../../hooks/useAsync';
import { useRouter } from '../../navigation/Router';
import { useAuth } from '../../state/AuthContext';
import { useFeedback } from '../../state/FeedbackContext';
import { colors, radius, spacing } from '../../theme';
import { AuthShell } from './AuthShell';

function formatCountdown(seconds: number) {
  const safe = Math.max(0, seconds);
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, '0')}`;
}

function passwordScore(value: string) {
  return [/[a-z]/.test(value), /[A-Z]/.test(value), /\d/.test(value), value.length >= 8].filter(Boolean).length;
}

function PasswordStrength({ value }: { value: string }) {
  const score = passwordScore(value);
  const tone = score <= 1 ? colors.danger : score === 2 ? colors.warning : score === 3 ? colors.gold : colors.success;
  const label = ['Too short', 'Weak', 'Fair', 'Good', 'Strong'][score];
  return (
    <View style={{ gap: 6, marginTop: 2 }}>
      <View style={styles.strengthTrack}>
        {[0, 1, 2, 3].map(index => (
          <View
            key={index}
            style={[
              styles.strengthSegment,
              { backgroundColor: value && index < Math.max(score, 1) ? tone : colors.border },
            ]}
          />
        ))}
      </View>
      <AppText variant="tiny" color={value ? tone : colors.faint}>
        {value ? `Password strength: ${label}` : 'Use 8+ characters with an uppercase letter, a lowercase letter and a number.'}
      </AppText>
    </View>
  );
}

function StepChips({ step }: { step: 1 | 2 }) {
  const items = ['Your details', 'Verify email'];
  return (
    <View style={styles.steps}>
      {items.map((label, index) => {
        const number = (index + 1) as 1 | 2;
        const active = step === number;
        const done = step > number;
        return (
          <React.Fragment key={label}>
            {index > 0 ? <View style={styles.stepLine} /> : null}
            <View style={styles.stepItem}>
              <View style={[styles.stepDot, done ? styles.stepDotDone : active ? styles.stepDotActive : null]}>
                {done ? (
                  <Icon name="check" size={12} color={colors.white} />
                ) : (
                  <AppText variant="tiny" weight="700" color={active ? colors.white : colors.faint}>{number}</AppText>
                )}
              </View>
              <AppText variant="tiny" weight={active || done ? '600' : '400'} color={active ? colors.ink : done ? colors.inkSoft : colors.faint}>
                {label}
              </AppText>
            </View>
          </React.Fragment>
        );
      })}
    </View>
  );
}

export function RegisterScreen() {
  useDocumentTitle('Create account');
  const { requestRegistrationOtp, verifyRegistration, busy } = useAuth();
  const router = useRouter();
  const { toast } = useFeedback();
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    confirm: '',
  });
  const [step, setStep] = useState<'details' | 'verify'>('details');
  const [code, setCode] = useState('');
  const [resendIn, setResendIn] = useState(0);
  const [expiresIn, setExpiresIn] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const autoSubmitted = useRef('');
  const set = (key: keyof typeof form) => (value: string) => setForm(prev => ({ ...prev, [key]: value }));
  const expired = step === 'verify' && expiresIn <= 0;

  useEffect(() => {
    if (step !== 'verify') return;
    const timer = setInterval(() => {
      setResendIn(value => Math.max(0, value - 1));
      setExpiresIn(value => Math.max(0, value - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [step]);

  const validateDetails = () => {
    const next: Record<string, string> = {};
    if (!form.firstName.trim()) next.firstName = 'First name is required.';
    if (!form.lastName.trim()) next.lastName = 'Last name is required.';
    if (!form.email.trim()) next.email = 'Email is required.';
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim())) next.email = 'Enter a valid email address.';
    if (form.password.length < 8) next.password = 'Use at least 8 characters.';
    if (form.confirm !== form.password) next.confirm = 'Passwords do not match.';
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  };

  const sendCode = async () => {
    setError(null);
    if (!validateDetails()) return;
    const resending = step === 'verify';
    try {
      const challenge = await requestRegistrationOtp({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || undefined,
        password: form.password,
      });
      setStep('verify');
      setCode('');
      autoSubmitted.current = '';
      setResendIn(challenge.resendAfterSeconds);
      setExpiresIn(challenge.expiresInSeconds);
      if (resending) toast('A new verification code is on its way.', 'info');
      if (challenge.otp) toast(`Development code: ${challenge.otp}`, 'info');
    } catch (err: any) {
      setError(err?.message ?? 'Unable to send the verification code.');
    }
  };

  const verify = async () => {
    setError(null);
    if (!/^\d{6}$/.test(code.trim())) {
      setError('Enter the 6-digit code from your email.');
      return;
    }
    try {
      await verifyRegistration(form.email, code);
      toast('Email verified — sign in to continue.', 'success');
      router.replace('login', { email: form.email.trim(), verified: '1' });
    } catch (err: any) {
      setError(err?.message ?? 'Unable to verify that code.');
    }
  };

  useEffect(() => {
    if (step !== 'verify') return;
    if (code.length < 6) {
      autoSubmitted.current = '';
      return;
    }
    if (busy || expired || autoSubmitted.current === code) return;
    autoSubmitted.current = code;
    void verify();
    // verify reads the latest form/code state for this render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, code, busy, expired]);

  const editDetails = () => {
    setStep('details');
    setCode('');
    setError(null);
    setResendIn(0);
    setExpiresIn(0);
  };

  const revealToggle = (shown: boolean, toggle: () => void, label: string) => (
    <Pressable
      onPress={toggle}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={shown ? `Hide ${label}` : `Show ${label}`}
      style={({ pressed }) => [styles.eyeButton, pressed && { opacity: 0.6 }]}
    >
      <Icon name={shown ? 'eye-off' : 'eye'} size={18} color={colors.muted} />
    </Pressable>
  );

  if (step === 'verify') {
    return (
      <AuthShell
        icon="chat"
        title="Verify your email"
        subtitle="Enter the 6-digit code we emailed you. Your account activates the moment it's confirmed."
        footer={
          <AppText variant="tiny" color={colors.faint} style={{ textAlign: 'center' }}>
            Codes are single-use and expire after 5 minutes.
          </AppText>
        }
      >
        <StepChips step={2} />
        {error ? <AlertBox tone="danger" message={error} /> : null}

        <View style={styles.emailPill}>
          <View style={{ flex: 1, gap: 1 }}>
            <AppText variant="tiny" color={colors.faint}>Code sent to</AppText>
            <AppText variant="small" weight="600" numberOfLines={1}>{form.email.trim()}</AppText>
          </View>
          <Pressable
            onPress={editDetails}
            accessibilityRole="button"
            accessibilityLabel="Change email address"
            style={({ pressed }) => [styles.changeButton, pressed && { opacity: 0.7 }]}
          >
            <AppText variant="tiny" weight="600" color={colors.primary}>Change</AppText>
          </Pressable>
        </View>

        <OtpInput value={code} onChange={setCode} autoFocus disabled={busy} />

        <View style={{ alignItems: 'center', gap: 4 }}>
          <View style={[styles.timerChip, expired ? { backgroundColor: colors.dangerSoft } : null]}>
            <AppText variant="tiny" weight="600" color={expired ? colors.danger : colors.primaryDark}>
              {expired ? 'This code has expired' : `Expires in ${formatCountdown(expiresIn)}`}
            </AppText>
          </View>
          <AppText variant="tiny" color={colors.faint}>
            Can't find it? Check your spam or promotions folder.
          </AppText>
        </View>

        <Button
          label="Verify & activate account"
          onPress={verify}
          loading={busy}
          disabled={busy || code.length < 6 || expired}
          full
          size="lg"
        />
        <Button
          label={resendIn > 0 ? `Resend code in ${resendIn}s` : 'Email me a new code'}
          variant="outline"
          onPress={sendCode}
          disabled={busy || resendIn > 0}
          full
        />
      </AuthShell>
    );
  }

  return (
    <AuthShell
      icon="user"
      title="Create your account"
      subtitle="One quick email check, then your orders, addresses and rewards stay in one place."
      footer={
        <AppText variant="tiny" color={colors.faint} style={{ textAlign: 'center' }}>
          Your details stay private — we never sell customer information.
        </AppText>
      }
    >
      <StepChips step={1} />
      {error ? <AlertBox tone="danger" message={error} /> : null}

      <View style={{ flexDirection: 'row', gap: spacing.md, flexWrap: 'wrap' }}>
        <View style={{ flex: 1, minWidth: 150 }}>
          <TextField label="First name" value={form.firstName} onChangeText={set('firstName')} placeholder="Ayesha" error={fieldErrors.firstName} />
        </View>
        <View style={{ flex: 1, minWidth: 150 }}>
          <TextField label="Last name" value={form.lastName} onChangeText={set('lastName')} placeholder="Rahman" error={fieldErrors.lastName} />
        </View>
      </View>

      <TextField
        label="Email address"
        value={form.email}
        onChangeText={set('email')}
        placeholder="you@example.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        error={fieldErrors.email}
        helper="We'll send your 6-digit verification code here."
      />
      <TextField
        label="Phone (optional)"
        value={form.phone}
        onChangeText={set('phone')}
        placeholder="+880 1XXX XXXXXX"
        keyboardType="phone-pad"
        helper="Only used for delivery updates."
      />

      <View style={{ gap: 6 }}>
        <TextField
          label="Password"
          value={form.password}
          onChangeText={set('password')}
          placeholder="At least 8 characters"
          secureTextEntry={!showPassword}
          autoComplete="new-password"
          error={fieldErrors.password}
          right={revealToggle(showPassword, () => setShowPassword(value => !value), 'password')}
        />
        <PasswordStrength value={form.password} />
      </View>

      <TextField
        label="Confirm password"
        value={form.confirm}
        onChangeText={set('confirm')}
        placeholder="Repeat your password"
        secureTextEntry={!showConfirm}
        autoComplete="new-password"
        error={fieldErrors.confirm}
        onSubmitEditing={sendCode}
        right={revealToggle(showConfirm, () => setShowConfirm(value => !value), 'confirmation password')}
      />

      <Button label="Send verification code" onPress={sendCode} loading={busy} full size="lg" />

      <View style={styles.dividerRow}>
        <View style={styles.dividerLine} />
        <AppText variant="tiny" color={colors.faint}>Already have an account?</AppText>
        <View style={styles.dividerLine} />
      </View>

      <Button label="Sign in instead" variant="outline" onPress={() => router.replace('login')} full />
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  steps: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  stepItem: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  stepDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDotActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  stepDotDone: { backgroundColor: colors.primaryDark, borderColor: colors.primaryDark },
  stepLine: { flex: 1, height: 1, backgroundColor: colors.border },
  strengthTrack: { flexDirection: 'row', gap: 6 },
  strengthSegment: { flex: 1, height: 5, borderRadius: 3 },
  emailPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceAlt,
  },
  changeButton: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    cursor: 'pointer' as any,
  },
  timerChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
  },
  eyeButton: {
    width: 40,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer' as any,
  },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  dividerLine: { flex: 1, height: 1, backgroundColor: colors.border },
});
