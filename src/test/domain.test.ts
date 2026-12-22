import { describe, expect, it } from 'vitest';
import {
  calculateAccommodationCost,
  calculateBudgetSummary,
  calculateCateringCost,
  calculateInvoiceBalance,
  calculateInvoiceTotals,
  calculatePayroll,
  calculateProjectProfitability,
  calculateQuotationTotals,
  calculateRefundLimit,
} from '@/domain/calculations/finance';
import {
  calculateProjectProgress,
  findVendorConflict,
  findVenueReservationConflict,
  hasCircularTaskDependency,
  validateSeatingAssignment,
} from '@/domain/validators/rules';
import { hasPermission } from '@/domain/policies/permissions';
import { formatReference } from '@/database/repositories/references';
import { validateBackupPayload } from '@/database/backup/backup';
import { SCHEMA_VERSION } from '@/lib/utils';
import type { BudgetItem, Invoice, ProjectTask, SeatingElement, VendorAssignment, VenueReservation, WeddingProject } from '@/types/models';

describe('Reference Generation', () => {
  it('formats yearly and non-yearly references accurately', () => {
    expect(formatReference('LEAD', 12, false)).toBe('LEAD-000012');
    expect(formatReference('WED', 7, true, 2026)).toBe('WED-2026-00007');
  });
});

describe('Financial Calculations (Integer Paise Safe)', () => {
  it('calculates wedding budget summary and variance without double counting', () => {
    const items: BudgetItem[] = [
      { id: '1', branchId: 'b', projectId: 'p', category: 'Catering', description: '', estimatedAmount: 500000, approvedAmount: 550000, committedCost: 520000, actualCost: 580000, paidAmount: 300000, revision: 1, notes: '', updatedAt: '' },
      { id: '2', branchId: 'b', projectId: 'p', category: 'Decor', description: '', estimatedAmount: 300000, approvedAmount: 350000, committedCost: 300000, actualCost: 300000, paidAmount: 150000, revision: 1, notes: '', updatedAt: '' },
    ];
    const actualView = calculateBudgetSummary(items, 'actual');
    expect(actualView.totalEstimated).toBe(800000);
    expect(actualView.totalApproved).toBe(900000);
    expect(actualView.totalCommitted).toBe(820000);
    expect(actualView.totalActual).toBe(880000);
    expect(actualView.remainingBudget).toBe(20000);
    expect(actualView.variance).toBe(-20000);

    const committedView = calculateBudgetSummary(items, 'committed');
    expect(committedView.remainingBudget).toBe(80000);
  });

  it('calculates invoice totals and outstanding balance', () => {
    const inv: Invoice = {
      id: 'i1', reference: 'INV-2026-00001', branchId: 'b', clientId: 'c', projectId: 'p', coupleNames: 'A & B',
      items: [{ id: 'l1', description: 'Fee', quantity: 1, unitPrice: 100000, discount: 10000 }],
      taxRate: 18, issueDate: '2026-01-01', dueDate: '2026-01-15', status: 'Issued', notes: '', createdAt: '',
    };
    const totals = calculateInvoiceTotals(inv.items, inv.taxRate);
    expect(totals.subtotal).toBe(90000);
    expect(totals.taxAmount).toBe(16200);
    expect(totals.total).toBe(106200);
    expect(calculateInvoiceBalance(inv, 40000)).toBe(66200);
  });

  it('calculates quotation margin, catering, accommodation, payroll, and refund limits', () => {
    const q = calculateQuotationTotals(
      [{ id: '1', description: 'Planning', quantity: 1, unitPrice: 200000, estimatedDirectCost: 60000 }],
      20000,
      18,
    );
    expect(q.netBeforeTax).toBe(180000);
    expect(q.totalQuoted).toBe(212400);
    expect(q.estimatedMargin).toBe(120000);

    expect(calculateCateringCost(300, 750, 25000)).toBe(250000);
    expect(calculateAccommodationCost(3, 10, 5000)).toBe(150000);
    expect(calculatePayroll(80000, 12000, 4000)).toEqual({ grossPay: 92000, netPay: 88000 });
    expect(calculateRefundLimit(120000, 25000, 15000)).toBe(80000);
  });

  it('separates client budget from planning company profitability', () => {
    const project: WeddingProject = {
      id: 'p1', reference: 'WED-2026-00001', branchId: 'b', title: 'Test', clientId: 'c', coupleNames: 'A & B',
      weddingDate: '2026-05-01', location: 'Erode', projectType: 'Traditional Wedding', expectedGuestCount: 500,
      approvedBudget: 4000000, planningFee: 400000, billingStructure: 'Planning Fee Only',
      leadPlannerId: 'e1', creativeDirectorId: 'e2', operationsManagerId: 'e3', coverImage: '',
      startDate: '2026-01-01', plannedEndDate: '2026-05-02', status: 'Planning', notes: '', isArchived: false, createdAt: '', updatedAt: '',
    };
    const prof = calculateProjectProfitability(project, [], [], [
      { id: 'e1', reference: 'EXP-1', branchId: 'b', projectId: 'p1', category: 'Travel', date: '2026-02-01', description: '', amount: 50000, payee: '', paymentMethod: '', receiptRef: '', isOverhead: false, status: 'Approved', createdAt: '' },
    ], 1500000);
    expect(prof.netRevenue).toBe(400000);
    expect(prof.grossProfit).toBe(350000);
    expect(prof.grossMarginPct).toBe(87.5);
  });
});

