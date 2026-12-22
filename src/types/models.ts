export type UserRole =
  | 'Super Administrator'
  | 'Wedding Planning Company Owner'
  | 'Branch Manager'
  | 'Lead Wedding Planner'
  | 'Assistant Wedding Planner'
  | 'Client Relationship Executive'
  | 'Creative Director'
  | 'Decoration Coordinator'
  | 'Vendor Coordinator'
  | 'Guest Relations Executive'
  | 'Event Operations Manager'
  | 'Event Coordinator'
  | 'Accountant'
  | 'HR Manager';

export type PermissionAction =
  | 'view'
  | 'create'
  | 'edit'
  | 'archive'
  | 'restore'
  | 'assign'
  | 'approve'
  | 'export'
  | 'manageSettings';

export interface Branch {
  id: string;
  code: string;
  name: string;
  city: string;
  state: string;
  location: string;
  isActive: boolean;
  createdAt: string;
}

export interface CompanyProfile {
  id: string;
  name: string;
  displayName: string;
  addressPlaceholder: string;
  city: string;
  state: string;
  contactMasked: string;
  email: string;
  currency: string;
  locale: string;
  timezone: string;
  dateFormat: string;
  defaultTaxRate: number;
  updatedAt: string;
}

export type LeadStatus =
  | 'New'
  | 'Contacted'
  | 'Consultation Scheduled'
  | 'Qualified'
  | 'Requirements Collected'
  | 'Proposal Preparing'
  | 'Proposal Shared — Demo'
  | 'Negotiation'
  | 'Confirmed'
  | 'Lost'
  | 'Closed';

export type LeadSource =
  | 'Walk-in'
  | 'Client Referral'
  | 'Social Media — Demo'
  | 'Website Enquiry — Demo'
  | 'Phone Enquiry — Demo'
  | 'WhatsApp Enquiry — Demo'
  | 'Venue Referral'
  | 'Vendor Referral';

export type Priority = 'Low' | 'Medium' | 'High' | 'Urgent';

