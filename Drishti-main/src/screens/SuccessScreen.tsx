import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Animated,
} from 'react-native';
import { T, LangType } from '../utils/translations';
import VectorIcon from '../components/VectorIcon';

export default function SuccessScreen({ navigation, route }: any) {
  const lang = route?.params?.lang || 'en';
  const t = T[lang as LangType];

  const empName = route?.params?.empName || 'Field Employee';
  const empId = route?.params?.empId || 'DL-0000-0000';
  const department = route?.params?.department || 'Field Operations';
  const locationZone = route?.params?.locationZone || 'Zone A';
  const distanceMeters = route?.params?.distanceMeters || 0;
  const matchScore = route?.params?.matchScore || 95;

  const scaleAnim = useRef(new Animated.Value(0)).current;
  const [marked, setMarked] = useState(false);
  const [currentTime] = useState(
    new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    }),
  );
  const [currentDate] = useState(
    new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }),
  );

  useEffect(() => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      tension: 60,
      friction: 6,
      useNativeDriver: true,
    }).start();
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{t.authResult}</Text>
      </View>

      <View style={styles.content}>
        {/* Success Icon */}
        <Animated.View style={[
          styles.successCircle,
          { transform: [{ scale: scaleAnim }] },
        ]}>
          <VectorIcon name="check" color="#38A169" size={44} />
        </Animated.View>

        <Text style={styles.verifiedText}>{t.verified}</Text>
        <Text style={styles.dateText}>{currentDate}</Text>

        {/* Info Card */}
        <View style={styles.infoCard}>
          <InfoRow label={t.name} value={empName} />
          <Divider />
          <InfoRow label={t.empIdLabel} value={empId} />
          <Divider />
          <InfoRow label={t.deptLabel} value={department} />
          <Divider />
          <InfoRow label={t.time} value={currentTime} />
          <Divider />
          <InfoRow
            label={t.location}
            value={`${locationZone} (${distanceMeters}m)`}
          />
          <Divider />
          <InfoRow
            label={t.matchScore}
            value={`${matchScore}%`}
            valueStyle={{ color: '#38A169', fontWeight: '600' }}
          />
          <Divider />
          <InfoRow
            label={t.status}
            value={t.offline}
            valueStyle={{ color: '#E65F00', fontWeight: '600' }}
          />
        </View>

        {/* Mark Attendance Button */}
        {!marked ? (
          <TouchableOpacity
            style={styles.markBtn}
            onPress={() => setMarked(true)}>
            <Text style={styles.markBtnText}>{t.markBtn}</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.markedBadge}>
            <VectorIcon name="check" color="#276749" size={16} />
            <Text style={styles.markedText}>{t.attendanceMarked}</Text>
          </View>
        )}

        {/* Sync Note */}
        <View style={styles.syncNote}>
          <VectorIcon name="sync" color="#E65F00" size={14} />
          <Text style={styles.syncText}>{t.syncNote}</Text>
        </View>

        {/* Dashboard Button */}
        {marked && (
          <TouchableOpacity
            style={styles.dashboardBtn}
            onPress={() => navigation.navigate('Dashboard', { lang })}>
            <Text style={styles.dashboardBtnText}>{t.goToDashboard}</Text>
          </TouchableOpacity>
        )}
      </View>
    </SafeAreaView>
  );
}

function InfoRow({ label, value, valueStyle }: any) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={[styles.infoValue, valueStyle]}>{value}</Text>
    </View>
  );
}

function Divider() {
  return <View style={styles.divider} />;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F7FA' },
  header: {
    backgroundColor: '#0F2537',
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
  content: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 24,
    gap: 16,
  },
  successCircle: {
    width: 80,
    height: 80,
    backgroundColor: '#E8F8F0',
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#38A169',
  },
  verifiedText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0F2537',
  },
  dateText: {
    fontSize: 12,
    color: '#64748B',
    marginTop: -8,
  },
  infoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 16,
    width: '100%',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
  },
  infoLabel: { fontSize: 13, color: '#64748B', fontWeight: '500' },
  infoValue: { fontSize: 13, fontWeight: '600', color: '#1E293B' },
  divider: { height: 1, backgroundColor: '#F1F5F9' },
  markBtn: {
    backgroundColor: '#0F2537',
    borderRadius: 8,
    paddingVertical: 16,
    width: '100%',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
  },
  markBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
  markedBadge: {
    backgroundColor: '#E8F8F0',
    borderRadius: 8,
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderWidth: 1,
    borderColor: '#C6F6D5',
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  markedText: { color: '#276749', fontSize: 14, fontWeight: '600' },
  syncNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFF8F0',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#FEEBC8',
  },
  syncText: { fontSize: 11, color: '#C05621', fontWeight: '600' },
  dashboardBtn: {
    backgroundColor: '#E65F00',
    borderRadius: 8,
    paddingVertical: 16,
    width: '100%',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
  },
  dashboardBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
});