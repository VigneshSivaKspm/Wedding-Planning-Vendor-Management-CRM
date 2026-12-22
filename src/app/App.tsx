import { Suspense, lazy, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { ensureSeeded } from '@/database/seed/seedData';
import { AppShell } from '@/components/layout/AppShell';
import { BrandLogo } from '@/components/branding/BrandLogo';
import { PoweredByLegendaryOne } from '@/components/branding/PoweredByLegendaryOne';
import { ErrorBoundary } from '@/app/ErrorBoundary';
import { PRODUCT_NAME, PRODUCT_TAGLINE } from '@/lib/utils';

// Route-level code splitting
const DashboardPage = lazy(() => import('@/features/dashboard/DashboardPage'));
const LeadsPage = lazy(() => import('@/features/leads/LeadsPage'));
const PipelinePage = lazy(() => import('@/features/pipeline/PipelinePage'));
const ConsultationsPage = lazy(() => import('@/features/consultations/ConsultationsPage'));
const FollowUpsPage = lazy(() => import('@/features/follow-ups/FollowUpsPage'));
const ClientsPage = lazy(() => import('@/features/clients/ClientsPage'));
const ProposalsPage = lazy(() => import('@/features/proposals/ProposalsPage'));
const QuotationsPage = lazy(() => import('@/features/quotations/QuotationsPage'));
const ProjectsPage = lazy(() => import('@/features/projects/ProjectsPage'));
const ProjectWorkspacePage = lazy(() => import('@/features/projects/ProjectWorkspacePage'));
const EventsPage = lazy(() => import('@/features/events/EventsPage'));
const CalendarPage = lazy(() => import('@/features/calendar/CalendarPage'));
const TasksPage = lazy(() => import('@/features/tasks/TasksPage'));
const TimelinePage = lazy(() => import('@/features/timeline/TimelinePage'));
const BudgetsPage = lazy(() => import('@/features/budgets/BudgetsPage'));
const VenuesPage = lazy(() => import('@/features/venues/VenuesPage'));
const VenueReservationsPage = lazy(() => import('@/features/venue-reservations/VenueReservationsPage'));
const VendorsPage = lazy(() => import('@/features/vendors/VendorsPage'));
const VendorQuotationsPage = lazy(() => import('@/features/vendor-quotations/VendorQuotationsPage'));
const VendorAssignmentsPage = lazy(() => import('@/features/vendor-assignments/VendorAssignmentsPage'));
const MoodboardsPage = lazy(() => import('@/features/moodboards/MoodboardsPage'));
const DecorationsPage = lazy(() => import('@/features/decorations/DecorationsPage'));
const GuestsPage = lazy(() => import('@/features/guests/GuestsPage'));
const RSVPPage = lazy(() => import('@/features/rsvp/RSVPPage'));
const SeatingPlannerPage = lazy(() => import('@/features/seating/SeatingPlannerPage'));
const RunSheetPage = lazy(() => import('@/features/run-sheet/RunSheetPage'));

import {
  AccommodationPage,
  BridalServicesPage,
  CateringPage,
  EntertainmentPage,
  EventCompletionPage,
  InvitationsPage,
  PhotographyPage,
  RentalsPage,
  TeamAssignmentsPage,
  TransportationPage,
} from '@/features/operations/OperationsPages';
import {
  BillingPage,
  ExpensesPage,
  MilestonesPage,
  PaymentsPage,
  ProfitabilityPage,
  RefundsPage,
  VendorPayablesPage,
} from '@/features/finance/FinancePages';
import {
  AttendancePage,
  EmployeesPage,
  FeedbackPage,
  LeavePage,
  PayrollPage,
} from '@/features/hr/HRPages';
import { ActivityHistoryPage, NotificationsPage, ReportsPage } from '@/features/insights/InsightsPages';
import { AboutPage, HelpPage, NotFoundPage, SettingsPage } from '@/features/settings/SettingsPages';

function BrandedLoader({ message = 'Preparing your wedding studio workspace...' }: { message?: string }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#F8F5F3] dark:bg-[#1B161C] p-6 text-center">
      <BrandLogo size="xl" />
      <h1 className="font-heading font-bold text-lg text-[#302730] dark:text-[#F8F1F5] mt-4">
        {PRODUCT_NAME}
      </h1>
      <p className="font-editorial italic text-base text-[#8A4961] dark:text-[#E2A5BB] mt-0.5">
        {PRODUCT_TAGLINE}
      </p>
      <div className="mt-5 w-44 h-1 rounded-full bg-[#E8DDE2] dark:bg-[#382D38] overflow-hidden">
        <div className="h-full w-1/2 bg-[#8A4961] rounded-full animate-pulse" />
      </div>
      <p className="text-xs text-[#756672] dark:text-[#C0B1BF] mt-3">{message}</p>
      <div className="mt-8">
        <PoweredByLegendaryOne />
      </div>
    </div>
  );
}

