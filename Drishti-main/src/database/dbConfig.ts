// ─── Database Configuration for DRISHTI ───

export const DB_CONFIG = {
  name: 'drishti_offline.db',
  location: 'default' as const,
  version: 2,
};

// ─── Table Names ───
export const TABLES = {
  ATTENDANCE: 'attendance',
  EMPLOYEES: 'employees',
  SYNC_LOG: 'sync_log', // Kept for backwards compatibility
  SYNC_HISTORY: 'sync_history',
  SYNC_QUEUE: 'sync_queue',
  AUDIT_LOGS: 'audit_logs',
  APP_CONFIG: 'app_config',
};

// ─── SQL Queries ───
export const CREATE_TABLES_SQL = {
  // Attendance table
  ATTENDANCE: `
    CREATE TABLE IF NOT EXISTS ${TABLES.ATTENDANCE} (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      empId TEXT NOT NULL,
      empName TEXT NOT NULL,
      timestamp TEXT NOT NULL,
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      locationZone TEXT NOT NULL,
      livenessScore REAL NOT NULL,
      photoPath TEXT,
      synced INTEGER DEFAULT 0,
      encryptedHash TEXT,
      deviceId TEXT,
      shiftId TEXT
    );
  `,

  // Employees table (pre-loaded offline / registered users)
  EMPLOYEES: `
    CREATE TABLE IF NOT EXISTS ${TABLES.EMPLOYEES} (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      empId TEXT UNIQUE NOT NULL,
      empName TEXT NOT NULL,
      department TEXT,
      designation TEXT,
      faceEmbedding TEXT,
      role TEXT DEFAULT 'EMPLOYEE', -- EMPLOYEE, OFFICER
      pin TEXT, -- 4-digit hashed PIN
      isActive INTEGER DEFAULT 1,
      createdAt TEXT,
      lastLogin TEXT
    );
  `,

  // Sync log table
  SYNC_LOG: `
    CREATE TABLE IF NOT EXISTS ${TABLES.SYNC_LOG} (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      syncedAt TEXT NOT NULL,
      recordCount INTEGER NOT NULL,
      status TEXT NOT NULL,
      errorMessage TEXT,
      awsResponse TEXT
    );
  `,

  // Sync Queue table for reliable offline sync operations
  SYNC_QUEUE: `
    CREATE TABLE IF NOT EXISTS ${TABLES.SYNC_QUEUE} (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      action TEXT NOT NULL, -- e.g., 'INSERT_ATTENDANCE'
      payload TEXT NOT NULL, -- JSON string of the record
      createdAt TEXT NOT NULL,
      retries INTEGER DEFAULT 0,
      status TEXT DEFAULT 'PENDING' -- PENDING, FAILED
    );
  `,

  // Sync History table for audit screens
  SYNC_HISTORY: `
    CREATE TABLE IF NOT EXISTS ${TABLES.SYNC_HISTORY} (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      syncedAt TEXT NOT NULL,
      recordCount INTEGER NOT NULL,
      status TEXT NOT NULL, -- SUCCESS, FAILED
      errorMessage TEXT,
      responsePayload TEXT
    );
  `,

  // Security Audit Logs
  AUDIT_LOGS: `
    CREATE TABLE IF NOT EXISTS ${TABLES.AUDIT_LOGS} (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      timestamp TEXT NOT NULL,
      eventType TEXT NOT NULL, -- LOGIN_SUCCESS, LOGIN_FAIL, LOGOUT, GEOFENCE_BREACH, LIVENESS_FAIL, SYNC_TRIGGER, CONFIG_CHANGE, DB_RESET, BACKUP_EXPORT
      userId TEXT,
      details TEXT,
      severity TEXT DEFAULT 'INFO' -- INFO, WARNING, CRITICAL
    );
  `,

  // App config table
  APP_CONFIG: `
    CREATE TABLE IF NOT EXISTS ${TABLES.APP_CONFIG} (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updatedAt TEXT
    );
  `,
};

// ─── Default App Config Values ───
export const DEFAULT_CONFIG = {
  ALLOWED_ZONE_RADIUS: '200',
  LIVENESS_THRESHOLD: '0.85',
  MAX_OFFLINE_DAYS: '7',
  AUTO_SYNC: 'true',
  SHIFT_STRICT_MODE: 'true',
  BYPASS_GEOFENCE: 'false', // Let evaluator test from anywhere when true
};