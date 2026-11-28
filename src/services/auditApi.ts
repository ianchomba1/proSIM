// Client for the audit log of administrator actions (GET /api/audit).
import { API_BASE_URL } from './api';

export interface AuditEntry {
  auditId: string;
  occurredAt: string;
  actorUserId: string | null;
  /** null for actions made without a signed-in account (e.g. the scheduled CDR job). */
  actorName: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  entityLabel: string | null;
  summary: string;
  reason: string | null;
  details: Record<string, unknown> | null;
}

export interface AuditPage {
  total: number;
  page: number;
  pageSize: number;
  /** Every action type in the log, for the filter. */
  actions: string[];
  items: AuditEntry[];
}

export interface AuditQuery {
  action?: string;
  entityType?: string;
  entityId?: string;
  q?: string;
  from?: string;
  to?: string;
  page?: number;
  pageSize?: number;
}

export async function fetchAuditLog(query: AuditQuery = {}): Promise<AuditPage> {
  const params = new URLSearchParams();
  Object.entries(query).forEach(([k, v]) => { if (v !== undefined && v !== '') params.set(k, String(v)); });
  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}/audit?${params}`);
  } catch {
    throw new Error('Could not reach the server. Check that the backend is running.');
  }
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new Error(body?.message ?? `Request failed (${res.status}).`);
  return body as AuditPage;
}

/** Plain-English names for the action types. */
export const ACTION_LABELS: Record<string, string> = {
  ApplicationApproved: 'Application approved',
  ApplicationRejected: 'Application rejected',
  SimAdded: 'SIM added',
  SimsImported: 'SIMs imported',
  SimRemoved: 'SIM removed',
  SimSuspended: 'SIM suspended',
  SimDeactivated: 'SIM deactivated',
  SimReactivated: 'SIM reactivated',
  EmployeeAdded: 'Employee added',
  EmployeesImported: 'Employees imported',
  CdrImported: 'Usage data imported',
  MisuseScored: 'Misuse scoring run',
  AlertsReviewed: 'Alerts reviewed',
};

export const actionLabel = (a: string) => ACTION_LABELS[a] ?? a;
