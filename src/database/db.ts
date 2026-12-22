import Dexie, { type Table } from 'dexie';
import type {
  AccommodationArrangement,
  ActivityLog,
  AppSettings,
  AssetReservation,
  AttendanceRecord,
  Branch,
  BridalServiceAppointment,
  BudgetItem,
  CateringPlan,
  Client,
  CompanyProfile,
  Consultation,
  CreativeMoodboard,
  DecorationRequirement,
  Employee,
  EntertainmentAssignment,
  Expense,
  FeedbackRecord,
  FollowUp,
  Guest,
  InvitationRecord,
  Invoice,
  Lead,
  LeaveRequest,
  MediaDeliverable,
  NotificationItem,
  Payment,
  PaymentMilestone,
  PayrollRecord,
  ProjectTask,
  Quotation,
  ReferenceCounter,
  RefundRecord,
  RentalAsset,
  RSVPRecord,
  RunSheetItem,
  SeatingPlan,
  ServicePackage,
  TransportAssignment,
  Vendor,
  VendorAssignment,
  VendorBill,
  VendorQuotation,
  Venue,
  VenueReservation,
  WeddingEvent,
  WeddingProject,
  WeddingProposal,
} from '@/types/models';

export class LeoWeddingDB extends Dexie {
  companyProfile!: Table<CompanyProfile, string>;
  appSettings!: Table<AppSettings, string>;
  branches!: Table<Branch, string>;
  referenceCounters!: Table<ReferenceCounter, string>;
  leads!: Table<Lead, string>;
  clients!: Table<Client, string>;
  consultations!: Table<Consultation, string>;
  followUps!: Table<FollowUp, string>;
  servicePackages!: Table<ServicePackage, string>;
  proposals!: Table<WeddingProposal, string>;
  quotations!: Table<Quotation, string>;
  projects!: Table<WeddingProject, string>;
  events!: Table<WeddingEvent, string>;
  tasks!: Table<ProjectTask, string>;
  budgetItems!: Table<BudgetItem, string>;
  venues!: Table<Venue, string>;
  venueReservations!: Table<VenueReservation, string>;
  vendors!: Table<Vendor, string>;
  vendorQuotations!: Table<VendorQuotation, string>;
  vendorAssignments!: Table<VendorAssignment, string>;
  moodboards!: Table<CreativeMoodboard, string>;
  decorations!: Table<DecorationRequirement, string>;
  guests!: Table<Guest, string>;
  rsvpRecords!: Table<RSVPRecord, string>;
  seatingPlans!: Table<SeatingPlan, string>;
  invitations!: Table<InvitationRecord, string>;
  cateringPlans!: Table<CateringPlan, string>;
  mediaDeliverables!: Table<MediaDeliverable, string>;
  entertainment!: Table<EntertainmentAssignment, string>;
  bridalAppointments!: Table<BridalServiceAppointment, string>;
  accommodations!: Table<AccommodationArrangement, string>;
  transports!: Table<TransportAssignment, string>;
  rentalAssets!: Table<RentalAsset, string>;
  assetReservations!: Table<AssetReservation, string>;
  runSheetItems!: Table<RunSheetItem, string>;
  invoices!: Table<Invoice, string>;
  paymentMilestones!: Table<PaymentMilestone, string>;
  payments!: Table<Payment, string>;
  vendorBills!: Table<VendorBill, string>;
  expenses!: Table<Expense, string>;
  refunds!: Table<RefundRecord, string>;
  employees!: Table<Employee, string>;
  attendance!: Table<AttendanceRecord, string>;
  leaveRequests!: Table<LeaveRequest, string>;
  payroll!: Table<PayrollRecord, string>;
  feedback!: Table<FeedbackRecord, string>;
  notifications!: Table<NotificationItem, string>;
  activityLogs!: Table<ActivityLog, string>;

  constructor() {
    super('LeoWeddingCRM_DB');
    this.version(1).stores({
      companyProfile: 'id',
      appSettings: 'id',
      branches: 'id, code, isActive',
      referenceCounters: 'key',
      leads: 'id, reference, branchId, status, assignedPlannerId, weddingDate, isArchived',
      clients: 'id, reference, branchId, assignedPlannerId, isArchived',
      consultations: 'id, reference, branchId, leadId, clientId, scheduledDate, status',
      followUps: 'id, branchId, leadId, clientId, dueDate, status',
      servicePackages: 'id, code, category, isActive',
      proposals: 'id, reference, branchId, clientId, leadId, status',
      quotations: 'id, reference, branchId, clientId, projectId, status',
      projects: 'id, reference, branchId, clientId, status, weddingDate, isArchived',
      events: 'id, reference, branchId, projectId, date, venueId, status',
      tasks: 'id, reference, branchId, projectId, eventId, assignedEmployeeId, dueDate, status',
      budgetItems: 'id, branchId, projectId, eventId, category, vendorId',
      venues: 'id, reference, branchId, city, category, status',
      venueReservations: 'id, branchId, projectId, eventId, venueId, date, status',
      vendors: 'id, reference, branchId, category, isActive',
      vendorQuotations: 'id, reference, branchId, projectId, vendorId, category',
      vendorAssignments: 'id, workOrderRef, branchId, projectId, eventId, vendorId, date, status',
      moodboards: 'id, branchId, projectId, status',
      decorations: 'id, branchId, projectId, eventId, status',
      guests: 'id, reference, branchId, projectId, group, rsvpStatus, assignedTableId',
      rsvpRecords: 'id, projectId, eventId, guestId, status',
      seatingPlans: 'id, branchId, projectId, eventId',
      invitations: 'id, branchId, projectId, eventId, status',
      cateringPlans: 'id, branchId, projectId, eventId, vendorId',
      mediaDeliverables: 'id, branchId, projectId, vendorId, status',
      entertainment: 'id, branchId, projectId, eventId, vendorId, status',
      bridalAppointments: 'id, branchId, projectId, providerId, date, status',
      accommodations: 'id, branchId, projectId, status',
      transports: 'id, branchId, projectId, status',
      rentalAssets: 'id, code, category, status',
      assetReservations: 'id, branchId, projectId, eventId, assetId, date, status',
      runSheetItems: 'id, branchId, projectId, eventId, status',
      invoices: 'id, reference, branchId, clientId, projectId, status',
      paymentMilestones: 'id, branchId, projectId, clientId, status, dueDate',
      payments: 'id, reference, branchId, clientId, projectId, invoiceId, date',
      vendorBills: 'id, reference, branchId, projectId, vendorId, status, dueDate',
      expenses: 'id, reference, branchId, projectId, category, date, status',
      refunds: 'id, reference, branchId, projectId, clientId, status',
      employees: 'id, reference, branchId, department, isActive',
      attendance: 'id, branchId, employeeId, date, status',
      leaveRequests: 'id, branchId, employeeId, status',
      payroll: 'id, branchId, employeeId, period, status',
      feedback: 'id, branchId, projectId, targetType, date',
      notifications: 'id, branchId, isRead, severity, createdAt',
      activityLogs: 'id, branchId, module, timestamp',
    });
  }
}

export const db = new LeoWeddingDB();

export async function logActivity(
  branchId: string,
  module: string,
  action: string,
  recordRef: string,
  description: string,
  userRole = 'Super Administrator',
) {
  await db.activityLogs.add({
    id: crypto.randomUUID ? crypto.randomUUID() : `act-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    branchId,
    module,
    action,
    recordRef,
    userRole,
    description,
    timestamp: new Date().toISOString(),
  });
}
