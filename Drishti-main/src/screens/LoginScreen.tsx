import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { T, LangType } from '../utils/translations';
import { getEmployeeProfile, verifyUserPIN, updateLastLogin, addAuditLog } from '../utils/storage';
import { createSession } from '../utils/session';
import VectorIcon from '../components/VectorIcon';

export default function LoginScreen({ navigation, route }: any) {
  const lang = route?.params?.lang || 'en';
  const t = T[lang as LangType];

  const [empId, setEmpId] = useState('');
  const [pin, setPin] = useState('');
  const [validating, setValidating] = useState(false);

  function validate(): boolean {
    const cleanId = empId.trim().toUpperCase();
    if (!cleanId.startsWith('DL-') && !cleanId.startsWith('OF-')) {
      Alert.alert(t.errorTitle, t.empIdError);
      return false;
    }
    if (pin.length !== 4 || !/^\d+$/.test(pin)) {
      Alert.alert(t.errorTitle, t.pinInvalid);
      return false;
    }
    return true;
  }

  async function handleLogin() {
    if (!validate()) return;
    setValidating(true);

    try {
      const cleanId = empId.trim().toUpperCase();
      const profile = await getEmployeeProfile(cleanId);

      if (!profile) {
        Alert.alert(t.errorTitle, lang === 'en' ? 'User not found in local database.' : 'उपयोगकर्ता स्थानीय डेटाबेस में नहीं मिला।');
        setValidating(false);
        return;
      }

      const match = await verifyUserPIN(cleanId, pin);
      if (match) {
        // Create active session
        await createSession({
          empId: profile.empId,
          empName: profile.empName,
          role: profile.role,
          department: profile.department,
          designation: profile.designation,
          loginTime: new Date().toISOString(),
        });

        // Update last login timestamp in SQLite
        await updateLastLogin(cleanId);

        setValidating(false);
        // Clear inputs
        setEmpId('');
        setPin('');
        
        // Go to Dashboard
        navigation.replace('Dashboard', { lang });
      } else {
        setValidating(false);
        // Alert already generated inside verifyUserPIN audit logs
      }
    } catch (e) {
      console.log('Login error:', e);
      setValidating(false);
      Alert.alert(t.error, 'An error occurred during login. Please try again.');
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{t.loginTitle}</Text>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled">

          {/* Offline Badge */}
          <View style={styles.offlineBadge}>
            <View style={styles.greenDot} />
            <Text style={styles.offlineText}>{t.offline}</Text>
          </View>

          {/* Logo/Icon section */}
          <View style={styles.avatarContainer}>
            <View style={styles.avatar}>
              <VectorIcon name="user" color="#0F2537" size={40} />
            </View>
            <Text style={styles.subtitle}>{t.loginSubtitle}</Text>
          </View>

          {/* Form */}
          <View style={styles.formCard}>
            {/* Employee ID */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>{t.empIdLabel}</Text>
              <TextInput
                style={styles.input}
                placeholder={t.empIdPlaceholder}
                placeholderTextColor="#A0AEC0"
                value={empId}
                onChangeText={text => setEmpId(text)}
                autoCapitalize="characters"
                maxLength={15}
              />
            </View>

            {/* PIN */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>{t.pinLabel}</Text>
              <TextInput
                style={styles.input}
                placeholder="****"
                placeholderTextColor="#A0AEC0"
                value={pin}
                onChangeText={setPin}
                secureTextEntry
                keyboardType="numeric"
                maxLength={4}
              />
            </View>
          </View>

          {/* Secure Note */}
          <View style={styles.secureNote}>
            <VectorIcon name="lock" color="#854F0B" size={18} />
            <Text style={styles.secureText}>{t.secureNote}</Text>
          </View>

          {/* Login Button */}
          <TouchableOpacity
            style={[styles.loginBtn, validating && styles.loginBtnDisabled]}
            onPress={handleLogin}
            disabled={validating}>
            {validating ? (
              <View style={styles.loadingRow}>
                <ActivityIndicator color="#FFFFFF" size="small" />
                <Text style={styles.loginBtnText}>{t.validating}</Text>
              </View>
            ) : (
              <Text style={styles.loginBtnText}>{t.loginBtn}</Text>
            )}
          </TouchableOpacity>

          {/* Register Link */}
          <TouchableOpacity
            style={styles.registerLink}
            onPress={() => navigation.navigate('Register', { lang })}>
            <Text style={styles.registerLinkText}>{t.notRegistered}</Text>
          </TouchableOpacity>

          <View style={{ height: 30 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F7FA' },
  header: {
    backgroundColor: '#0F2537',
    paddingVertical: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
  scroll: { padding: 20, gap: 16 },
  offlineBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#E8F8F0',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    alignSelf: 'center',
    borderWidth: 1,
    borderColor: '#C6F6D5',
  },
  greenDot: { width: 8, height: 8, backgroundColor: '#38A169', borderRadius: 4 },
  offlineText: { color: '#276749', fontSize: 12, fontWeight: '600' },
  avatarContainer: { alignItems: 'center', gap: 10, marginTop: 10 },
  avatar: {
    width: 80,
    height: 80,
    backgroundColor: '#E2E8F0',
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#0F2537',
  },
  subtitle: { fontSize: 13, color: '#64748B', textAlign: 'center' },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    gap: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    elevation: 1,
    shadowColor: '#000',
    shadowOpacity: 0.03,
    shadowOffset: { width: 0, height: 1 },
    shadowRadius: 2,
  },
  inputGroup: { gap: 6 },
  inputLabel: { fontSize: 13, fontWeight: '600', color: '#0F2537' },
  input: {
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: '#1E293B',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  secureNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFF8F0',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FEEBC8',
  },
  secureText: { fontSize: 11, color: '#854F0B', flex: 1, lineHeight: 15 },
  loginBtn: {
    backgroundColor: '#0F2537',
    borderRadius: 8,
    paddingVertical: 16,
    alignItems: 'center',
  },
  loginBtnDisabled: { backgroundColor: '#94A3B8' },
  loginBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
  loadingRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  registerLink: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  registerLinkText: {
    color: '#E65F00',
    fontSize: 13,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
});