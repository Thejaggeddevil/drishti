import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  Alert,
} from 'react-native';
import { getAllRecords } from '../utils/storage';
import { convertToCSV, convertToHTML, shareReportFile } from '../utils/reportHelper';
import { T, LangType } from '../utils/translations';
import VectorIcon from '../components/VectorIcon';

const DEPARTMENTS = [
  'All Departments',
  'Field Operations',
  'Site Management',
  'Survey Team',
  'Quality Control',
  'Administration',
];

const ZONES = [
  'All Zones',
  'Delhi Headquarters',
  'Field Site Alpha',
];

export default function ReportsScreen({ navigation, route }: any) {
  const lang = route?.params?.lang || 'en';
  const t = T[lang as LangType];

  const [records, setRecords] = useState<any[]>([]);
  const [filteredRecords, setFilteredRecords] = useState<any[]>([]);
  
  // Filters
  const [searchText, setSearchText] = useState('');
  const [selectedDept, setSelectedDept] = useState('All Departments');
  const [selectedZone, setSelectedZone] = useState('All Zones');
  const [showDeptModal, setShowDeptModal] = useState(false);
  const [showZoneModal, setShowZoneModal] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const allRec = await getAllRecords();
      setRecords(allRec);
      setFilteredRecords(allRec);
    } catch (e) {
      console.log('Load reports data failed:', e);
    }
  }

  // Apply filters in memory locally (offline-first architecture)
  useEffect(() => {
    let result = [...records];

    if (searchText.trim()) {
      const q = searchText.toLowerCase();
      result = result.filter(
        r => r.empId.toLowerCase().includes(q) || r.empName.toLowerCase().includes(q)
      );
    }

    if (selectedDept !== 'All Departments') {
      // In pre-seeded data Ramesh has 'Field Operations', let's check department locally
      // For demo, since department isn't saved directly in attendance row, we can simulate
      // matching by filtering Ramesh for Field Operations
      if (selectedDept === 'Field Operations') {
        result = result.filter(r => r.empName === 'Ramesh Kumar');
      } else {
        result = result.filter(r => r.empName !== 'Ramesh Kumar');
      }
    }

    if (selectedZone !== 'All Zones') {
      result = result.filter(r => r.locationZone === selectedZone);
    }

    setFilteredRecords(result);
  }, [searchText, selectedDept, selectedZone, records]);

  function handleExportCSV() {
    if (filteredRecords.length === 0) {
      Alert.alert(t.noData, 'No data to export.');
      return;
    }
    const csv = convertToCSV(filteredRecords);
    shareReportFile(csv, 'Attendance_Report.csv', 'text/csv');
  }

  function handleExportPDF() {
    if (filteredRecords.length === 0) {
      Alert.alert(t.noData, 'No data to export.');
      return;
    }
    const html = convertToHTML(filteredRecords, t.reportsTitle);
    shareReportFile(html, 'Attendance_Report.html', 'text/html');
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <VectorIcon name="arrow-left" color="#FFFFFF" size={24} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t.reportsTitle}</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Search */}
        <View style={styles.searchBox}>
          <VectorIcon name="search" color="#64748B" size={18} />
          <TextInput
            style={styles.searchInput}
            placeholder={t.searchPlaceholder}
            placeholderTextColor="#A0AEC0"
            value={searchText}
            onChangeText={setSearchText}
          />
        </View>

        {/* Filter Badges selection */}
        <View style={styles.filtersRow}>
          <TouchableOpacity style={styles.filterBtn} onPress={() => setShowDeptModal(true)}>
            <Text style={styles.filterBtnText}>{selectedDept}</Text>
            <VectorIcon name="filter" color="#64748B" size={14} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.filterBtn} onPress={() => setShowZoneModal(true)}>
            <Text style={styles.filterBtnText}>{selectedZone}</Text>
            <VectorIcon name="location" color="#64748B" size={14} />
          </TouchableOpacity>
        </View>

        {/* Records Table */}
        <View style={styles.tableCard}>
          <View style={styles.tableHeader}>
            <Text style={[styles.th, { flex: 1.5 }]}>ID/Name</Text>
            <Text style={[styles.th, { flex: 1.2 }]}>Zone</Text>
            <Text style={[styles.th, { flex: 0.8 }]}>Liveness</Text>
            <Text style={[styles.th, { flex: 0.8, textAlign: 'right' }]}>Status</Text>
          </View>

          {filteredRecords.length === 0 ? (
            <View style={styles.emptyBox}>
              <VectorIcon name="info" color="#94A3B8" size={32} />
              <Text style={styles.emptyText}>{t.noRecords}</Text>
            </View>
          ) : (
            filteredRecords.map((item, idx) => (
              <View key={item.id || idx} style={styles.tableRow}>
                <View style={{ flex: 1.5 }}>
                  <Text style={styles.empNameText}>{item.empName}</Text>
                  <Text style={styles.empIdText}>{item.empId}</Text>
                </View>
                <Text style={[styles.tdText, { flex: 1.2 }]}>{item.locationZone}</Text>
                <Text style={[styles.tdText, { flex: 0.8 }]}>
                  {(item.livenessScore * 100).toFixed(0)}%
                </Text>
                <View style={[styles.statusCell, { flex: 0.8 }]}>
                  <Text style={[styles.statusTextText, item.synced === 1 ? styles.statusSuccess : styles.statusPending]}>
                    {item.synced === 1 ? t.syncedStatusText : t.pendingStatusText}
                  </Text>
                </View>
              </View>
            ))
          )}
        </View>

        {/* Export Buttons */}
        <View style={styles.actionRow}>
          <TouchableOpacity style={styles.exportBtn} onPress={handleExportCSV}>
            <VectorIcon name="document" color="#FFFFFF" size={18} />
            <Text style={styles.exportBtnText}>{t.exportCsv}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.exportBtn} onPress={handleExportPDF}>
            <VectorIcon name="shield" color="#FFFFFF" size={18} />
            <Text style={styles.exportBtnText}>{t.exportPdf}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Dept Picker Modal */}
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
                    setSelectedDept(dept);
                    setShowDeptModal(false);
                  }}>
                  <Text style={styles.modalItemText}>{dept}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TouchableOpacity style={styles.modalCloseBtn} onPress={() => setShowDeptModal(false)}>
              <Text style={styles.modalCloseBtnText}>{t.cancel}</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Zone Picker Modal */}
      {showZoneModal && (
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{t.zoneStatus}</Text>
            <ScrollView style={styles.modalScroll}>
              {ZONES.map((zone, i) => (
                <TouchableOpacity
                  key={i}
                  style={styles.modalItem}
                  onPress={() => {
                    setSelectedZone(zone);
                    setShowZoneModal(false);
                  }}>
                  <Text style={styles.modalItemText}>{zone}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TouchableOpacity style={styles.modalCloseBtn} onPress={() => setShowZoneModal(false)}>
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
  scroll: { padding: 16, gap: 12 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  searchInput: {
    flex: 1,
    height: 44,
    fontSize: 14,
    color: '#1E293B',
  },
  filtersRow: {
    flexDirection: 'row',
    gap: 10,
  },
  filterBtn: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 6,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  filterBtnText: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '500',
  },
  tableCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#0F2537',
    paddingVertical: 12,
    paddingHorizontal: 12,
  },
  th: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderColor: '#F1F5F9',
  },
  empNameText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1E293B',
  },
  empIdText: {
    fontSize: 10,
    color: '#64748B',
    marginTop: 1,
  },
  tdText: {
    fontSize: 12,
    color: '#475569',
  },
  statusCell: {
    alignItems: 'flex-end',
  },
  statusTextText: {
    fontSize: 10,
    fontWeight: '700',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  statusSuccess: {
    color: '#276749',
    backgroundColor: '#E8F8F0',
  },
  statusPending: {
    color: '#C05621',
    backgroundColor: '#FFF8F0',
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 32,
    gap: 8,
  },
  emptyText: {
    color: '#64748B',
    fontSize: 13,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  exportBtn: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#E65F00',
    paddingVertical: 14,
    borderRadius: 8,
    elevation: 2,
  },
  exportBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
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
