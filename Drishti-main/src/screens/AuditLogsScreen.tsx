import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  RefreshControl,
} from 'react-native';
import { getAuditLogs, clearAuditLogs } from '../utils/storage';
import { T, LangType } from '../utils/translations';
import VectorIcon from '../components/VectorIcon';

export default function AuditLogsScreen({ navigation, route }: any) {
  const lang = route?.params?.lang || 'en';
  const t = T[lang as LangType];

  const [logs, setLogs] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadLogs();
  }, []);

  async function loadLogs() {
    try {
      const dbLogs = await getAuditLogs();
      setLogs(dbLogs);
    } catch (e) {
      console.log('Load audit logs failed:', e);
    }
  }

  async function handleRefresh() {
    setRefreshing(true);
    await loadLogs();
    setRefreshing(false);
  }

  async function handleClearLogs() {
    await clearAuditLogs();
    await loadLogs();
  }

  function formatTime(iso: string) {
    try {
      const date = new Date(iso);
      return date.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
      }) + ' ' + date.toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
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
        <Text style={styles.headerTitle}>{t.auditLogsTitle}</Text>
        <TouchableOpacity onPress={handleClearLogs} style={styles.clearBtn}>
          <VectorIcon name="cross" color="#FFFFFF" size={20} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }>
        
        {logs.length === 0 ? (
          <View style={styles.emptyCard}>
            <VectorIcon name="info" color="#94A3B8" size={32} />
            <Text style={styles.emptyText}>{t.noRecords}</Text>
          </View>
        ) : (
          logs.map((log, idx) => {
            const isCritical = log.severity === 'CRITICAL';
            const isWarning = log.severity === 'WARNING';
            return (
              <View key={log.id || idx} style={styles.logCard}>
                <View style={styles.logHeader}>
                  <Text style={[styles.logType, isCritical && styles.criticalText, isWarning && styles.warningText]}>
                    {log.eventType}
                  </Text>
                  <Text style={styles.logTime}>{formatTime(log.timestamp)}</Text>
                </View>
                <Text style={styles.logDesc}>{log.details}</Text>
                <Text style={styles.logUser}>User ID: {log.userId || 'SYSTEM'}</Text>
              </View>
            );
          })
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
  clearBtn: { padding: 4 },
  scroll: { padding: 16, gap: 12 },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 32,
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  emptyText: { color: '#64748B', fontSize: 13 },
  logCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 6,
  },
  logHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  logType: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F2537',
  },
  criticalText: { color: '#E53E3E' },
  warningText: { color: '#D69E2E' },
  logTime: {
    fontSize: 10,
    color: '#64748B',
  },
  logDesc: {
    fontSize: 12,
    color: '#334155',
    lineHeight: 16,
  },
  logUser: {
    fontSize: 10,
    color: '#94A3B8',
    fontWeight: '600',
  },
});
