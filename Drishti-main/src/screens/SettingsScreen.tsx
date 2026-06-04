import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  Switch,
  Alert,
} from 'react-native';
import {
  getConfig,
  setConfig,
  purgeSyncedRecords,
  resetDatabase,
  exportDatabaseDump,
  importDatabaseDump,
  addAuditLog,
} from '../utils/storage';
import { clearSession } from '../utils/session';
import { T } from '../utils/translations';
import VectorIcon from '../components/VectorIcon';

export default function SettingsScreen({ navigation, route }: any) {
  const [lang, setLang] = useState<'en' | 'hi'>(route?.params?.lang || 'en');
  const t = T[lang];

  // Preference States
  const [autoSync, setAutoSync] = useState(true);
  const [wifiOnly, setWifiOnly] = useState(false);
  const [bypassGeofence, setBypassGeofence] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  async function loadSettings() {
    try {
      const autoSyncVal = await getConfig('AUTO_SYNC');
      const wifiOnlyVal = await getConfig('WIFI_ONLY');
      const bypassGeofenceVal = await getConfig('BYPASS_GEOFENCE');

      setAutoSync(autoSyncVal !== 'false');
      setWifiOnly(wifiOnlyVal === 'true');
      setBypassGeofence(bypassGeofenceVal === 'true');
    } catch (e) {
      console.log('Load settings failed:', e);
    }
  }

  async function handleToggleAutoSync(val: boolean) {
    setAutoSync(val);
    await setConfig('AUTO_SYNC', val ? 'true' : 'false');
  }

  async function handleToggleWifiOnly(val: boolean) {
    setWifiOnly(val);
    await setConfig('WIFI_ONLY', val ? 'true' : 'false');
  }

  async function handleToggleBypassGeofence(val: boolean) {
    setBypassGeofence(val);
    await setConfig('BYPASS_GEOFENCE', val ? 'true' : 'false');
    await addAuditLog({
      timestamp: new Date().toISOString(),
      eventType: 'CONFIG_CHANGE',
      userId: 'ADMIN',
      details: `Geofence bypass configuration updated to: ${val}`,
      severity: 'WARNING',
    });
  }

  async function handleLanguageChange(newLang: 'en' | 'hi') {
    setLang(newLang);
    // Note: Splash or parent routing handles language reload
    Alert.alert(newLang === 'en' ? 'Language Updated' : 'भाषा बदली गई', newLang === 'en' ? 'App language set to English' : 'भाषा हिंदी में सेट की गई');
  }

  async function handlePurgeRecords() {
    Alert.alert(
      t.purgeSynced,
      lang === 'en' ? 'Are you sure you want to clear synced local logs?' : 'क्या आप सिंक किए गए स्थानीय लॉग हटाना चाहते हैं?',
      [
        { text: t.cancel, style: 'cancel' },
        {
          text: t.ok,
          style: 'destructive',
          onPress: async () => {
            await purgeSyncedRecords();
            Alert.alert(t.ok, t.purgeSuccess);
          },
        },
      ]
    );
  }

  async function handleResetDatabase() {
    Alert.alert(
      t.resetDb,
      lang === 'en' ? 'WARNING: This will drop all tables, wipe all users, and restore default seeds.' : 'चेतावनी: यह सभी तालिकाओं को मिटा देगा और डिफ़ॉल्ट डेटा पुनर्स्थापित करेगा।',
      [
        { text: t.cancel, style: 'cancel' },
        {
          text: t.ok,
          style: 'destructive',
          onPress: async () => {
            await resetDatabase();
            Alert.alert(t.ok, t.dbResetSuccess);
            // Log out session
            await clearSession();
            navigation.replace('Login', { lang });
          },
        },
      ]
    );
  }

  async function handleExportBackup() {
    try {
      const encryptedDump = await exportDatabaseDump();
      // Share encrypted backup string
      const Share = require('react-native').Share;
      await Share.share({
        title: 'DRISHTI_Database_Backup.enc',
        message: encryptedDump,
      });
      Alert.alert(t.ok, t.backupSuccess);
    } catch {
      Alert.alert(t.error, 'Export backup failed.');
    }
  }

  async function handleImportBackup() {
    // Input mock encrypted dump for restore testing
    Alert.prompt(
      t.importDbBackup,
      lang === 'en' ? 'Paste the encrypted database payload string:' : 'एन्क्रिप्टेड डेटाबेस पेलोड स्ट्रिंग पेस्ट करें:',
      async (text) => {
        if (!text) return;
        const success = await importDatabaseDump(text);
        if (success) {
          Alert.alert(t.ok, lang === 'en' ? 'Database restored successfully. Please login again.' : 'डेटाबेस सफलतापूर्वक बहाल। पुनः लॉगिन करें।');
          await clearSession();
          navigation.replace('Login', { lang });
        } else {
          Alert.alert(t.error, lang === 'en' ? 'Invalid or corrupted backup string.' : 'अमान्य या दूषित बैकअप स्ट्रिंग।');
        }
      }
    );
  }

  async function handleLogout() {
    Alert.alert(
      lang === 'en' ? 'Confirm Logout' : 'लॉगआउट की पुष्टि करें',
      lang === 'en' ? 'Are you sure you want to log out?' : 'क्या आप लॉगआउट करना चाहते हैं?',
      [
        { text: t.cancel, style: 'cancel' },
        {
          text: t.ok,
          style: 'destructive',
          onPress: async () => {
            await clearSession();
            navigation.replace('Login', { lang });
          },
        },
      ]
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <VectorIcon name="arrow-left" color="#FFFFFF" size={24} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t.settingsTitle}</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Language Section */}
        <Text style={styles.sectionTitle}>{t.langSettings}</Text>
        <View style={styles.settingCard}>
          <View style={styles.langRow}>
            <TouchableOpacity
              style={[styles.langBtn, lang === 'en' && styles.langBtnActive]}
              onPress={() => handleLanguageChange('en')}>
              <Text style={[styles.langText, lang === 'en' && styles.langTextActive]}>English</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.langBtn, lang === 'hi' && styles.langBtnActive]}
              onPress={() => handleLanguageChange('hi')}>
              <Text style={[styles.langText, lang === 'hi' && styles.langTextActive]}>हिंदी</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Sync Settings */}
        <Text style={styles.sectionTitle}>{t.syncSettings}</Text>
        <View style={styles.settingCard}>
          <View style={styles.rowSetting}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>{t.autoSyncToggle}</Text>
              <Text style={styles.rowDesc}>Sync data in background when online.</Text>
            </View>
            <Switch
              value={autoSync}
              onValueChange={handleToggleAutoSync}
              trackColor={{ false: '#CBD5E1', true: '#FED7D7' }}
              thumbColor={autoSync ? '#E65F00' : '#64748B'}
            />
          </View>
          <View style={styles.divider} />
          <View style={styles.rowSetting}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>{t.wifiOnlyToggle}</Text>
              <Text style={styles.rowDesc}>Restrict database sync to Wi-Fi connection.</Text>
            </View>
            <Switch
              value={wifiOnly}
              onValueChange={handleToggleWifiOnly}
              trackColor={{ false: '#CBD5E1', true: '#FED7D7' }}
              thumbColor={wifiOnly ? '#E65F00' : '#64748B'}
            />
          </View>
          <View style={styles.divider} />
          <View style={styles.rowSetting}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>{t.bypassGeofence}</Text>
              <Text style={styles.rowDesc}>Bypass Geofence check to mark attendance from anywhere (Demo Mode).</Text>
            </View>
            <Switch
              value={bypassGeofence}
              onValueChange={handleToggleBypassGeofence}
              trackColor={{ false: '#CBD5E1', true: '#FED7D7' }}
              thumbColor={bypassGeofence ? '#E65F00' : '#64748B'}
            />
          </View>
        </View>

        {/* Storage Management */}
        <Text style={styles.sectionTitle}>{t.storageSettings}</Text>
        <View style={styles.settingCard}>
          <TouchableOpacity style={styles.actionRowBtn} onPress={handlePurgeRecords}>
            <VectorIcon name="sync" color="#E65F00" size={18} />
            <Text style={styles.actionRowBtnText}>{t.purgeSynced}</Text>
          </TouchableOpacity>
          <View style={styles.divider} />
          <TouchableOpacity style={styles.actionRowBtn} onPress={handleResetDatabase}>
            <VectorIcon name="alert" color="#E53E3E" size={18} />
            <Text style={[styles.actionRowBtnText, { color: '#E53E3E' }]}>{t.resetDb}</Text>
          </TouchableOpacity>
        </View>

        {/* Backup Settings */}
        <Text style={styles.sectionTitle}>{t.backupSettings}</Text>
        <View style={styles.settingCard}>
          <TouchableOpacity style={styles.actionRowBtn} onPress={handleExportBackup}>
            <VectorIcon name="document" color="#0F2537" size={18} />
            <Text style={styles.actionRowBtnText}>{t.exportDbBackup}</Text>
          </TouchableOpacity>
          <View style={styles.divider} />
          <TouchableOpacity style={styles.actionRowBtn} onPress={handleImportBackup}>
            <VectorIcon name="settings" color="#0F2537" size={18} />
            <Text style={styles.actionRowBtnText}>{t.importDbBackup}</Text>
          </TouchableOpacity>
        </View>

        {/* Logout Button */}
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <VectorIcon name="logout" color="#FFFFFF" size={18} />
          <Text style={styles.logoutBtnText}>
            {lang === 'en' ? 'Log Out Secure Session' : 'सुरक्षित सत्र लॉगआउट करें'}
          </Text>
        </TouchableOpacity>

        <View style={{ height: 40 }} />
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
  scroll: { padding: 16, gap: 12 },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F2537',
    marginTop: 8,
    textTransform: 'uppercase',
  },
  settingCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
  },
  langRow: {
    flexDirection: 'row',
    padding: 6,
    gap: 8,
  },
  langBtn: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 6,
    backgroundColor: '#F1F5F9',
  },
  langBtnActive: {
    backgroundColor: '#0F2537',
  },
  langText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#64748B',
  },
  langTextActive: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  rowSetting: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
  },
  rowTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1E293B',
  },
  rowDesc: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
    lineHeight: 14,
  },
  divider: {
    height: 1,
    backgroundColor: '#F1F5F9',
  },
  actionRowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
  },
  actionRowBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1E293B',
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#0F2537',
    paddingVertical: 16,
    borderRadius: 8,
    elevation: 2,
    marginTop: 16,
  },
  logoutBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
});
