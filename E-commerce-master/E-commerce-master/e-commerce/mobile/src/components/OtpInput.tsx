import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { AppText } from './ui';
import { colors, radius } from '../theme';

export function OtpInput({
  value,
  onChange,
  length = 6,
  autoFocus,
  disabled,
}: {
  value: string;
  onChange: (value: string) => void;
  length?: number;
  autoFocus?: boolean;
  disabled?: boolean;
}) {
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const [focused, setFocused] = useState(false);
  const activeIndex = Math.min(value.length, length - 1);

  return (
    <Pressable
      onPress={() => inputRef.current?.focus()}
      style={[styles.row, disabled ? styles.rowDisabled : null]}
      accessibilityRole="none"
    >
      {Array.from({ length }).map((_, index) => {
        const digit = value[index] ?? '';
        const active = focused && index === activeIndex;
        return (
          <View
            key={index}
            style={[styles.box, digit ? styles.boxFilled : null, active ? styles.boxActive : null]}
            importantForAccessibility="no-hide-descendants"
            accessibilityElementsHidden
          >
            <AppText style={[styles.digit, digit ? null : styles.digitEmpty]}>{digit || '–'}</AppText>
          </View>
        );
      })}
      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={text => onChange(text.replace(/\D/g, '').slice(0, length))}
        keyboardType="number-pad"
        inputMode="numeric"
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        maxLength={length}
        autoFocus={autoFocus}
        editable={!disabled}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        accessibilityLabel="Verification code"
        style={styles.hiddenInput}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    position: 'relative',
  },
  rowDisabled: { opacity: 0.6 },
  box: {
    flex: 1,
    maxWidth: 62,
    height: 62,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxFilled: {
    borderColor: colors.primarySoft,
    backgroundColor: '#FBFAF7',
  },
  boxActive: {
    borderColor: colors.primary,
    shadowColor: colors.primary,
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  digit: {
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '700',
    color: colors.ink,
    fontVariant: ['tabular-nums'],
  },
  digitEmpty: { color: colors.faint, fontWeight: '400' },
  hiddenInput: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    opacity: 0,
  },
});