describe('Scheduling Conflicts & Domain Validators', () => {
  it('detects overlapping venue reservations including setup/dismantle buffer', () => {
    const existing: VenueReservation[] = [
      { id: 'r1', branchId: 'b', projectId: 'p', eventId: 'e', venueId: 'v1', hallArea: 'Main Hall', date: '2026-06-10', startTime: '08:00', endTime: '12:00', setupStartTime: '06:00', dismantleEndTime: '14:00', agreedCost: 100, deposit: 20, confirmationRef: 'R1', status: 'Confirmed — Demo', notes: '', createdAt: '' },
    ];
    const conflict = findVenueReservationConflict(existing, { id: 'r2', venueId: 'v1', hallArea: 'main hall', date: '2026-06-10', setupStartTime: '13:00', dismantleEndTime: '18:00' });
    expect(conflict).not.toBeNull();
    const ok = findVenueReservationConflict(existing, { id: 'r3', venueId: 'v1', hallArea: 'Lawn', date: '2026-06-10', setupStartTime: '13:00', dismantleEndTime: '18:00' });
    expect(ok).toBeNull();
  });

  it('detects conflicting vendor assignments', () => {
    const existing: VendorAssignment[] = [
      { id: 'a1', workOrderRef: 'WO-1', branchId: 'b', projectId: 'p', vendorId: 'vnd-1', category: 'Decor', description: '', date: '2026-07-01', startTime: '07:00', endTime: '15:00', coordinatorId: 'e', agreedCost: 100, deposit: 10, deliverables: [], deliverablesCompleted: 0, status: 'Confirmed — Demo', notes: '', createdAt: '' },
    ];
    expect(findVendorConflict(existing, { id: 'a2', vendorId: 'vnd-1', date: '2026-07-01', startTime: '14:00', endTime: '18:00' })).not.toBeNull();
    expect(findVendorConflict(existing, { id: 'a3', vendorId: 'vnd-1', date: '2026-07-02', startTime: '14:00', endTime: '18:00' })).toBeNull();
  });

  it('prevents circular task dependencies and computes weighted progress', () => {
    const tasks: ProjectTask[] = [
      { id: 't1', reference: 'T1', branchId: 'b', projectId: 'p', title: 'A', category: '', assignedEmployeeId: '', startDate: '', dueDate: '', priority: 'Medium', dependencies: ['t2'], weight: 2, status: 'Completed', notes: '', createdAt: '', updatedAt: '' },
      { id: 't2', reference: 'T2', branchId: 'b', projectId: 'p', title: 'B', category: '', assignedEmployeeId: '', startDate: '', dueDate: '', priority: 'Medium', dependencies: [], weight: 2, status: 'In Progress', notes: '', createdAt: '', updatedAt: '' },
    ];
    expect(hasCircularTaskDependency(tasks, 't2', ['t1'])).toBe(true);
    expect(calculateProjectProgress(tasks)).toBe(50);
  });

  it('prevents duplicate guest seating and exceeding table capacity', () => {
    const elements: SeatingElement[] = [
      { id: 'tbl-1', label: 'T1', type: 'round-table', x: 0, y: 0, width: 100, height: 100, rotation: 0, capacity: 2, assignedGuestIds: ['g1', 'g2'] },
      { id: 'tbl-2', label: 'T2', type: 'round-table', x: 200, y: 0, width: 100, height: 100, rotation: 0, capacity: 4, assignedGuestIds: [] },
    ];
    expect(validateSeatingAssignment(elements, 'tbl-1', 'g3').valid).toBe(false); // full
    expect(validateSeatingAssignment(elements, 'tbl-2', 'g1').valid).toBe(false); // duplicate
    expect(validateSeatingAssignment(elements, 'tbl-2', 'g3').valid).toBe(true);
  });
});

describe('Permissions & Backup Validation', () => {
  it('enforces demo role permissions consistently', () => {
    expect(hasPermission('Super Administrator', 'manageSettings')).toBe(true);
    expect(hasPermission('Accountant', 'manageSettings')).toBe(false);
    expect(hasPermission('Accountant', 'approve')).toBe(true);
  });

  it('rejects invalid backup files safely', () => {
    expect(validateBackupPayload(null).valid).toBe(false);
    expect(validateBackupPayload({ schemaVersion: 999, tables: {} }).valid).toBe(false);
    expect(validateBackupPayload({ schemaVersion: SCHEMA_VERSION, tables: { branches: [{ id: 'b1' }] } }).valid).toBe(true);
  });
});
