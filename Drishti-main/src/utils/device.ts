import { getConfig, setConfig, addAuditLog } from './storage';

// ─── Generate a pseudo-UUID for device binding ───
function generateUUID(): string {
  return 'DRISHTI-DEV-' + Math.random().toString(36).substring(2, 10).toUpperCase() + 
         '-' + Math.random().toString(36).substring(2, 10).toUpperCase();
}

export async function getDeviceIdentifier(): Promise<string> {
  let devId = await getConfig('device_uuid');
  if (!devId) {
    devId = generateUUID();
    await setConfig('device_uuid', devId);
    
    await addAuditLog({
      timestamp: new Date().toISOString(),
      eventType: 'DEVICE_PROVISIONED',
      userId: 'SYSTEM',
      details: `Provisioned unique device ID: ${devId}`,
      severity: 'INFO',
    });
  }
  return devId;
}

export async function validateDeviceBinding(): Promise<{ valid: boolean; deviceId: string }> {
  const currentDeviceId = await getDeviceIdentifier();
  const sessionDeviceId = await getConfig('active_session_device_id');
  
  if (!sessionDeviceId) {
    // Save current device ID to active session context
    await setConfig('active_session_device_id', currentDeviceId);
    return { valid: true, deviceId: currentDeviceId };
  }
  
  const matches = currentDeviceId === sessionDeviceId;
  
  if (!matches) {
    await addAuditLog({
      timestamp: new Date().toISOString(),
      eventType: 'DEVICE_VALIDATION_FAILURE',
      userId: 'SYSTEM',
      details: `Hardware binding mismatch! Expected ${sessionDeviceId}, got ${currentDeviceId}`,
      severity: 'CRITICAL',
    });
  }
  
  return { valid: matches, deviceId: currentDeviceId };
}
