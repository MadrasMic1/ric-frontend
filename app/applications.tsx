
// app/applications.tsx
import React from 'react';
import {
  FlatList,
  StatusBar,
  StyleSheet,
  Text,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useModuleData } from '../hooks/use-module-data';
import PageTitle from '../components/common/PageTitle';
import TCSHeader from '../components/common/TCSHeader';
import { api } from '../services/api';
import type { NotificationItem, StoreResponse } from '../services/types';

const COLORS = {
  blue700: '#0046BE',
  bg: '#dcdcdcff',
  cardBG: '#FFFFFF',
  text: '#1F2937',
  muted: '#6B7280',
  green: '#22C55E',
};

type ApplicationData = {
  store: StoreResponse;
  updates: NotificationItem[];
};

async function loadApplications(): Promise<ApplicationData> {
  const [store, notifications] = await Promise.all([
    api.store(),
    api.notifications(200),
  ]);
  const applicationUpdate = /\b(application|software|app)\b/i;
  return {
    store,
    updates: notifications.filter(
      notification => applicationUpdate.test(`${notification.title} ${notification.description}`),
    ),
  };
}

export default function ApplicationsScreen() {
  const { data } = useModuleData<ApplicationData | null>(loadApplications, null);

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.blue700} />

      <TCSHeader showBack />
      <PageTitle title="Applications" />
      <View style={styles.content}>
        {data ? (
          <View style={styles.storeSummary}>
            <Text style={styles.storeName}>{data.store.name}</Text>
            <Text style={styles.storeLocation}>
              Store #{data.store.siteCode}
              {data.store.city ? ` · ${data.store.city}` : ''}
            </Text>
            <Text style={styles.sectionTitle}>Application updates</Text>
          </View>
        ) : null}
      <FlatList
        data={data?.updates ?? []}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.applicationList}
        ListEmptyComponent={
          data ? (
            <Text style={styles.emptyState}>No application updates for this store.</Text>
          ) : null
        }
        renderItem={({ item }) => (
          <View style={styles.applicationCard}>
            <Text style={styles.applicationTitle}>{item.title}</Text>
            <Text style={styles.applicationDescription}>{item.description}</Text>
          </View>
        )}
        showsVerticalScrollIndicator={false}
      />
      </View>
    </SafeAreaView>
  );
}

/* ---------------- styles co-located ---------------- */
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },

  // Content
  content: { flex: 1, paddingHorizontal: 16, paddingTop: 12 },
  applicationList: { paddingBottom: 16 },
  storeSummary: {
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  storeName: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '700',
  },
  storeLocation: {
    color: COLORS.muted,
    fontSize: 13,
    marginTop: 4,
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '700',
    marginTop: 16,
  },
  applicationCard: {
    backgroundColor: COLORS.cardBG,
    borderRadius: 14,
    marginBottom: 10,
    padding: 14,
    shadowColor: '#101828',
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  applicationTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '700',
  },
  applicationDescription: {
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 6,
  },
  emptyState: {
    color: COLORS.muted,
    fontSize: 14,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
  },
  tile: {
    width: '48%',
    backgroundColor: COLORS.cardBG,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 14,
    // shadow
    shadowColor: '#101828',
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  tileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tileIcon: { fontSize: 18 },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.green, // all green
  },
  tileLabel: {
    color: COLORS.text,
    fontSize: 14.5,
    fontWeight: '700',
    marginTop: 8,
  },
});
