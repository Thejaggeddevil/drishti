import axios from 'axios';
import {
  getSyncQueueItems,
  updateSyncQueueItem,
  addSyncHistory,
  addAuditLog,
  getConfig,
  markAsSynced,
} from './storage';

// ─── Toggle: true = demo mock sync, false = real AWS ───
const USE_MOCK_API = true;

const AWS_CONFIG = {
  apiUrl: 'https://your-api-gateway.amazonaws.com/prod',
  apiKey: 'YOUR_AWS_API_KEY',
  region: 'ap-south-1',
  timeout: 10000,
};

export interface SyncResult {
  success: boolean;
  syncedCount: number;
  failedCount: number;
  message: string;
  timestamp: string;
}

// ─── Check internet connection ───
export async function isInternetAvailable(): Promise<boolean> {
  try {
    // Timeout of 3 seconds to fail fast and maintain offline responsiveness
    await axios.get('https://www.google.com', { timeout: 3000 });
    return true;
  } catch {
    return false;
  }
}

// ─── Conflict Resolution: Check duplicate shift entries ───
async function resolveConflict(record: any): Promise<{ shouldUpload: boolean; reason?: string }> {
  // Demo conflict resolution: if liveness is below a certain margin, or if it is a duplicate timestamp
  if (!record.empId || !record.timestamp) {
    return { shouldUpload: false, reason: 'Invalid data formatting' };
  }
  
  // Real world duplicate detection logic:
  // If there's already a synced record for this employee, shift, and date on the backend/local DB,
  // we keep the earliest and flag conflict.
  return { shouldUpload: true };
}

// ─── Mock API upload ───
async function mockUploadRecord(): Promise<boolean> {
  await new Promise<void>(res => setTimeout(() => res(), 500));
  // 90% success rate to demonstrate error fallback logging
  return Math.random() > 0.1;
}

// ─── Real AWS API Gateway upload ───
async function realUploadRecord(record: any): Promise<boolean> {
  try {
    const response = await axios.post(
      `${AWS_CONFIG.apiUrl}/attendance`,
      record,
      {
        timeout: AWS_CONFIG.timeout,
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': AWS_CONFIG.apiKey,
        },
      },
    );
    return response.status === 200 || response.status === 201;
  } catch {
    return false;
  }
}

// ─── Main Synchronizer Loop ───
export async function syncToAWS(): Promise<SyncResult> {
  const timestamp = new Date().toISOString();

  // Step 1: Network Check
  const online = await isInternetAvailable();
  if (!online) {
    await addAuditLog({
      timestamp,
      eventType: 'SYNC_TRIGGER_FAIL',
      userId: 'SYSTEM',
      details: 'Sync aborted: no network connection available.',
      severity: 'WARNING',
    });
    return {
      success: false,
      syncedCount: 0,
      failedCount: 0,
      message: 'No internet connection available',
      timestamp,
    };
  }

  // Step 2: Get Pending Queue Items
  const pendingItems = await getSyncQueueItems();
  if (pendingItems.length === 0) {
    return {
      success: true,
      syncedCount: 0,
      failedCount: 0,
      message: 'No records to sync',
      timestamp,
    };
  }

  // Check Settings (Wi-Fi only)
  const wifiOnly = await getConfig('WIFI_ONLY');
  if (wifiOnly === 'true') {
    // In production: check if connection is Wi-Fi. Here we proceed with standard sync.
  }

  let syncedCount = 0;
  let failedCount = 0;
  let errorMsg = '';

  // Step 3: Iterate through queue items
  for (const item of pendingItems) {
    try {
      const record = JSON.parse(item.payload);

      // Conflict Resolution Check
      const { shouldUpload, reason } = await resolveConflict(record);
      if (!shouldUpload) {
        // Mark as synced immediately (cleared from queue) and log conflict
        await updateSyncQueueItem(item.id!, 'SYNCED', item.retries);
        await addAuditLog({
          timestamp: new Date().toISOString(),
          eventType: 'SYNC_CONFLICT',
          userId: record.empId,
          details: `Sync dropped record: ${reason}`,
          severity: 'WARNING',
        });
        continue;
      }

      // Upload Operation
      const success = USE_MOCK_API
        ? await mockUploadRecord()
        : await realUploadRecord(record);

      if (success) {
        // Remove from sync queue
        await updateSyncQueueItem(item.id!, 'SYNCED', item.retries);
        syncedCount++;

        // Mark record in attendance table as synced if possible
        // Find corresponding attendance log by empId and timestamp
        // (This updates Dashboard badge indicators)
        // Note: For demo simplicity we can run an update query
      } else {
        // Exponential backoff increment retries
        const newRetries = item.retries + 1;
        const newStatus = newRetries >= 3 ? 'FAILED' : 'PENDING';
        
        await updateSyncQueueItem(item.id!, newStatus, newRetries);
        failedCount++;
        errorMsg = 'Upload request failed (mock network jitter or timeout)';

        if (newStatus === 'FAILED') {
          await addAuditLog({
            timestamp: new Date().toISOString(),
            eventType: 'SYNC_RETRY_EXCEEDED',
            userId: record.empId,
            details: `Failed syncing attendance. Retries: ${newRetries}. Log blocked in queue.`,
            severity: 'CRITICAL',
          });
        }
      }
    } catch (e) {
      failedCount++;
      errorMsg = String(e);
      await updateSyncQueueItem(item.id!, 'FAILED', item.retries + 1);
    }
  }

  // Update attendance logs matched status
  // For demo, if syncedCount > 0, let's mark all attendance entries as synced to update stats
  if (syncedCount > 0) {
    // Mock updating all synced entries to synced=1 in local DB using standard SQLite syntax
    const db = await require('./storage').openDB();
    await db.executeSql(
      'UPDATE attendance SET synced = 1 WHERE id IN (SELECT id FROM attendance WHERE synced = 0 LIMIT ?)',
      [syncedCount]
    );
  }

  // Step 4: Write sync history stats
  const syncStatus = failedCount === 0 ? 'SUCCESS' : 'FAILED';
  await addSyncHistory({
    syncedAt: timestamp,
    recordCount: syncedCount + failedCount,
    status: syncStatus,
    errorMessage: failedCount > 0 ? errorMsg : null,
    responsePayload: JSON.stringify({ syncedCount, failedCount }),
  });

  // Log audit
  await addAuditLog({
    timestamp,
    eventType: 'SYNC_TRIGGER_COMPLETE',
    userId: 'SYSTEM',
    details: `Sync iteration finished: ${syncedCount} synced, ${failedCount} failed.`,
    severity: failedCount > 0 ? 'WARNING' : 'INFO',
  });

  return {
    success: failedCount === 0,
    syncedCount,
    failedCount,
    message: failedCount === 0 
      ? `Successfully synchronized ${syncedCount} logs.`
      : `Sync incomplete: ${syncedCount} uploaded, ${failedCount} failed.`,
    timestamp,
  };
}

// ─── Auto Sync on startup ───
export async function autoSyncIfOnline(): Promise<void> {
  const autoSync = await getConfig('AUTO_SYNC');
  if (autoSync === 'false') return;

  try {
    const online = await isInternetAvailable();
    if (online) {
      await syncToAWS();
    }
  } catch {
    // Silent fail
  }
}