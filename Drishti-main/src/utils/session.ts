import { getConfig, setConfig, addAuditLog } from './storage';

export interface UserSession {
  empId: string;
  empName: string;
  role: 'EMPLOYEE' | 'OFFICER';
  department: string;
  designation: string;
  loginTime: string;
}

let currentSession: UserSession | null = null;
let lastInteractionTime: number = Date.now();

export function updateInteractionTime() {
  lastInteractionTime = Date.now();
}

export function checkSessionTimeout(timeoutMinutes: number = 5): boolean {
  if (!currentSession) return false;
  const elapsedMs = Date.now() - lastInteractionTime;
  const timeoutMs = timeoutMinutes * 60 * 1000;
  return elapsedMs > timeoutMs;
}

export async function createSession(session: UserSession): Promise<void> {
  currentSession = session;
  updateInteractionTime();

  // Save session details to DB config for persistence
  await setConfig('active_session_emp_id', session.empId);
  await setConfig('active_session_name', session.empName);
  await setConfig('active_session_role', session.role);
  await setConfig('active_session_dept', session.department);
  await setConfig('active_session_desg', session.designation);
  await setConfig('active_session_time', session.loginTime);

  await addAuditLog({
    timestamp: new Date().toISOString(),
    eventType: 'SESSION_START',
    userId: session.empId,
    details: `Session started for role ${session.role}.`,
    severity: 'INFO',
  });
}

export async function loadActiveSession(): Promise<UserSession | null> {
  if (currentSession) return currentSession;

  const empId = await getConfig('active_session_emp_id');
  if (!empId) return null;

  const empName = await getConfig('active_session_name') || '';
  const role = (await getConfig('active_session_role') || 'EMPLOYEE') as 'EMPLOYEE' | 'OFFICER';
  const department = await getConfig('active_session_dept') || '';
  const designation = await getConfig('active_session_desg') || '';
  const loginTime = await getConfig('active_session_time') || new Date().toISOString();

  currentSession = {
    empId,
    empName,
    role,
    department,
    designation,
    loginTime,
  };
  updateInteractionTime();
  return currentSession;
}

export async function clearSession(): Promise<void> {
  const userId = currentSession?.empId || 'UNKNOWN';

  currentSession = null;

  // Clear from DB
  await setConfig('active_session_emp_id', '');
  await setConfig('active_session_name', '');
  await setConfig('active_session_role', '');
  await setConfig('active_session_dept', '');
  await setConfig('active_session_desg', '');
  await setConfig('active_session_time', '');

  await addAuditLog({
    timestamp: new Date().toISOString(),
    eventType: 'SESSION_END',
    userId,
    details: 'User session closed successfully via logout.',
    severity: 'INFO',
  });
}
