import { api, initialConnection } from '../../services/api';
import { loadStoreOptions } from '../../services/client';
import { useModuleData } from '../../hooks/use-module-data';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Href, router } from 'expo-router';
import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import ActionCard from '../../components/home/ActionCard';
import Header from '../../components/home/Header';
import StoreHealthCard from '../../components/home/StoreHealthCard';

const colors = {
  bg: '#dcdcdcff',
  blue700: '#1566f1ff', //#0046BE
  blue600: '#0B57D0',
  text: '#1F2937',
  muted: '#6B7280',
};


/** Small helper so the icon usage stays terse/consistent */
const CommunityIcon = ({
  name,
  size = 32,
  color = '#254dc5',
}: {
  name: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  size?: number;
  color?: string;
}) => <MaterialCommunityIcons name={name} size={size} color={color} />;

/** Use community icons instead of direct icons/emojis */
const NetIcons = {
  alert: <CommunityIcon name="bell" />,
  appointment: <CommunityIcon name="calendar" />,
  notification: <CommunityIcon name="message-alert" />,
  devices: <CommunityIcon name="devices" />,
  application: <CommunityIcon name="apps" />,
  network: <CommunityIcon name="server" />,
  diy: <CommunityIcon name='wrench' />,
  incident: <CommunityIcon name="alert" color='#f7c706' />, // server for network AND server
  major: <CommunityIcon name='information-outline' color='#f70606'/>
};


type MidCard = {
  title: string;
  icon: string;
  route?: Href;
};

async function loadHome() {
  const { stores: storeOptions, hasStoreDirectory } = await loadStoreOptions(api);
  const stores = [...storeOptions].sort((left, right) => left.siteCode.localeCompare(right.siteCode));
  if (stores.length === 0) throw new Error('No stores are available from the Stores database table.');
  const currentStore = stores.find(store => store.siteCode === initialConnection.siteId) ?? stores[0];
  api.selectStore(currentStore.siteCode);
  const [store, appointments, notifications, unread, alerts, actions, incidents] = await Promise.all([
    api.store(), api.appointments(), api.notifications(1), api.unread(), api.alerts(), api.actions(), api.incidents(),
  ]);
  return { stores, hasStoreDirectory, store, appointments, notifications, unread, alerts, actions, incidents };
}

