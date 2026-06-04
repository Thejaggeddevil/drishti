import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { T, LangType } from '../utils/translations';
import VectorIcon from '../components/VectorIcon';

const DEPARTMENTS = [
  'Ministry of Road Transport & Highways',
  'Ministry of Jal Shakti',
  'Public Works Department (PWD)',
  'Municipal Corporation',
  'Department of Panchayati Raj',
  'Ministry of Health & Family Welfare',
];

const DESIGNATIONS = [
  'Executive Engineer',
  'Assistant Engineer',
  'Junior Engineer',
  'Section Officer',
  'Supervisor',
  'Technical Assistant',
  'Field Inspector',
];

export default function RegisterScreen({ navigation, route }: any) {
  const lang = route?.params?.lang || 'en';
  const t = T[lang as LangType];

  const [empId, setEmpId] = useState('');
  const [empName, setEmpName] = useState('');
  const [role, setRole] = useState<'EMPLOYEE' | 'OFFICER'>('EMPLOYEE');
  const [department, setDepartment] = useState(DEPARTMENTS[0]);
  const [designation, setDesignation] = useState(DESIGNATIONS[0]);
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');

  const [showDeptModal, setShowDeptModal] = useState(false);
  const [showDesgModal, setShowDesgModal] = useState(false);

  function validate(): boolean {
    const cleanId = empId.trim().toUpperCase();
    const idPrefix = role === 'EMPLOYEE' ? 'DL-' : 'OF-';
    
    if (!cleanId.startsWith(idPrefix) || cleanId.length < 5) {
      Alert.alert(t.errorTitle, t.empIdError);
      return false;
    }
    if (empName.trim().length < 3) {
      Alert.alert(t.errorTitle, t.nameError);
      return false;
    }
    if (pin.length !== 4 || !/^\d+$/.test(pin)) {
      Alert.alert(t.errorTitle, t.pinInvalid);
      return false;
    }
    if (pin !== confirmPin) {
      Alert.alert(t.errorTitle, t.pinMismatch);
      return false;
    }
    return true;
  }

  function handleRegister() {
    if (!validate()) return;

    // Navigate to FaceScan with isRegistering: true
    navigation.navigate('FaceScan', {
      lang,
      isRegistering: true,
      empId: empId.trim().toUpperCase(),
      empName: empName.trim(),
      role,
      department,
      designation,
      pin,
    });
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
          accessibilityLabel={t.back}>
          <VectorIcon name="arrow-left" color="#FFFFFF" size={24} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t.registerTitle}</Text>
        <View style={{ width: 24 }} />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled">
          
          <Text style={styles.subtitle}>{t.registerSubtitle}</Text>

          <View style={styles.formCard}>
            {/* Role Selection */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>{t.roleLabel}</Text>
              <View style={styles.roleContainer}>
                <TouchableOpacity
                  style={[styles.roleTab, role === 'EMPLOYEE' && styles.roleTabActive]}
                  onPress={() => setRole('EMPLOYEE')}>
                  <VectorIcon
                    name="user"
                    color={role === 'EMPLOYEE' ? '#FFFFFF' : '#64748B'}
                    size={18}
                  />
                  <Text style={[styles.roleTabText, role === 'EMPLOYEE' && styles.roleTabTextActive]}>
                    {t.roleEmployee}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.roleTab, role === 'OFFICER' && styles.roleTabActive]}
                  onPress={() => setRole('OFFICER')}>
                  <VectorIcon
                    name="shield"
                    color={role === 'OFFICER' ? '#FFFFFF' : '#64748B'}
                    size={18}
                  />
                  <Text style={[styles.roleTabText, role === 'OFFICER' && styles.roleTabTextActive]}>
                    {t.roleOfficer}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Employee ID */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>{t.empIdLabel}</Text>
              <TextInput
                style={styles.input}
                placeholder={role === 'EMPLOYEE' ? 'DL-2026-0001' : 'OF-2026-0001'}
                placeholderTextColor="#A0AEC0"
                value={empId}
                onChangeText={text => setEmpId(text)}
                autoCapitalize="characters"
                maxLength={15}
              />
            </View>

            {/* Full Name */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>{t.nameLabel}</Text>
              <TextInput
                style={styles.input}
                placeholder={t.namePlaceholder}
                placeholderTextColor="#A0AEC0"
                value={empName}
                onChangeText={setEmpName}
                autoCapitalize="words"
                maxLength={50}
              />
            </View>

            {/* Department (Select) */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>{t.deptLabel}</Text>
              <TouchableOpacity
                style={styles.selectBtn}
                onPress={() => setShowDeptModal(true)}>
                <Text style={styles.selectBtnText}>{department}</Text>
                <VectorIcon name="filter" color="#64748B" size={16} />
              </TouchableOpacity>
            </View>

            {/* Designation (Select) */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>{t.desgLabel}</Text>
              <TouchableOpacity
                style={styles.selectBtn}
                onPress={() => setShowDesgModal(true)}>
                <Text style={styles.selectBtnText}>{designation}</Text>
                <VectorIcon name="settings" color="#64748B" size={16} />
              </TouchableOpacity>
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
                keyboardType="numeric"
                secureTextEntry
                maxLength={4}
              />
            </View>

            {/* Confirm PIN */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>{t.confirmPinLabel}</Text>
              <TextInput
                style={styles.input}
                placeholder="****"
                placeholderTextColor="#A0AEC0"
                value={confirmPin}
                onChangeText={setConfirmPin}
                keyboardType="numeric"
                secureTextEntry
                maxLength={4}
              />
            </View>
          </View>

          {/* Secure Note */}
          <View style={styles.secureNote}>
            <VectorIcon name="lock" color="#854F0B" size={18} />
            <Text style={styles.secureText}>{t.secureNote}</Text>
          </View>

          <TouchableOpacity style={styles.registerBtn} onPress={handleRegister}>
            <Text style={styles.registerBtnText}>{t.registerBtn}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.loginLink}
            onPress={() => navigation.navigate('Login', { lang })}>
            <Text style={styles.loginLinkText}>{t.alreadyRegistered}</Text>
          </TouchableOpacity>

          <View style={{ height: 40 }} />
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Custom Picker Modals */}
      {showDeptModal && (
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{t.deptLabel}</Text>
            <ScrollView style={styles.modalScroll}>
              {DEPARTMENTS.map((dept, i) => (
                <TouchableOpacity
                  key={i}
                  style={styles.modalItem}
                  onPress={() => {
                    setDepartment(dept);
                    setShowDeptModal(false);
                  }}>
                  <Text style={styles.modalItemText}>{dept}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TouchableOpacity
              style={styles.modalCloseBtn}
              onPress={() => setShowDeptModal(false)}>
              <Text style={styles.modalCloseBtnText}>{t.cancel}</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {showDesgModal && (
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{t.desgLabel}</Text>
            <ScrollView style={styles.modalScroll}>
              {DESIGNATIONS.map((desg, i) => (
                <TouchableOpacity
                  key={i}
                  style={styles.modalItem}
                  onPress={() => {
                    setDesignation(desg);
                    setShowDesgModal(false);
                  }}>
                  <Text style={styles.modalItemText}>{desg}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TouchableOpacity
              style={styles.modalCloseBtn}
              onPress={() => setShowDesgModal(false)}>
              <Text style={styles.modalCloseBtnText}>{t.cancel}</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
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
  scroll: { padding: 20, gap: 16 },
  subtitle: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    marginBottom: 8,
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    gap: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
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
  roleContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  roleTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#F1F5F9',
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  roleTabActive: {
    backgroundColor: '#0F2537',
    borderColor: '#0F2537',
  },
  roleTabText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#64748B',
  },
  roleTabTextActive: {
    color: '#FFFFFF',
  },
  selectBtn: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  selectBtnText: {
    fontSize: 14,
    color: '#1E293B',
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
  registerBtn: {
    backgroundColor: '#0F2537',
    borderRadius: 8,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 10,
  },
  registerBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
  loginLink: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  loginLinkText: {
    color: '#E65F00',
    fontSize: 13,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  // Modal styles
  modalOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    width: '100%',
    maxHeight: '80%',
    gap: 16,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0F2537',
    textAlign: 'center',
  },
  modalScroll: {
    maxHeight: 250,
  },
  modalItem: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderColor: '#F1F5F9',
  },
  modalItemText: {
    fontSize: 14,
    color: '#1E293B',
  },
  modalCloseBtn: {
    backgroundColor: '#F1F5F9',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  modalCloseBtnText: {
    color: '#64748B',
    fontSize: 14,
    fontWeight: '600',
  },
});
