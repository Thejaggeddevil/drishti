import SQLite from 'react-native-sqlite-storage';
import { DB_CONFIG, TABLES, CREATE_TABLES_SQL, DEFAULT_CONFIG } from '../database/dbConfig';
import { encryptRecord, decryptRecord, hashEmpId } from './encryptionHelper';
import Aes from 'react-native-aes-crypto';

SQLite.enablePromise(true);

export interface AttendanceRecord {
  id?: number;
  empId: string;
  empName: string;
  timestamp: string;
  latitude: number;
  longitude: number;
  locationZone: string;
  livenessScore: number;
  photoPath: string;
  synced: number;
  encryptedHash?: string;
  deviceId?: string;
  shiftId?: string;
}

export interface AuditLog {
  id?: number;
  timestamp: string;
  eventType: string;
  userId: string;
  details: string;
  severity: 'INFO' | 'WARNING' | 'CRITICAL';
}

export interface SyncHistoryRecord {
  id?: number;
  syncedAt: string;
  recordCount: number;
  status: 'SUCCESS' | 'FAILED';
  errorMessage?: string | null;
  responsePayload?: string | null;
}

export interface SyncQueueItem {
  id?: number;
  action: string;
  payload: string;
  createdAt: string;
  retries: number;
  status: 'PENDING' | 'FAILED';
}

// ─── Open DB ───
export async function openDB() {
  return await SQLite.openDatabase({
    name: DB_CONFIG.name,
    location: DB_CONFIG.location,
  });
}

// ─── Init All Tables & Seed Data ───
export async function initDB(): Promise<void> {
  const db = await openDB();

  // Create tables in correct order
  await db.executeSql(CREATE_TABLES_SQL.ATTENDANCE);
  await db.executeSql(CREATE_TABLES_SQL.EMPLOYEES);
  await db.executeSql(CREATE_TABLES_SQL.SYNC_LOG);
  await db.executeSql(CREATE_TABLES_SQL.SYNC_QUEUE);
  await db.executeSql(CREATE_TABLES_SQL.SYNC_HISTORY);
  await db.executeSql(CREATE_TABLES_SQL.AUDIT_LOGS);
  await db.executeSql(CREATE_TABLES_SQL.APP_CONFIG);

  // Insert default config if not exists
  for (const [key, value] of Object.entries(DEFAULT_CONFIG)) {
    await db.executeSql(
      `INSERT OR IGNORE INTO ${TABLES.APP_CONFIG} (key, value, updatedAt)
       VALUES (?, ?, ?)`,
      [key, value, new Date().toISOString()],
    );
  }

  // Seed default demo employees & officers if table is empty
  const [empCheck] = await db.executeSql(`SELECT COUNT(*) as count FROM ${TABLES.EMPLOYEES}`);
  if (empCheck.rows.item(0).count === 0) {
    const dummyEmbedding = Array.from({ length: 128 }, () => Math.random());
    const hashedPin = await Aes.sha256('1234'); // Default PIN for all seeded users
    const encryptedEmpEmbedding = await encryptRecord(dummyEmbedding);

    // Seed default employee
    await db.executeSql(
      `INSERT INTO ${TABLES.EMPLOYEES} (empId, empName, department, designation, faceEmbedding, role, pin, isActive, createdAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)`,
      [
        'DL-2024-0042',
        'Ramesh Kumar',
        'Field Operations',
        'Supervisor',
        encryptedEmpEmbedding,
        'EMPLOYEE',
        hashedPin,
        new Date().toISOString(),
      ]
    );

    // Seed default officer
    await db.executeSql(
      `INSERT INTO ${TABLES.EMPLOYEES} (empId, empName, department, designation, faceEmbedding, role, pin, isActive, createdAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)`,
      [
        'OF-2024-0001',
        'Dr. Alok Sharma',
        'Quality Control',
        'Executive Engineer',
        encryptedEmpEmbedding,
        'OFFICER',
        hashedPin,
        new Date().toISOString(),
      ]
    );

    // Write system audit log for seeding
    await addAuditLog({
      timestamp: new Date().toISOString(),
      eventType: 'DB_INIT_SEED',
      userId: 'SYSTEM',
      details: 'Database initialized and seeded with default demo employee and officer profiles (biometrics encrypted).',
      severity: 'INFO',
    });
  }
}

