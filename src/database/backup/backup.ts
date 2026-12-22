import { db } from '@/database/db';
import { APP_VERSION, SCHEMA_VERSION } from '@/lib/utils';

export interface BackupPayload {
  appName: string;
  appVersion: string;
  schemaVersion: number;
  exportedAt: string;
  tables: Record<string, unknown[]>;
}

const BACKUP_TABLES = [
  'companyProfile',
  'appSettings',
  'branches',
  'referenceCounters',
  'leads',
  'clients',
  'consultations',
  'followUps',
  'servicePackages',
  'proposals',
  'quotations',
  'projects',
  'events',
  'tasks',
  'budgetItems',
  'venues',
  'venueReservations',
  'vendors',
  'vendorQuotations',
  'vendorAssignments',
  'moodboards',
  'decorations',
  'guests',
  'rsvpRecords',
  'seatingPlans',
  'invitations',
  'cateringPlans',
  'mediaDeliverables',
  'entertainment',
  'bridalAppointments',
  'accommodations',
  'transports',
  'rentalAssets',
  'assetReservations',
  'runSheetItems',
  'invoices',
  'paymentMilestones',
  'payments',
  'vendorBills',
  'expenses',
  'refunds',
  'employees',
  'attendance',
  'leaveRequests',
  'payroll',
  'feedback',
  'notifications',
  'activityLogs',
] as const;

export async function exportDatabaseBackup(): Promise<BackupPayload> {
  const tables: Record<string, unknown[]> = {};
  for (const name of BACKUP_TABLES) {
    const tbl = (db as unknown as Record<string, { toArray: () => Promise<unknown[]> }>)[name];
    tables[name] = tbl ? await tbl.toArray() : [];
  }
  return {
    appName: 'LEO Wedding Planning & Vendor Management CRM',
    appVersion: APP_VERSION,
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    tables,
  };
}

export function validateBackupPayload(input: unknown): { valid: boolean; error?: string; counts?: Record<string, number> } {
  if (!input || typeof input !== 'object') {
    return { valid: false, error: 'Backup file must be a valid JSON object.' };
  }
  const data = input as Partial<BackupPayload>;
  if (!data.tables || typeof data.tables !== 'object') {
    return { valid: false, error: 'Backup file is missing required "tables" section.' };
  }
  if (typeof data.schemaVersion !== 'number' || data.schemaVersion > SCHEMA_VERSION) {
    return { valid: false, error: `Unsupported schema version: ${String(data.schemaVersion)}.` };
  }
  const counts: Record<string, number> = {};
  for (const [k, v] of Object.entries(data.tables)) {
    if (!Array.isArray(v)) {
      return { valid: false, error: `Invalid table data for "${k}" (expected array).` };
    }
    counts[k] = v.length;
  }
  if ((counts.branches ?? 0) === 0 && (counts.projects ?? 0) === 0) {
    return { valid: false, error: 'Backup does not contain any branches or wedding projects.' };
  }
  return { valid: true, counts };
}

export async function restoreDatabaseBackup(payload: BackupPayload): Promise<void> {
  const check = validateBackupPayload(payload);
  if (!check.valid) {
    throw new Error(check.error || 'Invalid backup payload');
  }
  const tableInstances = BACKUP_TABLES.map((name) => db.table(name));
  await db.transaction('rw', tableInstances, async () => {
    for (const name of BACKUP_TABLES) {
      const tbl = db.table(name);
      await tbl.clear();
      const rows = payload.tables[name];
      if (Array.isArray(rows) && rows.length > 0) {
        await tbl.bulkPut(rows);
      }
    }
  });
}
