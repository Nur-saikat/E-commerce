import React from 'react';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from '../../navigation/Router';
import { useSettings } from '../../state/SettingsContext';
import { colors, fonts, radius, shadow, spacing } from '../../theme';
import { AppText, Card } from '../../components/ui';
import { Icon, IconName } from '../../components/icons';

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
  icon = 'user',
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  icon?: IconName;
}) {
  const { settings } = useSettings();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const wide = width >= 900;
  const compact = width < 420;

  return (
    <View style={styles.wrap}>
      {wide ? <BrandPanel /> : null}
      <View style={styles.formArea}>
        <View style={[styles.blob, styles.blobTop]} />
        <View style={[styles.blob, styles.blobBottom]} />
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={[
            styles.formScroll,
            { paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.xl },
          ]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={[styles.formColumn, compact ? { paddingHorizontal: spacing.md } : null]}>
            <View style={styles.topBar}>
              <Pressable
                onPress={() => router.navigate('home')}
                style={({ pressed }) => [styles.backPill, pressed && { opacity: 0.7 }]}
                accessibilityRole="link"
                accessibilityLabel="Back to the shop"
              >
                <AppText variant="tiny" color={colors.primary}>←</AppText>
                <AppText variant="tiny" weight="600" color={colors.primary}>
                  {wide ? 'Back to the shop' : settings.storeName}
                </AppText>
              </Pressable>
              <Pressable
                onPress={() => router.navigate('contact')}
                style={({ pressed }) => [styles.helpPill, pressed && { opacity: 0.7 }]}
                accessibilityRole="link"
                accessibilityLabel="Contact support"
              >
                <Icon name="chat" size={14} color={colors.muted} />
                <AppText variant="tiny" color={colors.muted}>Need help?</AppText>
              </Pressable>
            </View>

            <View style={styles.heading}>
              <View style={styles.badge}>
                <Icon name={icon} size={22} color={colors.primary} />
              </View>
              <AppText variant="h1">{title}</AppText>
              {subtitle ? (
                <AppText variant="small" color={colors.muted} style={{ maxWidth: 400 }}>
                  {subtitle}
                </AppText>
              ) : null}
            </View>

            <Card style={styles.card}>{children}</Card>
            {footer ? <View style={{ alignItems: 'center' }}>{footer}</View> : null}

            <View style={styles.trustRow}>
              <TrustItem icon="lock" label="Secure sign-in" />
              <View style={styles.trustDot} />
              <TrustItem icon="check" label="Verified accounts" />
              <View style={styles.trustDot} />
              <TrustItem icon="chat" label="Human support" />
            </View>
          </View>
        </ScrollView>
      </View>
    </View>
  );
}

function BrandPanel() {
  const { settings } = useSettings();
  const threshold = settings.freeShippingThreshold;
  const freeShipping =
    threshold > 0
      ? `Free delivery over ${settings.currencySymbol}${threshold.toLocaleString()}`
      : 'Delivery across Bangladesh';

  return (
    <View style={styles.brandPanel}>
      <View style={[styles.brandBlob, { width: 420, height: 420, top: -160, right: -160 }]} />
      <View style={[styles.brandBlob, styles.brandBlobGold, { width: 280, height: 280, bottom: 120, left: -120 }]} />

      <View>
        <AppText variant="label" color="rgba(255,255,255,0.6)" style={{ letterSpacing: 2 }}>
          SAFWAN
        </AppText>
        <AppText variant="display" color={colors.white} style={styles.brandTitle}>
          {settings.storeName}
        </AppText>
        <AppText variant="body" color="rgba(255,255,255,0.78)" style={{ marginTop: spacing.md, maxWidth: 400 }}>
          {settings.tagline ??
            'Everyday pieces chosen with care — for little ones, and the people who love them.'}
        </AppText>

        <View style={styles.brandPoints}>
          {[
            { icon: 'lock' as IconName, text: 'Verified accounts with secure, encrypted sign-in' },
            { icon: 'box' as IconName, text: `${freeShipping} · dispatched from our studio` },
            { icon: 'chat' as IconName, text: 'Real people on support, every day of the week' },
          ].map(point => (
            <View key={point.text} style={styles.brandPoint}>
              <View style={styles.pointIcon}>
                <Icon name={point.icon} size={15} color={colors.primarySoft} />
              </View>
              <AppText variant="small" color="rgba(255,255,255,0.86)" style={{ flex: 1 }}>
                {point.text}
              </AppText>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.quoteCard}>
        <AppText variant="tiny" color={colors.gold} style={{ letterSpacing: 2 }}>CUSTOMER STORY</AppText>
        <AppText variant="small" color="rgba(255,255,255,0.88)" style={{ marginTop: spacing.xs }}>
          “Ordered on Friday and it arrived by Monday — packaged beautifully and exactly as pictured.”
        </AppText>
        <AppText variant="tiny" color="rgba(255,255,255,0.55)" style={{ marginTop: spacing.sm }}>
          Priya N. · Verified buyer
        </AppText>
      </View>

      <AppText variant="tiny" color="rgba(255,255,255,0.45)">
        © {new Date().getFullYear()} {settings.storeName} · Cash on delivery, bKash & cards
      </AppText>
    </View>
  );
}

function TrustItem({ icon, label }: { icon: IconName; label: string }) {
  return (
    <View style={styles.trustItem}>
      <Icon name={icon} size={13} color={colors.faint} />
      <AppText variant="tiny" color={colors.muted}>{label}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, flexDirection: 'row', backgroundColor: colors.bg, minHeight: '100%' },
  brandPanel: {
    flex: 1,
    maxWidth: 540,
    backgroundColor: colors.primaryDark,
    paddingHorizontal: 52,
    paddingVertical: 56,
    justifyContent: 'space-between',
    gap: spacing.xxl,
    overflow: 'hidden',
  },
  brandBlob: {
    position: 'absolute',
    borderRadius: 999,
    backgroundColor: 'rgba(215,238,234,0.07)',
  },
  brandBlobGold: { backgroundColor: 'rgba(201,162,39,0.10)' },
  brandTitle: { marginTop: spacing.lg, fontFamily: fonts?.display },
  brandPoints: { gap: spacing.md, marginTop: spacing.xxl },
  brandPoint: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  pointIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.10)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  quoteCard: {
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    backgroundColor: 'rgba(255,255,255,0.06)',
    padding: spacing.lg,
  },
  formArea: { flex: 1.15, position: 'relative', overflow: 'hidden' },
  blob: { position: 'absolute', borderRadius: 999, backgroundColor: colors.primarySoft, opacity: 0.5 },
  blobTop: { width: 320, height: 320, top: -140, right: -120 },
  blobBottom: { width: 260, height: 260, bottom: -140, left: -100, backgroundColor: colors.accentSoft },
  formScroll: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  formColumn: { width: '100%', maxWidth: 460, gap: spacing.xl },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  backPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    cursor: 'pointer' as any,
  },
  helpPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    cursor: 'pointer' as any,
  },
  heading: { gap: spacing.sm },
  badge: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  card: {
    padding: spacing.xl,
    gap: spacing.lg,
    borderRadius: radius.xl,
    ...shadow,
  },
  trustRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  trustItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  trustDot: { width: 3, height: 3, borderRadius: 2, backgroundColor: colors.faint },
});
