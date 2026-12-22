import { addMoney, fromPaise, mulMoney, subMoney, toPaise } from '@/lib/utils';
import type { BudgetItem, Invoice, InvoiceLine, QuotationItem, WeddingProject, VendorBill, Expense } from '@/types/models';

export interface BudgetSummary {
  totalEstimated: number;
  totalApproved: number;
  totalCommitted: number;
  totalActual: number;
  totalPaid: number;
  remainingBudget: number;
  variance: number;
  utilizationPct: number;
}

export function calculateBudgetSummary(
  items: BudgetItem[],
  viewMode: 'actual' | 'committed' = 'actual',
): BudgetSummary {
  const totalEstimated = addMoney(...items.map((i) => i.estimatedAmount));
  const totalApproved = addMoney(...items.map((i) => i.approvedAmount));
  const totalCommitted = addMoney(...items.map((i) => i.committedCost));
  const totalActual = addMoney(...items.map((i) => i.actualCost));
  const totalPaid = addMoney(...items.map((i) => i.paidAmount));
  const basis = viewMode === 'committed' ? totalCommitted : totalActual;
  const remainingBudget = subMoney(totalApproved, basis);
  const variance = subMoney(totalActual, totalApproved);
  const utilizationPct = totalApproved > 0 ? Math.round((basis / totalApproved) * 100) : 0;

  return {
    totalEstimated,
    totalApproved,
    totalCommitted,
    totalActual,
    totalPaid,
    remainingBudget,
    variance,
    utilizationPct,
  };
}

export function calculateInvoiceTotals(items: InvoiceLine[], taxRate: number) {
  const subtotal = addMoney(
    ...items.map((line) => subMoney(mulMoney(line.unitPrice, line.quantity), line.discount || 0)),
  );
  const safeTaxRate = Math.max(0, taxRate);
  const taxAmount = fromPaise(Math.round((toPaise(subtotal) * safeTaxRate) / 100));
  const total = addMoney(subtotal, taxAmount);
  return { subtotal, taxAmount, total };
}

export function calculateQuotationTotals(items: QuotationItem[], discount: number, taxRate: number) {
  const serviceValue = addMoney(...items.map((i) => mulMoney(i.unitPrice, i.quantity)));
  const estimatedDirectCost = addMoney(...items.map((i) => mulMoney(i.estimatedDirectCost, i.quantity)));
  const netBeforeTax = Math.max(0, subMoney(serviceValue, discount || 0));
  const taxAmount = fromPaise(Math.round((toPaise(netBeforeTax) * Math.max(0, taxRate)) / 100));
  const totalQuoted = addMoney(netBeforeTax, taxAmount);
  const estimatedMargin = subMoney(netBeforeTax, estimatedDirectCost);
  const marginPct = netBeforeTax > 0 ? Math.round((estimatedMargin / netBeforeTax) * 100) : 0;
  return { serviceValue, estimatedDirectCost, netBeforeTax, taxAmount, totalQuoted, estimatedMargin, marginPct };
}

export function calculateInvoiceBalance(invoice: Invoice, allocatedPayments: number, creditAdjustments = 0): number {
  const { total } = calculateInvoiceTotals(invoice.items, invoice.taxRate);
  return Math.max(0, subMoney(subMoney(total, allocatedPayments), creditAdjustments));
}

export function calculateCateringCost(
  billableCount: number,
  pricePerAttendee: number,
  additionalCharges: number,
): number {
  const safeCount = Math.max(0, Math.round(billableCount));
  return addMoney(mulMoney(pricePerAttendee, safeCount), additionalCharges || 0);
}

export function calculateAccommodationCost(nights: number, rooms: number, nightlyRate: number): number {
  const safeNights = Math.max(0, nights);
  const safeRooms = Math.max(0, rooms);
  return mulMoney(nightlyRate, safeNights * safeRooms);
}

export function calculatePayroll(basicSalary: number, allowances: number, deductions: number) {
  const grossPay = addMoney(basicSalary, allowances);
  const netPay = Math.max(0, subMoney(grossPay, deductions));
  return { grossPay, netPay };
}

export function calculateRefundLimit(
  recordedPayments: number,
  vendorLiabilities: number,
  approvedDeductions: number,
): number {
  return Math.max(0, subMoney(subMoney(recordedPayments, vendorLiabilities), approvedDeductions));
}

export function calculateProjectProfitability(
  project: WeddingProject,
  invoices: Invoice[],
  vendorBills: VendorBill[],
  directExpenses: Expense[],
  committedVendorCosts: number,
) {
  const invoicedNetRevenue = addMoney(
    ...invoices
      .filter((inv) => inv.status !== 'Cancelled' && inv.status !== 'Draft')
      .map((inv) => calculateInvoiceTotals(inv.items, inv.taxRate).subtotal),
  );
  const netRevenue =
    project.billingStructure === 'Planning Fee Only'
      ? invoicedNetRevenue > 0
        ? Math.min(invoicedNetRevenue, project.planningFee || invoicedNetRevenue)
        : project.planningFee
      : invoicedNetRevenue > 0
        ? invoicedNetRevenue
        : project.planningFee;

  const billedVendorCost = addMoney(...vendorBills.map((b) => b.billedAmount));
  const validDirectExpenses = addMoney(
    ...directExpenses
      .filter((e) => !e.isOverhead && e.status !== 'Rejected' && e.status !== 'Cancelled')
      .map((e) => e.amount),
  );

  // Avoid double counting vendor cash payments; only billed vendor costs + direct expenses are deducted.
  const applicableDirectCosts =
    project.billingStructure === 'Planning Fee Only'
      ? validDirectExpenses
      : addMoney(billedVendorCost, validDirectExpenses);

  const grossProfit = subMoney(netRevenue, applicableDirectCosts);
  const grossMarginPct = netRevenue > 0 ? Math.round((grossProfit / netRevenue) * 1000) / 10 : 0;

  return {
    confirmedValue: project.planningFee,
    netRevenue,
    committedVendorCosts,
    billedVendorCost,
    directExpenses: validDirectExpenses,
    applicableDirectCosts,
    grossProfit,
    grossMarginPct,
  };
}