// ─── Save Attendance with Encryption ───
export async function saveAttendance(record: AttendanceRecord): Promise<void> {
  const db = await openDB();

  // Encrypt sensitive fields
  const encryptedHash = await encryptRecord({
    empId: record.empId,
    timestamp: record.timestamp,
    latitude: record.latitude,
    longitude: record.longitude,
    livenessScore: record.livenessScore,
  });

  // Hash empId for extra privacy
  const hashedEmpId = await hashEmpId(record.empId);

  await db.executeSql(
    `INSERT INTO ${TABLES.ATTENDANCE}
      (empId, empName, timestamp, latitude, longitude,
       locationZone, livenessScore, photoPath, synced,
       encryptedHash, deviceId, shiftId)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?)`,
    [
      record.empId,
      record.empName,
      record.timestamp,
      record.latitude,
      record.longitude,
      record.locationZone,
      record.livenessScore,
      record.photoPath,
      encryptedHash,
      `DRISHTI_${hashedEmpId.substring(0, 8)}`,
      record.shiftId || 'DEFAULT',
    ],
  );

  // Push to sync queue for background syncing
  await addSyncQueueItem({
    action: 'UPLOAD_ATTENDANCE',
    payload: JSON.stringify({
      empId: record.empId,
      empName: record.empName,
      timestamp: record.timestamp,
      latitude: record.latitude,
      longitude: record.longitude,
      locationZone: record.locationZone,
      livenessScore: record.livenessScore,
      photoPath: record.photoPath,
      deviceId: `DRISHTI_${hashedEmpId.substring(0, 8)}`,
      shiftId: record.shiftId || 'DEFAULT',
    }),
  });

  // Log to audit logs
  await addAuditLog({
    timestamp: new Date().toISOString(),
    eventType: 'ATTENDANCE_MARKED',
    userId: record.empId,
    details: `Attendance marked successfully at ${record.locationZone} with liveness ${record.livenessScore}.`,
    severity: 'INFO',
  });
}

// ─── Get All Unsynced Records ───
export async function getUnsyncedRecords(): Promise<AttendanceRecord[]> {
  const db = await openDB();
  const [result] = await db.executeSql(
    `SELECT * FROM ${TABLES.ATTENDANCE}
     WHERE synced = 0
     ORDER BY timestamp DESC`,
  );
  const records: AttendanceRecord[] = [];
  for (let i = 0; i < result.rows.length; i++) {
    records.push(result.rows.item(i));
  }
  return records;
}

// ─── Get All Records for Dashboard ───
export async function getAllRecords(): Promise<AttendanceRecord[]> {
  const db = await openDB();
  const [result] = await db.executeSql(
    `SELECT * FROM ${TABLES.ATTENDANCE}
     ORDER BY timestamp DESC
     LIMIT 50`,
  );
  const records: AttendanceRecord[] = [];
  for (let i = 0; i < result.rows.length; i++) {
    records.push(result.rows.item(i));
  }
  return records;
}

// ─── Mark Records as Synced ───
export async function markAsSynced(ids: number[]): Promise<void> {
  const db = await openDB();
  const placeholders = ids.map(() => '?').join(',');
  await db.executeSql(
    `UPDATE ${TABLES.ATTENDANCE}
     SET synced = 1
     WHERE id IN (${placeholders})`,
    ids,
  );
}

// ─── Purge Synced Records ───
export async function purgeSyncedRecords(): Promise<void> {
  const db = await openDB();
  await db.executeSql(
    `DELETE FROM ${TABLES.ATTENDANCE} WHERE synced = 1`,
  );
}

// ─── Today's Count ───
export async function getTodayCount(): Promise<number> {
  const db = await openDB();
  const today = new Date().toISOString().split('T')[0];
  const [result] = await db.executeSql(
    `SELECT COUNT(*) as count FROM ${TABLES.ATTENDANCE}
     WHERE timestamp LIKE ?`,
    [`${today}%`],
  );
  return result.rows.item(0).count;
}

// ─── Get App Config Value ───
export async function getConfig(key: string): Promise<string | null> {
  const db = await openDB();
  const [result] = await db.executeSql(
    `SELECT value FROM ${TABLES.APP_CONFIG} WHERE key = ?`,
    [key],
  );
  if (result.rows.length > 0) {
    return result.rows.item(0).value;
  }
  return null;
}

// ─── Set App Config Value ───
export async function setConfig(key: string, value: string): Promise<void> {
  const db = await openDB();
  await db.executeSql(
    `INSERT OR REPLACE INTO ${TABLES.APP_CONFIG} (key, value, updatedAt)
     VALUES (?, ?, ?)`,
    [key, value, new Date().toISOString()],
  );
}

