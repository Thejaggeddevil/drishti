import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { getSyncHistory, getSyncQueueItems } from '../utils/storage';
import { syncToAWS } from '../utils/syncService';
import { T, LangType } from '../utils/translations';
import VectorIcon from '../components/VectorIcon';

export default function SyncHistoryScreen({ navigation, route }: any) {
  const lang = route?.params?.lang || 'en';
  const t = T[lang as LangType];

  const [history, setHistory] = useState<any[]>([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const hist = await getSyncHistory();
      const pending = await getSyncQueueItems();
      setHistory(hist);
      setPendingCount(pending.length);
    } catch (e) {
      console.log('Load sync stats failed:', e);
    }
  }

  async function handleRefresh() {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }

  async function handleManualSync() {
    if (syncing) return;
    setSyncing(true);
    try {
      const result = await syncToAWS();
      Alert.alert(
        result.success ? t.syncSuccess : t.syncFailed,
        result.message
      );
      await loadData();
    } catch {
      Alert.alert(t.syncFailed, t.tryAgain);
    } finally {
      setSyncing(false);
    }
  }

  function formatDateTime(iso: string) {
    try {
      const date = new Date(iso);
      return date.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }) + ' ' + date.toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso;
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <VectorIcon name="arrow-left" color="#FFFFFF" size={24} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t.syncSettings}</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }>
        
        {/* Sync Summary Card */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryRow}>
            <View>
              <Text style={styles.summaryLabel}>{t.pendingSync}</Text>
              <Text style={styles.summaryValue}>{pendingCount} {t.records}</Text>
            </View>
            <TouchableOpacity
              style={[styles.syncActionBtn, (pendingCount === 0 || syncing) && styles.syncActionBtnDisabled]}
              onPress={handleManualSync}
              disabled={pendingCount === 0 || syncing}>
              {syncing ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <>
                  <VectorIcon name="sync" color="#FFFFFF" size={16} />
                  <Text style={styles.syncActionBtnText}>{t.syncBtn}</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
          <Text style={styles.syncNote}>{t.syncNote}</Text>
        </View>

        {/* History Header */}
        <Text style={styles.sectionTitle}>{t.recentActivity}</Text>

        {/* History List */}
        {history.length === 0 ? (
          <View style={styles.emptyCard}>
            <VectorIcon name="info" color="#94A3B8" size={32} />
            <Text style={styles.emptyText}>{t.noRecords}</Text>
          </View>
        ) : (
          history.map((item, idx) => (
            <View key={item.id || idx} style={styles.historyRowCard}>
              <View style={[styles.statusIndicator, item.status === 'SUCCESS' ? styles.statusSuccess : styles.statusFail]}>
                <VectorIcon
                  name={item.status === 'SUCCESS' ? 'check' : 'alert'}
                  color="#FFFFFF"
                  size={12}
                />
              </View>
              <View style={styles.historyInfo}>
                <View style={styles.historyTimeRow}>
                  <Text style={styles.historyTime}>{formatDateTime(item.syncedAt)}</Text>
                  <Text style={[styles.historyStatusText, item.status === 'SUCCESS' ? styles.textSuccess : styles.textFail]}>
                    {item.status}
                  </Text>
                </View>
                <Text style={styles.historyDetails}>
                  {item.recordCount} records synchronized.
                </Text>
                {item.errorMessage && (
                  <Text style={styles.errorDetails}>{item.errorMessage}</Text>
                )}
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F7FA' },
  header: {
    backgroundColor: '#0F2537',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  backBtn: { padding: 4 },
  headerTitle: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
  scroll: { padding: 16, gap: 16 },
  summaryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  summaryLabel: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  summaryValue: {
    fontSize: 22,
    fontWeight: '700',
    color: '#0F2537',
  },
  syncActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#E65F00',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 6,
    elevation: 1,
  },
  syncActionBtnDisabled: {
    backgroundColor: '#94A3B8',
  },
  syncActionBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  syncNote: {
    fontSize: 11,
    color: '#64748B',
    lineHeight: 15,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0F2537',
    marginTop: 8,
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 32,
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  emptyText: {
    color: '#64748B',
    fontSize: 13,
  },
  historyRowCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  statusIndicator: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusSuccess: { backgroundColor: '#38A169' },
  statusFail: { backgroundColor: '#E53E3E' },
  historyInfo: { flex: 1, gap: 4 },
  historyTimeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  historyTime: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1E293B',
  },
  historyStatusText: {
    fontSize: 10,
    fontWeight: '700',
  },
  textSuccess: { color: '#38A169' },
  textFail: { color: '#E53E3E' },
  historyDetails: {
    fontSize: 11,
    color: '#64748B',
  },
  errorDetails: {
    fontSize: 10,
    color: '#E53E3E',
    marginTop: 2,
    fontStyle: 'italic',
  },
});
