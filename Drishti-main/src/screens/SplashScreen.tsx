import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ActivityIndicator,
} from 'react-native';
import { T } from '../utils/translations';
import { initDB } from '../utils/storage';
import { loadActiveSession } from '../utils/session';
import VectorIcon from '../components/VectorIcon';

export default function SplashScreen({ navigation }: any) {
  const [lang, setLang] = useState<'en' | 'hi'>('en');
  const [loading, setLoading] = useState(true);
  const t = T[lang];

  useEffect(() => {
    initialize();
  }, []);

  async function initialize() {
    try {
      // Initialize database schemas and seeds
      await initDB();
      
      // Look for active session
      const session = await loadActiveSession();
      setLoading(false);

      if (session) {
        // Active session exists, redirect to App PIN Lock screen
        navigation.replace('AppLock', { lang });
      }
    } catch (e) {
      console.log('DB init failed on Splash:', e);
      setLoading(false);
    }
  }

  function handleProceed() {
    navigation.replace('Login', { lang });
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Top Blue Section */}
      <View style={styles.topSection}>
        <View style={styles.logoCircle}>
          <VectorIcon name="eye" color="#FFFFFF" size={48} />
        </View>
        <Text style={styles.appName}>{t.appName}</Text>
        <Text style={styles.tagline}>{t.tagline}</Text>
      </View>

      {/* Bottom White Section */}
      <View style={styles.bottomSection}>
        {/* Language Toggle */}
        <View style={styles.langRow}>
          <TouchableOpacity
            style={[styles.langBtn, lang === 'en' && styles.langBtnActive]}
            onPress={() => setLang('en')}>
            <Text style={[styles.langText, lang === 'en' && styles.langTextActive]}>
              English
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.langBtn, lang === 'hi' && styles.langBtnActive]}
            onPress={() => setLang('hi')}>
            <Text style={[styles.langText, lang === 'hi' && styles.langTextActive]}>
              हिंदी
            </Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <ActivityIndicator size="large" color="#0F2537" style={styles.loader} />
        ) : (
          <TouchableOpacity style={styles.loginBtn} onPress={handleProceed}>
            <Text style={styles.loginBtnText}>{t.loginBtn}</Text>
          </TouchableOpacity>
        )}

        {/* Offline Badge */}
        <View style={styles.offlineBadge}>
          <View style={styles.greenDot} />
          <Text style={styles.offlineText}>{t.offline}</Text>
        </View>

        <Text style={styles.poweredBy}>{t.poweredBy}</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F2537',
  },
  topSection: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  logoCircle: {
    width: 90,
    height: 90,
    backgroundColor: '#E65F00',
    borderRadius: 45,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 6,
  },
  appName: {
    fontSize: 34,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 6,
  },
  tagline: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.7)',
    letterSpacing: 1,
    textAlign: 'center',
    paddingHorizontal: 40,
    lineHeight: 18,
  },
  bottomSection: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 28,
    paddingVertical: 32,
    gap: 20,
    alignItems: 'center',
  },
  langRow: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 10,
    padding: 4,
    width: '100%',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  langBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  langBtnActive: { backgroundColor: '#0F2537' },
  langText: { fontSize: 14, color: '#64748B', fontWeight: '500' },
  langTextActive: { color: '#FFFFFF', fontWeight: '600' },
  loader: {
    marginVertical: 12,
  },
  loginBtn: {
    backgroundColor: '#0F2537',
    borderRadius: 10,
    paddingVertical: 16,
    width: '100%',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
  },
  loginBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
  offlineBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#E8F8F0',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#C6F6D5',
  },
  greenDot: {
    width: 8,
    height: 8,
    backgroundColor: '#38A169',
    borderRadius: 4,
  },
  offlineText: { fontSize: 12, color: '#276749', fontWeight: '600' },
  poweredBy: { fontSize: 11, color: '#94A3B8', marginTop: 4 },
});