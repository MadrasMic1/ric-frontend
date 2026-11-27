import { router } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { HEADER_HORIZONTAL_PADDING } from '../home/theme-header';

type Props = {
  showBack?: boolean;
};

export default function TCSHeader({ showBack = true }: Props) {
  return (
    <View style={styles.header}>
      <View style={styles.headerRow}>
        {showBack && (
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backBtn}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Text style={styles.backIcon}>←</Text>
          </TouchableOpacity>
        )}

      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: '#2941f0',
    paddingHorizontal: HEADER_HORIZONTAL_PADDING,
    paddingTop: 6,
    paddingBottom: 12,
  },

  headerRow: {
    minHeight: 65,
    justifyContent: 'center',
    position: 'relative',
  },

  /* BACK BUTTON */
  backBtn: {
    position: 'absolute',
    left: 8,
    top: '40%',
    transform: [{ translateY: -14 }],
    padding: 6,
    zIndex: 10,
  },

  backIcon: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '700',
  },

});