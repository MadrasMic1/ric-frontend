import React from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  HEADER_COMPACT_MIN_HEIGHT,
  HEADER_COMPACT_VERTICAL_PADDING,
  HEADER_HORIZONTAL_PADDING,
  HEADER_MIN_HEIGHT,
  HEADER_VERTICAL_PADDING,
} from './theme-header';

type HeaderProps = {
  compact?: boolean;
};

export default function Header({ compact = false }: HeaderProps) {
  return (
    <SafeAreaView edges={['top']} accessibilityRole="header">
      <View style={[styles.brandBar, compact && styles.brandBarCompact]}>
      </View>
    </SafeAreaView>
  );
}

/* =========================
   STYLES
   ========================= */
const styles = StyleSheet.create({
  /* Header container */
  brandBar: {
    backgroundColor: '#3b3bf4',
    paddingHorizontal: HEADER_HORIZONTAL_PADDING,
    paddingVertical: HEADER_VERTICAL_PADDING,
    minHeight: HEADER_MIN_HEIGHT,
    zIndex: 10,
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 8,
    justifyContent: 'center',
  },

  brandBarCompact: {
    paddingVertical: HEADER_COMPACT_VERTICAL_PADDING,
    minHeight: HEADER_COMPACT_MIN_HEIGHT,
  },

});