export interface Lead {
  id: string;
  reference: string;
  branchId: string;
  clientName: string;
  coupleNames: string;
  contactMasked: string;
  email: string;
  homeCity: string;
  weddingLocation: string;
  weddingDate: string;
  flexibleDate: boolean;
  weddingCategory: string;
  estimatedGuestCount: number;
  budgetMin: number;
  budgetMax: number;
  estimatedBudget: number;
  requiredServices: string[];
  leadSource: LeadSource;
  assignedPlannerId: string;
  priority: Priority;
  followUpDate: string;
  status: LeadStatus;
  lostReason?: string;
  convertedClientId?: string;
  stageHistory: { status: LeadStatus; date: string; note?: string }[];
  notes: string;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Client {
  id: string;
  reference: string;
  branchId: string;
  primaryName: string;
  coupleNames: string;
  contactMasked: string;
  email: string;
  city: string;
  preferredLanguage: string;
  assignedPlannerId: string;
  preferredCommMethod: string;
  weddingDate: string;
  leadId?: string;
  notes: string;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Consultation {
  id: string;
  reference: string;
  branchId: string;
  leadId?: string;
  clientId?: string;
  coupleNames: string;
  assignedPlannerId: string;
  scheduledDate: string;
  meetingTime: string;
  meetingType: 'In-Person' | 'Video Call — Demo' | 'Phone Call — Demo' | 'Site Visit';
  notes: string;
  followUpDate: string;
  status: 'Scheduled' | 'Completed' | 'Rescheduled' | 'Cancelled';
  requirements?: WeddingRequirement;
  createdAt: string;
}

export interface WeddingRequirement {
  weddingLocation: string;
  dateRangeStart: string;
  dateRangeEnd: string;
  expectedGuestCount: number;
  numberOfEvents: number;
  venuePreference: string;
  themePreference: string;
  decorationPreference: string;
  cateringPreference: string;
  photographyRequirements: string;
  entertainmentRequirements: string;
  accommodationRequired: boolean;
  transportationRequired: boolean;
  approximateBudget: number;
  priorityServices: string[];
  specialPreferences: string;
  notes: string;
}

export interface FollowUp {
  id: string;
  branchId: string;
  leadId?: string;
  clientId?: string;
  subject: string;
  assignedToId: string;
  dueDate: string;
  priority: Priority;
  status: 'Pending' | 'Completed' | 'Overdue' | 'Cancelled';
  notes: string;
  createdAt: string;
}

export interface ServicePackage {
  id: string;
  code: string;
  name: string;
  category: string;
  description: string;
  price: number;
  inclusions: string[];
  exclusions: string[];
  pricingBasis: 'Flat Package' | 'Per Event' | 'Percentage of Budget';
  isActive: boolean;
}

export type ProposalStatus =
  | 'Draft'
  | 'Internal Review'
  | 'Approved'
  | 'Shared — Demo'
  | 'Revision Requested'
  | 'Accepted — Demo'
  | 'Declined — Demo'
  | 'Expired'
  | 'Converted to Project';

export interface ProposalRevision {
  version: number;
  date: string;
  planningFee: number;
  estimatedBudget: number;
  notes: string;
  status: ProposalStatus;
}

export interface WeddingProposal {
  id: string;
  reference: string;
  branchId: string;
  leadId?: string;
  clientId: string;
  coupleNames: string;
  weddingDate: string;
  title: string;
  concept: string;
  packageId?: string;
  selectedServices: string[];
  proposedEvents: string[];
  venueOption: string;
  creativeTheme: string;
  estimatedTotalBudget: number;
  planningFee: number;
  inclusions: string[];
  exclusions: string[];
  paymentTerms: string;
  validityDate: string;
  status: ProposalStatus;
  version: number;
  revisions: ProposalRevision[];
  convertedProjectId?: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface QuotationItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  estimatedDirectCost: number;
}

export interface Quotation {
  id: string;
  reference: string;
  branchId: string;
  clientId: string;
  projectId?: string;
  leadId?: string;
  coupleNames: string;
  weddingDate: string;
  items: QuotationItem[];
  discount: number;
  taxRate: number;
  depositRequirement: number;
  validityDate: string;
  status: 'Draft' | 'Internal Review' | 'Approved' | 'Shared — Demo' | 'Accepted — Demo' | 'Declined — Demo' | 'Expired';
  version: number;
  terms: string;
  createdAt: string;
  updatedAt: string;
}

export type ProjectType =
  | 'Traditional Wedding'
  | 'Luxury Wedding'
  | 'Destination Wedding'
  | 'Intimate Wedding'
  | 'Outdoor Wedding'
  | 'Reception-only Event'
  | 'Multi-day Wedding'
  | 'Customized Celebration';

export type ProjectStatus =
  | 'Draft'
  | 'Confirmed'
  | 'Planning'
  | 'Vendor Coordination'
  | 'Design Development'
  | 'Execution Preparation'
  | 'In Progress'
  | 'Completed'
  | 'Financial Closure Pending'
  | 'Closed'
  | 'Cancelled';

export interface WeddingProject {
  id: string;
  reference: string;
  branchId: string;
  title: string;
  clientId: string;
  coupleNames: string;
  weddingDate: string;
  location: string;
  venueId?: string;
  projectType: ProjectType;
  expectedGuestCount: number;
  approvedBudget: number;
  planningFee: number;
  billingStructure: 'Planning Fee Only' | 'Inclusive Package';
  leadPlannerId: string;
  creativeDirectorId: string;
  operationsManagerId: string;
  coverImage: string;
  startDate: string;
  plannedEndDate: string;
  status: ProjectStatus;
  proposalId?: string;
  notes: string;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export type EventStatus =
  | 'Planned'
  | 'Confirmed'
  | 'Preparation in Progress'
  | 'Setup Recorded'
  | 'Ready — Administrative'
  | 'In Progress'
  | 'Completed'
  | 'Cancelled';

export interface WeddingEvent {
  id: string;
  reference: string;
  branchId: string;
  projectId: string;
  title: string;
  eventType: string;
  date: string;
  startTime: string;
  endTime: string;
  venueId?: string;
  hallArea: string;
  expectedGuestCount: number;
  coordinatorId: string;
  theme: string;
  eventBudget: number;
  requiredVendorCategories: string[];
  status: EventStatus;
  notes: string;
  createdAt: string;
}

export type TaskStatus =
  | 'Not Started'
  | 'In Progress'
  | 'Awaiting Review'
  | 'Blocked'
  | 'Completed'
  | 'Cancelled';

export interface ProjectTask {
  id: string;
  reference: string;
  branchId: string;
  projectId: string;
  eventId?: string;
  title: string;
  category: string;
  assignedEmployeeId: string;
  startDate: string;
  dueDate: string;
  priority: Priority;
  dependencies: string[];
  weight: number;
  status: TaskStatus;
  relatedVendorId?: string;
  notes: string;
  isMilestone?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BudgetItem {
  id: string;
  branchId: string;
  projectId: string;
  eventId?: string;
  category: string;
  description: string;
  estimatedAmount: number;
  approvedAmount: number;
  vendorId?: string;
  committedCost: number;
  actualCost: number;
  paidAmount: number;
  revision: number;
  notes: string;
  updatedAt: string;
}

export interface Venue {
  id: string;
  reference: string;
  branchId: string;
  name: string;
  city: string;
  locationPlaceholder: string;
  category: string;
  capacity: number;
  hallConfig: string;
  amenities: string[];
  parkingDescription: string;
  rentalRate: number;
  contactMasked: string;
  email: string;
  image: string;
  status: 'Active' | 'Inactive';
  notes: string;
}

export interface VenueReservation {
  id: string;
  branchId: string;
  projectId: string;
  eventId: string;
  venueId: string;
  hallArea: string;
  date: string;
  startTime: string;
  endTime: string;
  setupStartTime: string;
  dismantleEndTime: string;
  agreedCost: number;
  deposit: number;
  confirmationRef: string;
  status:
    | 'Shortlisted'
    | 'Enquiry Recorded'
    | 'Tentative Hold'
    | 'Confirmed — Demo'
    | 'Setup Scheduled'
    | 'Completed'
    | 'Cancelled';
  notes: string;
  createdAt: string;
}

export interface Vendor {
  id: string;
  reference: string;
  branchId: string;
  name: string;
  category: string;
  specialization: string;
  supportedLocations: string[];
  contactPerson: string;
  contactMasked: string;
  email: string;
  priceRangeMin: number;
  priceRangeMax: number;
  paymentTerms: string;
  rating: number;
  portfolioImage: string;
  isActive: boolean;
  notes: string;
}

export interface VendorQuotation {
  id: string;
  reference: string;
  branchId: string;
  projectId: string;
  eventId?: string;
  vendorId: string;
  category: string;
  servicePackage: string;
  quantity: number;
  unitPrice: number;
  totalQuoted: number;
  includedServices: string[];
  exclusions: string[];
  paymentTerms: string;
  availabilityStatus: 'Available — Demo' | 'Limited' | 'Unavailable';
  validUntil: string;
  selected?: boolean;
  selectionReason?: string;
  version: number;
  notes: string;
  createdAt: string;
}

export interface VendorAssignment {
  id: string;
  workOrderRef: string;
  branchId: string;
  projectId: string;
  eventId?: string;
  vendorId: string;
  category: string;
  description: string;
  date: string;
  startTime: string;
  endTime: string;
  coordinatorId: string;
  agreedCost: number;
  deposit: number;
  deliverables: string[];
  deliverablesCompleted: number;
  status:
    | 'Shortlisted'
    | 'Assigned'
    | 'Confirmation Pending'
    | 'Confirmed — Demo'
    | 'Preparation in Progress'
    | 'Service Recorded Complete'
    | 'Settlement Pending'
    | 'Closed'
    | 'Cancelled';
  notes: string;
  createdAt: string;
}

export interface MoodboardItem {
  id: string;
  title: string;
  category: string;
  imageUrl: string;
  note: string;
}

export interface CreativeMoodboard {
  id: string;
  branchId: string;
  projectId: string;
  title: string;
  conceptNotes: string;
  palette: string[];
  items: MoodboardItem[];
  version: number;
  revisions: { version: number; date: string; status: string; note: string }[];
  status:
    | 'Concept Draft'
    | 'Internal Review'
    | 'Client Review — Demo'
    | 'Revision Requested'
    | 'Approved — Demo'
    | 'Archived';
  updatedAt: string;
}

export interface DecorationRequirement {
  id: string;
  branchId: string;
  projectId: string;
  eventId: string;
  venueArea: string;
  category: string;
  description: string;
  quantity: number;
  vendorId?: string;
  estimatedCost: number;
  actualCost: number;
  setupStart: string;
  setupEnd: string;
  coordinatorId: string;
  status: 'Planned' | 'Assigned' | 'Setup Recorded' | 'Completed';
  notes: string;
}

export type RSVPStatus =
  | 'Not Recorded'
  | 'Invitation Prepared'
  | 'Invited — Demo'
  | 'Awaiting Response'
  | 'Attending — Demo'
  | 'Declined — Demo'
  | 'Tentative'
  | 'Cancelled';

export interface Guest {
  id: string;
  reference: string;
  branchId: string;
  projectId: string;
  name: string;
  group: string;
  familyGroup: string;
  relationship: string;
  contactMasked: string;
  accompanyingCount: number;
  invitedEventIds: string[];
  rsvpStatus: RSVPStatus;
  mealPreference: string;
  accommodationNeeded: boolean;
  transportNeeded: boolean;
  assignedTableId?: string;
  notes: string;
}

export interface RSVPRecord {
  id: string;
  projectId: string;
  eventId: string;
  guestId: string;
  status: RSVPStatus;
  attendeeCount: number;
  updatedAt: string;
  notes?: string;
}

export type SeatingElementType =
  | 'round-table'
  | 'rect-table'
  | 'long-table'
  | 'chairs-row'
  | 'stage'
  | 'dance-floor'
  | 'entrance'
  | 'buffet'
  | 'walkway'
  | 'decor';

export interface SeatingElement {
  id: string;
  label: string;
  type: SeatingElementType;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  capacity: number;
  guestGroup?: string;
  assignedGuestIds: string[];
  notes?: string;
}

export interface SeatingPlan {
  id: string;
  branchId: string;
  projectId: string;
  eventId: string;
  name: string;
  elements: SeatingElement[];
  updatedAt: string;
}

export interface InvitationRecord {
  id: string;
  branchId: string;
  projectId: string;
  eventId?: string;
  guestGroup: string;
  designReference: string;
  type: 'Printed Invitation' | 'Digital Invitation Reference' | 'Save-the-Date Reference' | 'Welcome Card' | 'Event Schedule Card';
  quantity: number;
  preparedDate: string;
  status: 'Draft' | 'Design Recorded' | 'Prepared' | 'Distribution Recorded — Demo' | 'Completed';
  notes: string;
}

export interface CateringPlan {
  id: string;
  branchId: string;
  projectId: string;
  eventId: string;
  vendorId: string;
  menuCategory: string;
  menuItems: string[];
  estimatedAdultCount: number;
  estimatedChildCount: number;
  confirmedGuestCount: number;
  extraAllowance: number;
  manualOverrideCount?: number;
  pricePerAttendee: number;
  additionalCharges: number;
  status: 'Planned' | 'Confirmed — Demo' | 'Completed';
  notes: string;
}

export interface MediaDeliverable {
  id: string;
  branchId: string;
  projectId: string;
  eventId?: string;
  vendorId: string;
  category: string;
  packageName: string;
  shootDate: string;
  agreedCost: number;
  expectedDeliveryDate: string;
  status: 'Planned' | 'Assigned' | 'Shoot Recorded' | 'Editing Status Recorded' | 'Review Pending' | 'Delivered — Demo' | 'Closed';
  notes: string;
}

export interface EntertainmentAssignment {
  id: string;
  branchId: string;
  projectId: string;
  eventId: string;
  vendorId: string;
  category: string;
  description: string;
  date: string;
  startTime: string;
  endTime: string;
  agreedCost: number;
  coordinatorId: string;
  status: 'Planned' | 'Confirmed — Demo' | 'Completed' | 'Cancelled';
  notes: string;
}

export interface BridalServiceAppointment {
  id: string;
  branchId: string;
  projectId: string;
  clientRef: string;
  category: string;
  providerId: string;
  location: string;
  date: string;
  startTime: string;
  durationMinutes: number;
  agreedCost: number;
  status: 'Scheduled' | 'Confirmed — Demo' | 'Completed' | 'Cancelled';
  notes: string;
}

export interface AccommodationArrangement {
  id: string;
  branchId: string;
  projectId: string;
  hotelName: string;
  guestGroup: string;
  checkIn: string;
  checkOut: string;
  roomCategory: string;
  roomCapacity: number;
  roomsBooked: number;
  assignedGuestCount: number;
  nightlyRate: number;
  bookingRef: string;
  status: 'Requested' | 'Held — Demo' | 'Confirmed — Demo' | 'Completed';
  notes: string;
}

export interface TransportAssignment {
  id: string;
  branchId: string;
  projectId: string;
  guestGroup: string;
  pickupLocation: string;
  destination: string;
  pickupDateTime: string;
  passengerCount: number;
  vehicleCategory: string;
  vehicleCapacity: number;
  providerName: string;
  estimatedCharge: number;
  coordinatorId: string;
  status: 'Planned' | 'Awaiting Assignment' | 'Assigned' | 'Confirmed — Demo' | 'Pickup Recorded' | 'Completed' | 'Cancelled';
  notes: string;
}

export interface RentalAsset {
  id: string;
  code: string;
  name: string;
  category: string;
  ownership: 'In-House' | 'External Rental';
  availableQty: number;
  reservedQty: number;
  rentalCost: number;
  storageLocation: string;
  status: 'Active' | 'Maintenance' | 'Retired';
}

export interface AssetReservation {
  id: string;
  branchId: string;
  projectId: string;
  eventId: string;
  assetId: string;
  quantity: number;
  date: string;
  status: 'Reserved' | 'Issued' | 'Returned' | 'Damaged/Loss';
  damageAdjustment: number;
  notes: string;
}

export interface RunSheetItem {
  id: string;
  branchId: string;
  projectId: string;
  eventId: string;
  timeBlock: string;
  activity: string;
  location: string;
  coordinatorId: string;
  vendorId?: string;
  dependency?: string;
  priority: Priority;
  status: 'Scheduled' | 'Ready — Administrative' | 'In Progress' | 'Delayed' | 'Completed' | 'Cancelled';
  notes: string;
}

export interface InvoiceLine {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  discount: number;
}

export interface Invoice {
  id: string;
  reference: string;
  branchId: string;
  clientId: string;
  projectId: string;
  coupleNames: string;
  items: InvoiceLine[];
  taxRate: number;
  issueDate: string;
  dueDate: string;
  status: 'Draft' | 'Issued' | 'Partially Paid' | 'Paid' | 'Overdue' | 'Cancelled';
  notes: string;
  createdAt: string;
}

export interface PaymentMilestone {
  id: string;
  branchId: string;
  projectId: string;
  clientId: string;
  label: string;
  percentage: number;
  amount: number;
  dueDate: string;
  paidAmount: number;
  status: 'Pending' | 'Partial' | 'Paid' | 'Overdue';
}

export interface Payment {
  id: string;
  reference: string;
  branchId: string;
  clientId: string;
  projectId: string;
  invoiceId?: string;
  milestoneId?: string;
  amount: number;
  date: string;
  method: 'Cash — Demo' | 'UPI — Simulated' | 'Card — Simulated' | 'Bank Transfer — Simulated' | 'Client Advance';
  transactionRef: string;
  isDeposit: boolean;
  notes: string;
  createdAt: string;
}

export interface VendorBill {
  id: string;
  reference: string;
  branchId: string;
  projectId: string;
  vendorId: string;
  workOrderRef: string;
  agreedCost: number;
  billedAmount: number;
  paidAmount: number;
  dueDate: string;
  status: 'Pending' | 'Partial' | 'Paid' | 'Overdue';
  notes: string;
  createdAt: string;
}

export interface Expense {
  id: string;
  reference: string;
  branchId: string;
  projectId?: string;
  eventId?: string;
  category: string;
  date: string;
  description: string;
  amount: number;
  payee: string;
  paymentMethod: string;
  receiptRef: string;
  isOverhead: boolean;
  status: 'Draft' | 'Pending Approval' | 'Approved' | 'Rejected' | 'Paid' | 'Cancelled';
  createdAt: string;
}

export interface RefundRecord {
  id: string;
  reference: string;
  branchId: string;
  projectId: string;
  clientId: string;
  cancellationDate: string;
  reason: string;
  recordedPayments: number;
  vendorLiabilities: number;
  approvedDeductions: number;
  refundAmount: number;
  status: 'Pending Approval' | 'Approved' | 'Processed — Demo' | 'Rejected';
  notes: string;
  createdAt: string;
}

export interface Employee {
  id: string;
  reference: string;
  branchId: string;
  name: string;
  role: string;
  department: string;
  joiningDate: string;
  employmentType: 'Full-Time' | 'Part-Time' | 'Contract';
  contactMasked: string;
  email: string;
  basicSalary: number;
  allowances: number;
  isActive: boolean;
}

export interface AttendanceRecord {
  id: string;
  branchId: string;
  employeeId: string;
  date: string;
  status: 'Present' | 'Absent' | 'Half Day' | 'On Leave' | 'Remote';
  checkIn?: string;
  checkOut?: string;
  notes?: string;
}

export interface LeaveRequest {
  id: string;
  branchId: string;
  employeeId: string;
  leaveType: 'Casual' | 'Sick' | 'Earned' | 'Unpaid';
  startDate: string;
  endDate: string;
  reason: string;
  status: 'Pending' | 'Approved' | 'Rejected';
}

export interface PayrollRecord {
  id: string;
  branchId: string;
  employeeId: string;
  period: string;
  basicSalary: number;
  allowances: number;
  deductions: number;
  grossPay: number;
  netPay: number;
  status: 'Draft' | 'Approved' | 'Paid — Demo';
  paidDate?: string;
}

export interface FeedbackRecord {
  id: string;
  branchId: string;
  projectId: string;
  targetType: 'Client' | 'Vendor';
  targetName: string;
  category: string;
  rating: number;
  comments: string;
  date: string;
}

export interface NotificationItem {
  id: string;
  branchId: string;
  title: string;
  message: string;
  category: string;
  severity: 'info' | 'warning' | 'danger' | 'success';
  link: string;
  isRead: boolean;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  branchId: string;
  module: string;
  action: string;
  recordRef: string;
  userRole: string;
  description: string;
  timestamp: string;
}

export interface ReferenceCounter {
  key: string;
  prefix: string;
  lastNumber: number;
  includeYear: boolean;
}

export interface AppSettings {
  id: string;
  companyName: string;
  currency: string;
  locale: string;
  timezone: string;
  dateFormat: string;
  defaultTaxRate: number;
  milestoneSplit: number[];
  compactTables: boolean;
}