// ─── Save Employee (Registration) ───
export async function saveEmployee(
  empId: string,
  empName: string,
  department: string,
  designation: string,
  faceEmbedding: number[],
  role: 'EMPLOYEE' | 'OFFICER' = 'EMPLOYEE',
  pin: string
): Promise<void> {
  const db = await openDB();
  const hashedPin = await Aes.sha256(pin);
  const encryptedEmbedding = await encryptRecord(faceEmbedding);

  await db.executeSql(
    `INSERT OR REPLACE INTO ${TABLES.EMPLOYEES}
      (empId, empName, department, designation, faceEmbedding, role, pin, isActive, createdAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)`,
    [
      empId.trim().toUpperCase(),
      empName.trim(),
      department,
      designation,
      encryptedEmbedding,
      role,
      hashedPin,
      new Date().toISOString(),
    ],
  );

  // Log to audit logs
  await addAuditLog({
    timestamp: new Date().toISOString(),
    eventType: 'USER_REGISTERED',
    userId: empId,
    details: `User registered successfully with role ${role} in department ${department}.`,
    severity: 'INFO',
  });
}

// ─── Get Employee Profile ───
export async function getEmployeeProfile(empId: string): Promise<any | null> {
  const db = await openDB();
  const [result] = await db.executeSql(
    `SELECT * FROM ${TABLES.EMPLOYEES} WHERE empId = ?`,
    [empId.trim().toUpperCase()],
  );
  if (result.rows.length > 0) {
    const item = result.rows.item(0);
    let faceEmbedding = [];
    try {
      faceEmbedding = (await decryptRecord(item.faceEmbedding)) as number[];
    } catch {
      try {
        faceEmbedding = JSON.parse(item.faceEmbedding || '[]');
      } catch {
        faceEmbedding = [];
      }
    }
    return {
      ...item,
      faceEmbedding,
    };
  }
  return null;
}

// ─── Update Employee Profile ───
export async function updateEmployeeProfile(
  empId: string,
  empName: string,
  department: string,
  designation: string
): Promise<void> {
  const db = await openDB();
  await db.executeSql(
    `UPDATE ${TABLES.EMPLOYEES}
     SET empName = ?, department = ?, designation = ?
     WHERE empId = ?`,
    [empName.trim(), department, designation, empId.toUpperCase()]
  );

  await addAuditLog({
    timestamp: new Date().toISOString(),
    eventType: 'PROFILE_UPDATED',
    userId: empId,
    details: `Profile details updated locally.`,
    severity: 'INFO',
  });
}

// ─── Get All Employees ───
export async function getAllEmployees(): Promise<any[]> {
  const db = await openDB();
  const [result] = await db.executeSql(
    `SELECT * FROM ${TABLES.EMPLOYEES} WHERE isActive = 1`,
  );
  const employees = [];
  for (let i = 0; i < result.rows.length; i++) {
    const emp = result.rows.item(i);
    let faceEmbedding = [];
    try {
      faceEmbedding = (await decryptRecord(emp.faceEmbedding)) as number[];
    } catch {
      try {
        faceEmbedding = JSON.parse(emp.faceEmbedding || '[]');
      } catch {
        faceEmbedding = [];
      }
    }
    emp.faceEmbedding = faceEmbedding;
    employees.push(emp);
  }
  return employees;
}

// ─── Verify User PIN ───
export async function verifyUserPIN(empId: string, pin: string): Promise<boolean> {
  const db = await openDB();
  const hashedInput = await Aes.sha256(pin);

  const [result] = await db.executeSql(
    `SELECT pin FROM ${TABLES.EMPLOYEES} WHERE empId = ?`,
    [empId.toUpperCase()]
  );

  if (result.rows.length > 0) {
    const savedPin = result.rows.item(0).pin;
    const matched = savedPin === hashedInput;

    await addAuditLog({
      timestamp: new Date().toISOString(),
      eventType: matched ? 'PIN_VERIFY_SUCCESS' : 'PIN_VERIFY_FAIL',
      userId: empId,
      details: matched ? 'User unlocked app via PIN.' : 'Incorrect PIN lock attempt.',
      severity: matched ? 'INFO' : 'WARNING',
    });

    return matched;
  }
  return false;
}

// ─── Update User PIN ───
export async function updateUserPIN(empId: string, newPin: string): Promise<void> {
  const db = await openDB();
  const hashedPin = await Aes.sha256(newPin);

  await db.executeSql(
    `UPDATE ${TABLES.EMPLOYEES} SET pin = ? WHERE empId = ?`,
    [hashedPin, empId.toUpperCase()]
  );

  await addAuditLog({
    timestamp: new Date().toISOString(),
    eventType: 'PIN_CHANGED',
    userId: empId,
    details: 'Security PIN updated.',
    severity: 'INFO',
  });
}

