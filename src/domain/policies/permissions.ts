import type { PermissionAction, UserRole } from '@/types/models';

export const ALL_ROLES: UserRole[] = [
  'Super Administrator',
  'Wedding Planning Company Owner',
  'Branch Manager',
  'Lead Wedding Planner',
  'Assistant Wedding Planner',
  'Client Relationship Executive',
  'Creative Director',
  'Decoration Coordinator',
  'Vendor Coordinator',
  'Guest Relations Executive',
  'Event Operations Manager',
  'Event Coordinator',
  'Accountant',
  'HR Manager',
];

const ALL_ACTIONS: PermissionAction[] = [
  'view', 'create', 'edit', 'archive', 'restore', 'assign', 'approve', 'export', 'manageSettings',
];

export const ROLE_PERMISSIONS: Record<UserRole, PermissionAction[]> = {
  'Super Administrator': ALL_ACTIONS,
  'Wedding Planning Company Owner': ALL_ACTIONS,
  'Branch Manager': ['view', 'create', 'edit', 'archive', 'restore', 'assign', 'approve', 'export'],
  'Lead Wedding Planner': ['view', 'create', 'edit', 'assign', 'approve', 'export'],
  'Assistant Wedding Planner': ['view', 'create', 'edit', 'export'],
  'Client Relationship Executive': ['view', 'create', 'edit', 'export'],
  'Creative Director': ['view', 'create', 'edit', 'approve', 'export'],
  'Decoration Coordinator': ['view', 'create', 'edit', 'assign'],
  'Vendor Coordinator': ['view', 'create', 'edit', 'assign', 'export'],
  'Guest Relations Executive': ['view', 'create', 'edit', 'export'],
  'Event Operations Manager': ['view', 'create', 'edit', 'assign', 'approve', 'export'],
  'Event Coordinator': ['view', 'create', 'edit'],
  'Accountant': ['view', 'create', 'edit', 'approve', 'export'],
  'HR Manager': ['view', 'create', 'edit', 'archive', 'approve', 'export'],
};

export function hasPermission(role: UserRole, action: PermissionAction): boolean {
  return ROLE_PERMISSIONS[role]?.includes(action) ?? false;
}

export const ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  'Super Administrator': 'Full access to all demonstration modules, settings, and records.',
  'Wedding Planning Company Owner': 'Business overview, profitability, team performance, and settings.',
  'Branch Manager': 'Branch operations, approvals, projects, and staff oversight.',
  'Lead Wedding Planner': 'Consultations, projects, timelines, budgets, and vendor coordination.',
  'Assistant Wedding Planner': 'Task tracking, checklists, and supporting coordination.',
  'Client Relationship Executive': 'Leads, enquiries, follow-ups, clients, and proposals.',
  'Creative Director': 'Moodboards, color palettes, decoration design review, and approvals.',
  'Decoration Coordinator': 'Decoration requirements, stage design, and setup schedules.',
  'Vendor Coordinator': 'Vendor quotes, assignments, work orders, and deliverables.',
  'Guest Relations Executive': 'Guest lists, RSVP tracking, seating plans, and hospitality.',
  'Event Operations Manager': 'Run sheets, event schedules, team assignments, and closure.',
  'Event Coordinator': 'On-ground event execution checklists and run sheet updates.',
  'Accountant': 'Invoices, milestones, payments, vendor payables, and profitability.',
  'HR Manager': 'Employees, attendance, leave requests, and payroll.',
};
