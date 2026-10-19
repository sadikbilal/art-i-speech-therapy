import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, typography, spacing } from '../../../theme';

interface Props {
  title: string;
  onBack: () => void;
}

export function SettingsHeader({ title, onBack }: Props) {
  return (
    <View style={styles.header}>
      <TouchableOpacity style={styles.back} onPress={onBack} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
        <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
          <Path d="M19 12H5M5 12l7 7M5 12l7-7" stroke={colors.text} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      </TouchableOpacity>
      <Text style={styles.title}>{title}</Text>
      <View style={styles.spacer} />
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[4],
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.white,
  },
  back:   { padding: spacing[2] },
  title:  { flex: 1, textAlign: 'center', fontFamily: typography.fonts.extraBold, fontSize: typography.sizes.lg, color: colors.text },
  spacer: { width: 38 },
});