// ─── Update Last Login ───
export async function updateLastLogin(empId: string): Promise<void> {
  const db = await openDB();
  const now = new Date().toISOString();
  await db.executeSql(
    `UPDATE ${TABLES.EMPLOYEES} SET lastLogin = ? WHERE empId = ?`,
    [now, empId.toUpperCase()]
  );
}

// ─── Audit Logger ───
export async function addAuditLog(log: AuditLog): Promise<void> {
  try {
    const db = await openDB();
    await db.executeSql(
      `INSERT INTO ${TABLES.AUDIT_LOGS} (timestamp, eventType, userId, details, severity)
       VALUES (?, ?, ?, ?, ?)`,
      [log.timestamp, log.eventType, log.userId, log.details, log.severity]
    );
  } catch (err) {
    console.log('Audit log write error:', err);
  }
}

// ─── Get Audit Logs ───
export async function getAuditLogs(limit: number = 100): Promise<AuditLog[]> {
  const db = await openDB();
  const [result] = await db.executeSql(
    `SELECT * FROM ${TABLES.AUDIT_LOGS} ORDER BY timestamp DESC LIMIT ?`,
    [limit]
  );
  const logs: AuditLog[] = [];
  for (let i = 0; i < result.rows.length; i++) {
    logs.push(result.rows.item(i));
  }
  return logs;
}

// ─── Clear Audit Logs ───
export async function clearAuditLogs(): Promise<void> {
  const db = await openDB();
  await db.executeSql(`DELETE FROM ${TABLES.AUDIT_LOGS}`);
}

// ─── Sync Queue: Add Item ───
export async function addSyncQueueItem(item: { action: string; payload: string }): Promise<void> {
  const db = await openDB();
  await db.executeSql(
    `INSERT INTO ${TABLES.SYNC_QUEUE} (action, payload, createdAt, retries, status)
     VALUES (?, ?, ?, 0, 'PENDING')`,
    [item.action, item.payload, new Date().toISOString()]
  );
}

// ─── Sync Queue: Get Pending Items ───
export async function getSyncQueueItems(): Promise<SyncQueueItem[]> {
  const db = await openDB();
  const [result] = await db.executeSql(
    `SELECT * FROM ${TABLES.SYNC_QUEUE} WHERE status = 'PENDING' ORDER BY createdAt ASC`
  );
  const items: SyncQueueItem[] = [];
  for (let i = 0; i < result.rows.length; i++) {
    items.push(result.rows.item(i));
  }
  return items;
}

// ─── Sync Queue: Update Item Status ───
export async function updateSyncQueueItem(id: number, status: 'PENDING' | 'FAILED' | 'SYNCED', retries: number): Promise<void> {
  const db = await openDB();
  if (status === 'SYNCED') {
    // Delete synced item to clean up the queue
    await db.executeSql(`DELETE FROM ${TABLES.SYNC_QUEUE} WHERE id = ?`, [id]);
  } else {
    await db.executeSql(
      `UPDATE ${TABLES.SYNC_QUEUE} SET status = ?, retries = ? WHERE id = ?`,
      [status, retries, id]
    );
  }
}

// ─── Sync History: Add Record ───
export async function addSyncHistory(record: SyncHistoryRecord): Promise<void> {
  const db = await openDB();
  await db.executeSql(
    `INSERT INTO ${TABLES.SYNC_HISTORY} (syncedAt, recordCount, status, errorMessage, responsePayload)
     VALUES (?, ?, ?, ?, ?)`,
    [record.syncedAt, record.recordCount, record.status, record.errorMessage, record.responsePayload]
  );
}

// ─── Sync History: Get All Records ───
export async function getSyncHistory(): Promise<SyncHistoryRecord[]> {
  const db = await openDB();
  const [result] = await db.executeSql(
    `SELECT * FROM ${TABLES.SYNC_HISTORY} ORDER BY syncedAt DESC LIMIT 100`
  );
  const history: SyncHistoryRecord[] = [];
  for (let i = 0; i < result.rows.length; i++) {
    history.push(result.rows.item(i));
  }
  return history;
}