export default function HomeScreen() {
  const { data: home, reload } = useModuleData(loadHome, null);
  const [selectedSiteCode, setSelectedSiteCode] = useState(initialConnection.siteId);
  const userName = process.env.EXPO_PUBLIC_DISPLAY_NAME || process.env.EXPO_PUBLIC_USER_ID || '';
  const selectedStore = home?.stores.find(store => store.siteCode === selectedSiteCode) ?? home?.store;
  const storeInfo = { number: selectedStore ? `#${selectedStore.siteCode}` : '', city: selectedStore ? [selectedStore.city, selectedStore.region].filter(Boolean).join(', ') : '' };
  const firstAppointment = home?.appointments[0];
  const NEXT_APPOINTMENT = { title: firstAppointment?.title || '', reason: firstAppointment?.subTitle || '', when: firstAppointment?.when || '', note: firstAppointment?.details || '' };
  const LATEST_NOTIFICATION = { title: home?.notifications[0]?.title || '' };

  // ---- Modal state
  const [aptVisible, setAptVisible] = useState(false);
  const [notifVisible, setNotifVisible] = useState(false);
  const [feedbackVisible, setFeedbackVisible] = useState(false); // NEW
  const [storePickerVisible, setStorePickerVisible] = useState(false);

  const chooseStore = (siteCode: string) => {
    setStorePickerVisible(false);
    if (siteCode === selectedSiteCode) return;
    api.selectStore(siteCode);
    setSelectedSiteCode(siteCode);
    void reload();
  };

  // ---- Handlers to open preview modals
  const openAppointmentsPreview = () => setAptVisible(true);
  const openNotificationsPreview = () => setNotifVisible(true);
  const openFeedbackPreview = () => setFeedbackVisible(true); // NEW

  return (
    <SafeAreaView style={styles.safe} edges={['left', 'right', 'bottom']}>
      {/* <StatusBar barStyle="light-content" backgroundColor={colors.blue700} /> */}
      <StatusBar barStyle="dark-content" backgroundColor="#ECECEC" translucent={false} />

      <Header
        compact
      />

      <ScrollView
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        
 <View style={styles.welcomePanel} accessible accessibilityRole="summary">
    <Text style={styles.welcomeText} numberOfLines={1}>
      Welcome back <Text style={styles.welcomeName}>{userName}</Text>!
    </Text>

    <View style={styles.infoRow}>
      <Text style={styles.storeText} numberOfLines={1}>Store:</Text>
      <Pressable
        style={styles.storeDropdownButton}
        onPress={() => setStorePickerVisible(true)}
        accessibilityRole="button"
        accessibilityLabel={`Select store number ${storeInfo.number}`}
        accessibilityHint={home?.hasStoreDirectory ? 'Opens the list of store numbers' : 'Store list is not available on the connected API yet'}
        accessibilityState={{ disabled: !home?.hasStoreDirectory || home.stores.length < 2 }}
        disabled={!home?.hasStoreDirectory || home.stores.length < 2}
      >
        <Text style={styles.storeText} numberOfLines={1}>{storeInfo.number}</Text>
        {home?.hasStoreDirectory && home.stores.length > 1
          ? <CommunityIcon name="chevron-down" size={18} color="#3e4d63" />
          : null}
      </Pressable>
      <Text style={styles.storeDivider} accessibilityElementsHidden>•</Text>
      <Text style={styles.storeSub} numberOfLines={1}>{storeInfo.city}</Text>
    </View>
  </View>

        {/* Store Health */}
        <StoreHealthCard
          // onPressStatus={() => {
          //   // Redirect to Active Incidents with heading "Health Status"
          //   router.push({
          //     pathname: '/incidents',
          //     params: { heading: 'Health Status' },
          //   } as any);
          // }}
        />

        {/* ---------- Quick actions: 3-UP single row ---------- */}
        
{/* -------- Row 1: Small 3-up (unchanged) -------- */}
<View style={[styles.gridRow, styles.gridRowNoWrap]}>
  {/* Alerts navigates directly */}
  <ActionCard
    title="Alerts & Actions"
    icon={NetIcons.alert}
    badge={home ? home.alerts.length + home.actions.filter(a => a.status === 'open').length : undefined}
    cols={3}
    compact
    onPress={() => router.push('/alerts' as Href)}
  />

  {/* Appointments opens preview modal */}
  <ActionCard
    title="Appointments"
    icon={NetIcons.appointment}
    badge={home?.appointments.length}
    cols={3}
    compact
    onPress={openAppointmentsPreview}
  />

  {/* Notifications opens preview modal */}
  <ActionCard
    title="Notifications"
    icon={NetIcons.notification}
    badge={home?.unread.unreadCount}
    cols={3}
    compact
    onPress={openNotificationsPreview}
  />
</View>

{/* -------- Row 2: 2-up -> Active Incidents & Major Incidents -------- */}
<View style={[styles.gridRow, { alignItems: 'stretch' }]}>
  <View style={{ flex: 1 }}>
    <ActionCard
      title="Active Incidents"
      icon={NetIcons.incident}
      badge={home?.incidents.length}
      onPress={() => router.push('/incidents' as any)}
    />
  </View>

  <View style={{ flex: 1 }}>
    <ActionCard
      title="Major Incidents"
      icon={NetIcons.major /* or NetIcons.majorIncident if that's your key */}
      badge={0}
      showZero
      onPress={() => router.push('/major-incidents' as any)}
    />
  </View>
</View>


{/* -------- Row 3: EXACTLY like Row 1 (3-up compact) -------- */}
<View style={[styles.gridRow, styles.gridRowNoWrap]}>
  <ActionCard
    title="Devices"
    icon={NetIcons.devices}
    cols={3}
    compact
    onPress={() => router.push('/devices' as any)}
  />

  <ActionCard
    title="Applications"
    icon={NetIcons.application}
    cols={3}
    compact
    onPress={() => router.push('/applications' as any)}
  />

  <ActionCard
    title="N/w & Server"
    icon={NetIcons.network}
    cols={3}
    compact
    onPress={() => router.push('/network' as any)}
  />
</View>


{/* -------- Row 4: Full-width DIY Companion -------- */}
<View style={styles.gridRow}>
  <ActionCard
    title="DIY Companion"
    icon={NetIcons.diy}
    full
    onPress={() => router.push('/diy' as any)}
  />
</View>






        {/* ----------- NEW: Feedback Card (bottom) ----------- */}
        <View style={styles.gridRow}>
          <Pressable style={styles.feedbackCard} onPress={openFeedbackPreview}>
            <Text style={styles.feedbackTitle}>Feedback</Text>
            {/* No icon as requested */}
          </Pressable>
        </View>
      </ScrollView>

      <Modal
        visible={storePickerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setStorePickerVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalHeaderText}>Select Store</Text>
              <Pressable onPress={() => setStorePickerVisible(false)} accessibilityRole="button" accessibilityLabel="Close store list">
                <Text style={styles.closeX}>✕</Text>
              </Pressable>
            </View>
            <ScrollView style={styles.storeList}>
              {home?.stores.map(store => {
                const selected = store.siteCode === selectedStore?.siteCode;
                return (
                  <Pressable
                    key={store.siteCode}
                    style={[styles.storeOption, selected && styles.storeOptionSelected]}
                    onPress={() => chooseStore(store.siteCode)}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                  >
                    <View style={styles.storeOptionText}>
                      <Text style={styles.storeOptionName}>{store.name} (#{store.siteCode})</Text>
                      <Text style={styles.storeOptionLocation}>{[store.city, store.region].filter(Boolean).join(', ')}</Text>
                    </View>
                    {selected && <CommunityIcon name="check" size={20} color={colors.blue600} />}
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ---------------- Appointments Preview Modal ---------------- */}
      <Modal
        visible={aptVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setAptVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            {/* Header bar */}
            <View style={styles.modalHeader}>
              <Text style={styles.modalHeaderText}>Appointments</Text>
              <Pressable onPress={() => setAptVisible(false)}>
                <Text style={styles.closeX}>✕</Text>
              </Pressable>
            </View>

            {/* Body content */}
            <View style={styles.modalBody}>
              <Text style={styles.nextLabel}>NEXT APPOINTMENT</Text>
              <Text style={styles.whenText}>{NEXT_APPOINTMENT.when}</Text>
              <Text style={styles.titleText}>{NEXT_APPOINTMENT.title}</Text>
              <Text style={styles.subTitle}>{NEXT_APPOINTMENT.reason}</Text>
              <Text style={styles.noteText}>{NEXT_APPOINTMENT.note}</Text>
            </View>

            {/* Footer CTA */}
            <Pressable
              style={styles.viewAllBtn}
              onPress={() => {
                setAptVisible(false);
                router.push('/appointments' as Href);
              }}
            >
              <Text style={styles.viewAllText}>View all appointments</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* ---------------- Notifications Preview Modal ---------------- */}
      <Modal
        visible={notifVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setNotifVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            {/* Header bar */}
            <View style={styles.modalHeader}>
              <Text style={styles.modalHeaderText}>Notifications</Text>
              <Pressable onPress={() => setNotifVisible(false)}>
                <Text style={styles.closeX}>✕</Text>
              </Pressable>
            </View>

            {/* Body content */}
            <View style={styles.modalBody}>
              <Text style={styles.nextLabel}>LATEST NOTIFICATION</Text>
              <Text style={styles.titleText}>{LATEST_NOTIFICATION.title}</Text>
              {/* <Text style={styles.noteText}>{LATEST_NOTIFICATION.detail}</Text> */}
            </View>

            {/* Footer CTA */}
            <Pressable
              style={styles.viewAllBtn}
              onPress={() => {
                setNotifVisible(false);
                router.push('/notifications' as Href);
              }}
            >
              <Text style={styles.viewAllText}>View all notifications</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* ---------------- NEW: Feedback Modal ---------------- */}
      <Modal
        visible={feedbackVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setFeedbackVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>

            {/* Body content */}
            <View style={styles.modalBody}>
              <Text style={styles.titleText}>Feedback</Text>
              <Text style={styles.noteText}>Feedback form would open here</Text>
            </View>

            {/* Bottom-right Close button */}
            <View style={styles.modalBottomBar}>
              <Pressable
                style={styles.modalRightCloseBtn}
                onPress={() => setFeedbackVisible(false)}
              >
                <Text style={styles.modalRightCloseText}>OK</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

/* ---------------- styles co-located ---------------- */
const styles = StyleSheet.create({
  safe: { 
    flex: 1, 
    backgroundColor: colors.bg 
  },
  contentContainer: { 
    padding: 16, 
    alignItems: 'center' 
  },
  
welcomePanel: {
    alignSelf: 'stretch',      // ensures full width even when alignItems:'center'
    backgroundColor: colors.bg,
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  welcomeText: {
    color: 'rgb(16, 71, 200)', // slate-900 #0F172A
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 6,
  },
  welcomeName: {
    fontWeight: '900',
    color: 'rgb(16, 71, 200)',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'nowrap',
  },
  storeText: {
    color: '#3e4d63', // slate-700  #334155
    fontSize: 14,
    fontWeight: '600',
  },
  storeDivider: {
    marginHorizontal: 8,
    color: '#94A3B8', // slate-400
    fontSize: 14,
  },
  storeSub: {
    color: '#3e4d63', // match "Store: #1025" text
    fontSize: 13,
  },
  storeDropdownButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  storeList: {
    maxHeight: 420,
  },
  storeOption: {
    minHeight: 64,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  storeOptionSelected: {
    backgroundColor: '#EFF6FF',
  },
  storeOptionText: {
    flex: 1,
    paddingRight: 12,
  },
  storeOptionName: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  storeOptionLocation: {
    color: colors.muted,
    fontSize: 13,
    marginTop: 4,
  },


  gridRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    width: '100%',
    maxWidth: 420,
    marginTop: 16,
  },
  gridRowNoWrap: {
    flexWrap: 'nowrap',
    justifyContent: 'space-between',
  },

  // Modal styles (shared)
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(16,24,40,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#101828',
    shadowOpacity: 0.18,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 10 },
    elevation: 6,
  },
  modalHeader: {
    backgroundColor: colors.blue600,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalHeaderText: { 
    color: '#FFFFFF', 
    fontSize: 16, 
    fontWeight: '700' 
  },
  closeX: { 
    color: '#FFFFFF', 
    fontSize: 18, 
    fontWeight: '700' 
  },
  modalBody: { 
    padding: 16 
  },
  nextLabel: { 
    color: colors.muted, 
    fontSize: 12, 
    fontWeight: '700', 
    marginBottom: 8 
  },
  whenText: { 
    color: colors.blue600, 
    fontSize: 14, 
    fontWeight: '700' 
  },
  titleText: { 
    color: colors.text, 
    fontSize: 16, 
    fontWeight: '700', 
    marginTop: 6 
  },
  subTitle: { 
    color: colors.text, 
    fontSize: 14, 
    marginTop: 4 
  },
  noteText: { 
    color: colors.text, 
    fontSize: 13, 
    marginTop: 8 
  },
  viewAllBtn: {
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  viewAllText: { 
    color: colors.blue600, 
    fontWeight: '700' 
  },

  // -------- NEW: Feedback Card styles --------
  feedbackCard: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 16,
    backgroundColor: colors.blue600, // Blue background as requested
    marginTop: 14
  },
  feedbackTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },

  // -------- NEW: Feedback Modal bottom-right close --------
  modalBottomBar: {
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  modalRightCloseBtn: {
    backgroundColor: colors.blue600,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  modalRightCloseText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  
scroll: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  infoContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  infoContainerCompact: {
    paddingVertical: 8,
  },

  /** Text styles */
  welcome: {
    color: '#0F172A', // slate-900
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 8,
  },
  welcomeCompact: {
    fontSize: 16,
    marginBottom: 4,
  },
  name: {
    fontWeight: '900',
    color: '#0F172A',
  },
  storeTextCompact: {
    fontSize: 12,
    fontWeight: '700',
  },
  storeDividerCompact: {
    marginHorizontal: 6,
    fontSize: 12,
  },
  storeSubCompact: {
    fontSize: 11,
  },

  /** Demo cards for scroll area */
  spacer: { height: 12 },
  card: {
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#E5E7EB',
    padding: 12,
    backgroundColor: '#FAFAFA',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 6,
  },
  cardText: {
    fontSize: 13,
    color: '#475569',
  },

});