function PageFallback() {
  return (
    <div className="py-16 flex flex-col items-center justify-center gap-3 text-xs text-[var(--theme-text-muted)]">
      <div className="w-6 h-6 rounded-full border-2 border-[var(--theme-primary)] border-t-transparent animate-spin" />
      Loading workspace module...
    </div>
  );
}

export default function App() {
  const [ready, setReady] = useState(false);
  const [seedError, setSeedError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    ensureSeeded()
      .then(() => {
        if (active) setReady(true);
      })
      .catch((err) => {
        if (active) setSeedError(err instanceof Error ? err.message : 'Failed to initialize local database.');
      });
    return () => {
      active = false;
    };
  }, []);

  if (seedError) {
    return <BrandedLoader message={`Database initialization error: ${seedError}`} />;
  }

  if (!ready) {
    return <BrandedLoader />;
  }

  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Toaster richColors position="top-right" closeButton />
        <AppShell>
          <Suspense fallback={<PageFallback />}>
            <Routes>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/projects" element={<ProjectsPage />} />
              <Route path="/projects/:id" element={<ProjectWorkspacePage />} />
              <Route path="/calendar" element={<CalendarPage />} />
              <Route path="/tasks" element={<TasksPage />} />
              <Route path="/checklists" element={<TasksPage checklistMode />} />
              <Route path="/timeline" element={<TimelinePage />} />
              <Route path="/events" element={<EventsPage />} />
              <Route path="/budgets" element={<BudgetsPage />} />

              <Route path="/leads" element={<LeadsPage />} />
              <Route path="/pipeline" element={<PipelinePage />} />
              <Route path="/consultations" element={<ConsultationsPage />} />
              <Route path="/follow-ups" element={<FollowUpsPage />} />
              <Route path="/clients" element={<ClientsPage />} />
              <Route path="/proposals" element={<ProposalsPage />} />
              <Route path="/quotations" element={<QuotationsPage />} />

              <Route path="/venues" element={<VenuesPage />} />
              <Route path="/venue-reservations" element={<VenueReservationsPage />} />
              <Route path="/vendors" element={<VendorsPage />} />
              <Route path="/vendor-categories" element={<VendorsPage categoryView />} />
              <Route path="/vendor-quotations" element={<VendorQuotationsPage />} />
              <Route path="/vendor-assignments" element={<VendorAssignmentsPage />} />
              <Route path="/work-orders" element={<VendorAssignmentsPage workOrderMode />} />
              <Route path="/vendor-payables" element={<VendorPayablesPage />} />

              <Route path="/moodboards" element={<MoodboardsPage />} />
              <Route path="/decorations" element={<DecorationsPage />} />

              <Route path="/guests" element={<GuestsPage />} />
              <Route path="/rsvp" element={<RSVPPage />} />
              <Route path="/seating" element={<SeatingPlannerPage />} />
              <Route path="/invitations" element={<InvitationsPage />} />
              <Route path="/accommodation" element={<AccommodationPage />} />
              <Route path="/transportation" element={<TransportationPage />} />

              <Route path="/catering" element={<CateringPage />} />
              <Route path="/photography" element={<PhotographyPage />} />
              <Route path="/entertainment" element={<EntertainmentPage />} />
              <Route path="/bridal-services" element={<BridalServicesPage />} />
              <Route path="/rentals" element={<RentalsPage />} />
              <Route path="/team-assignments" element={<TeamAssignmentsPage />} />
              <Route path="/run-sheet" element={<RunSheetPage />} />
              <Route path="/event-completion" element={<EventCompletionPage />} />

              <Route path="/billing" element={<BillingPage />} />
              <Route path="/milestones" element={<MilestonesPage />} />
              <Route path="/payments" element={<PaymentsPage />} />
              <Route path="/expenses" element={<ExpensesPage />} />
              <Route path="/refunds" element={<RefundsPage />} />
              <Route path="/profitability" element={<ProfitabilityPage />} />

              <Route path="/employees" element={<EmployeesPage />} />
              <Route path="/attendance" element={<AttendancePage />} />
              <Route path="/leave" element={<LeavePage />} />
              <Route path="/payroll" element={<PayrollPage />} />
              <Route path="/feedback" element={<FeedbackPage />} />

              <Route path="/reports" element={<ReportsPage />} />
              <Route path="/notifications" element={<NotificationsPage />} />
              <Route path="/activity" element={<ActivityHistoryPage />} />

              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/help" element={<HelpPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </AppShell>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