// ─── Reset Database ───
export async function resetDatabase(): Promise<void> {
  const db = await openDB();
  await db.executeSql(`DROP TABLE IF EXISTS ${TABLES.ATTENDANCE}`);
  await db.executeSql(`DROP TABLE IF EXISTS ${TABLES.EMPLOYEES}`);
  await db.executeSql(`DROP TABLE IF EXISTS ${TABLES.SYNC_LOG}`);
  await db.executeSql(`DROP TABLE IF EXISTS ${TABLES.SYNC_QUEUE}`);
  await db.executeSql(`DROP TABLE IF EXISTS ${TABLES.SYNC_HISTORY}`);
  await db.executeSql(`DROP TABLE IF EXISTS ${TABLES.AUDIT_LOGS}`);
  await db.executeSql(`DROP TABLE IF EXISTS ${TABLES.APP_CONFIG}`);
  await initDB();
}

// ─── Export Database Data as Encrypted JSON (Data Recovery) ───
export async function exportDatabaseDump(): Promise<string> {
  const db = await openDB();
  const data: Record<string, any[]> = {};

  const tablesToExport = [TABLES.EMPLOYEES, TABLES.ATTENDANCE, TABLES.APP_CONFIG, TABLES.AUDIT_LOGS];

  for (const table of tablesToExport) {
    const [result] = await db.executeSql(`SELECT * FROM ${table}`);
    const rows = [];
    for (let i = 0; i < result.rows.length; i++) {
      rows.push(result.rows.item(i));
    }
    data[table] = rows;
  }

  const jsonStr = JSON.stringify(data);
  // Encrypt the entire dump for recovery sharing
  const key = await Aes.pbkdf2('DRISHTI_BACKUP_PASSPHRASE', 'BACKUP_SALT', 5000, 256, 'sha256');
  const iv = await Aes.randomKey(16);
  const cipher = await Aes.encrypt(jsonStr, key, iv, 'aes-256-cbc');

  await addAuditLog({
    timestamp: new Date().toISOString(),
    eventType: 'BACKUP_EXPORT',
    userId: 'ADMIN',
    details: 'Database backup exported as encrypted payload.',
    severity: 'INFO',
  });

  return `${iv}:${cipher}`;
}

// ─── Import Database Data from Encrypted JSON ───
export async function importDatabaseDump(encryptedDump: string): Promise<boolean> {
  try {
    const db = await openDB();
    const [iv, cipher] = encryptedDump.split(':');
    if (!iv || !cipher) return false;

    const key = await Aes.pbkdf2('DRISHTI_BACKUP_PASSPHRASE', 'BACKUP_SALT', 5000, 256, 'sha256');
    const jsonStr = await Aes.decrypt(cipher, key, iv, 'aes-256-cbc');
    const data = JSON.parse(jsonStr);

    // Verify format
    if (!data[TABLES.EMPLOYEES] || !data[TABLES.ATTENDANCE]) return false;

    // Reset current tables
    await resetDatabase();

    // Re-insert Employees
    for (const emp of data[TABLES.EMPLOYEES]) {
      await db.executeSql(
        `INSERT OR REPLACE INTO ${TABLES.EMPLOYEES}
          (id, empId, empName, department, designation, faceEmbedding, role, pin, isActive, createdAt, lastLogin)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [emp.id, emp.empId, emp.empName, emp.department, emp.designation, emp.faceEmbedding, emp.role, emp.pin, emp.isActive, emp.createdAt, emp.lastLogin]
      );
    }

    // Re-insert Attendance
    for (const att of data[TABLES.ATTENDANCE]) {
      await db.executeSql(
        `INSERT OR REPLACE INTO ${TABLES.ATTENDANCE}
          (id, empId, empName, timestamp, latitude, longitude, locationZone, livenessScore, photoPath, synced, encryptedHash, deviceId, shiftId)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [att.id, att.empId, att.empName, att.timestamp, att.latitude, att.longitude, att.locationZone, att.livenessScore, att.photoPath, att.synced, att.encryptedHash, att.deviceId, att.shiftId]
      );
    }

    // Re-insert App configs
    for (const cfg of data[TABLES.APP_CONFIG] || []) {
      await db.executeSql(
        `INSERT OR REPLACE INTO ${TABLES.APP_CONFIG} (key, value, updatedAt) VALUES (?, ?, ?)`,
        [cfg.key, cfg.value, cfg.updatedAt]
      );
    }

    await addAuditLog({
      timestamp: new Date().toISOString(),
      eventType: 'BACKUP_IMPORT',
      userId: 'ADMIN',
      details: 'Database backup successfully imported and restored.',
      severity: 'INFO',
    });

    return true;
  } catch (error) {
    console.log('Restore backup failed:', error);
    return false;
  }
}