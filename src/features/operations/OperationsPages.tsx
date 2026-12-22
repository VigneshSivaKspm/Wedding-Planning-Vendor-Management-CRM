import { useLiveQuery } from 'dexie-react-hooks';
import { differenceInCalendarDays, parseISO } from 'date-fns';
import { db } from '@/database/db';
import { calculateAccommodationCost, calculateCateringCost } from '@/domain/calculations/finance';
import { DataTable } from '@/components/shared/DataTable';
import { Card, PageHeader, StatusBadge } from '@/components/ui/primitives';
import { formatCurrency, formatDate } from '@/lib/utils';

export function InvitationsPage() {
  const rows = useLiveQuery(() => db.invitations.toArray()) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray()) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Invitation Register" subtitle="Administrative invitation tracking — no external messages or physical orders are dispatched." />
      <DataTable
        data={rows}
        exportFilename="leo-invitations.csv"
        columns={[
          { accessorKey: 'designReference', header: 'Design Ref', cell: (i) => <span className="font-mono text-xs text-[var(--theme-primary)]">{String(i.getValue())}</span> },
          { accessorKey: 'projectId', header: 'Project', cell: (i) => projects.find((p) => p.id === i.getValue())?.coupleNames || '—' },
          { accessorKey: 'type', header: 'Type' },
          { accessorKey: 'guestGroup', header: 'Guest Group' },
          { accessorKey: 'quantity', header: 'Qty' },
          { accessorKey: 'preparedDate', header: 'Prepared', cell: (i) => formatDate(String(i.getValue())) },
          { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
        ]}
      />
    </div>
  );
}

export function CateringPage() {
  const rows = useLiveQuery(() => db.cateringPlans.toArray()) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray()) ?? [];
  const vendors = useLiveQuery(() => db.vendors.toArray()) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Catering Coordination" subtitle="Billable counts derived from planning records. Allergen/dietary compliance is not inferred." />
      <DataTable
        data={rows}
        exportFilename="leo-catering.csv"
        columns={[
          { accessorKey: 'projectId', header: 'Project', cell: (i) => projects.find((p) => p.id === i.getValue())?.coupleNames || '—' },
          { accessorKey: 'vendorId', header: 'Caterer', cell: (i) => vendors.find((v) => v.id === i.getValue())?.name || '—' },
          { accessorKey: 'menuCategory', header: 'Menu Category' },
          { accessorKey: 'confirmedGuestCount', header: 'Confirmed' },
          { accessorKey: 'extraAllowance', header: 'Extra Buffer' },
          { accessorKey: 'pricePerAttendee', header: 'Rate/Head', cell: (i) => formatCurrency(Number(i.getValue())) },
          {
            id: 'estTotal',
            header: 'Est. Total Cost',
            cell: ({ row }) => {
              const r = row.original;
              const heads = r.manualOverrideCount ?? r.confirmedGuestCount + r.extraAllowance;
              return <span className="font-semibold tabular-nums">{formatCurrency(calculateCateringCost(heads, r.pricePerAttendee, r.additionalCharges))}</span>;
            },
          },
          { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
        ]}
      />
    </div>
  );
}

export function PhotographyPage() {
  const rows = useLiveQuery(() => db.mediaDeliverables.toArray()) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray()) ?? [];
  const vendors = useLiveQuery(() => db.vendors.toArray()) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Photography & Videography" subtitle="Track shoot schedules, packages, and fictional post-wedding media deliverables." />
      <DataTable
        data={rows}
        exportFilename="leo-media-deliverables.csv"
        columns={[
          { accessorKey: 'projectId', header: 'Project', cell: (i) => projects.find((p) => p.id === i.getValue())?.coupleNames || '—' },
          { accessorKey: 'vendorId', header: 'Studio', cell: (i) => vendors.find((v) => v.id === i.getValue())?.name || '—' },
          { accessorKey: 'category', header: 'Category' },
          { accessorKey: 'packageName', header: 'Package' },
          { accessorKey: 'shootDate', header: 'Shoot Date', cell: (i) => formatDate(String(i.getValue())) },
          { accessorKey: 'expectedDeliveryDate', header: 'Expected Delivery', cell: (i) => formatDate(String(i.getValue())) },
          { accessorKey: 'agreedCost', header: 'Agreed Cost', cell: (i) => formatCurrency(Number(i.getValue())) },
          { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
        ]}
      />
    </div>
  );
}

export function EntertainmentPage() {
  const rows = useLiveQuery(() => db.entertainment.toArray()) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray()) ?? [];
  const vendors = useLiveQuery(() => db.vendors.toArray()) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Entertainment & Artists" subtitle="Coordinate DJs, live bands, classical ensembles, and evening performance schedules." />
      <DataTable
        data={rows}
        exportFilename="leo-entertainment.csv"
        columns={[
          { accessorKey: 'description', header: 'Performance', cell: (i) => <span className="font-medium">{String(i.getValue())}</span> },
          { accessorKey: 'projectId', header: 'Project', cell: (i) => projects.find((p) => p.id === i.getValue())?.coupleNames || '—' },
          { accessorKey: 'vendorId', header: 'Artist / Vendor', cell: (i) => vendors.find((v) => v.id === i.getValue())?.name || '—' },
          { accessorKey: 'date', header: 'Date', cell: (i) => formatDate(String(i.getValue())) },
          { id: 'time', header: 'Slot', cell: ({ row }) => `${row.original.startTime}–${row.original.endTime}` },
          { accessorKey: 'agreedCost', header: 'Cost', cell: (i) => formatCurrency(Number(i.getValue())) },
          { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
        ]}
      />
    </div>
  );
}

export function BridalServicesPage() {
  const rows = useLiveQuery(() => db.bridalAppointments.toArray()) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray()) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Bridal Services & Styling Appointments" subtitle="Administrative appointment schedule — no cosmetic or health advice provided." />
      <DataTable
        data={rows}
        exportFilename="leo-bridal-services.csv"
        columns={[
          { accessorKey: 'clientRef', header: 'Client Ref', cell: (i) => <span className="font-medium">{String(i.getValue())}</span> },
          { accessorKey: 'projectId', header: 'Project', cell: (i) => projects.find((p) => p.id === i.getValue())?.coupleNames || '—' },
          { accessorKey: 'category', header: 'Service' },
          { accessorKey: 'date', header: 'Date', cell: (i) => formatDate(String(i.getValue())) },
          { accessorKey: 'startTime', header: 'Start' },
          { accessorKey: 'durationMinutes', header: 'Mins' },
          { accessorKey: 'agreedCost', header: 'Cost', cell: (i) => formatCurrency(Number(i.getValue())) },
          { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
        ]}
      />
    </div>
  );
}

export function AccommodationPage() {
  const rows = useLiveQuery(() => db.accommodations.toArray()) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray()) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Guest Accommodation & Rooming Lists" subtitle="Fictional hotel partner blocks and room capacity checks — no live hotel reservations." />
      <DataTable
        data={rows}
        exportFilename="leo-accommodation.csv"
        columns={[
          { accessorKey: 'bookingRef', header: 'Booking Ref', cell: (i) => <span className="font-mono text-xs text-[var(--theme-primary)]">{String(i.getValue())}</span> },
          { accessorKey: 'hotelName', header: 'Hotel Partner', cell: (i) => <span className="font-medium">{String(i.getValue())}</span> },
          { accessorKey: 'projectId', header: 'Project', cell: (i) => projects.find((p) => p.id === i.getValue())?.coupleNames || '—' },
          { accessorKey: 'checkIn', header: 'Check-In', cell: (i) => formatDate(String(i.getValue())) },
          { accessorKey: 'checkOut', header: 'Check-Out', cell: (i) => formatDate(String(i.getValue())) },
          { accessorKey: 'roomsBooked', header: 'Rooms' },
          { accessorKey: 'assignedGuestCount', header: 'Guests' },
          {
            id: 'estCost',
            header: 'Est. Cost',
            cell: ({ row }) => {
              const nights = Math.max(1, differenceInCalendarDays(parseISO(row.original.checkOut), parseISO(row.original.checkIn)));
              return <span className="font-semibold tabular-nums">{formatCurrency(calculateAccommodationCost(nights, row.original.roomsBooked, row.original.nightlyRate))}</span>;
            },
          },
          { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
        ]}
      />
    </div>
  );
}

export function TransportationPage() {
  const rows = useLiveQuery(() => db.transports.toArray()) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray()) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Guest Transportation & Logistics" subtitle="Airport transfers, vehicle assignments, and guest pickup schedules." />
      <DataTable
        data={rows}
        exportFilename="leo-transportation.csv"
        columns={[
          { accessorKey: 'projectId', header: 'Project', cell: (i) => projects.find((p) => p.id === i.getValue())?.coupleNames || '—' },
          { accessorKey: 'guestGroup', header: 'Guest Group' },
          { accessorKey: 'vehicleCategory', header: 'Vehicle' },
          { accessorKey: 'passengerCount', header: 'Pax' },
          { accessorKey: 'pickupLocation', header: 'Pickup' },
          { accessorKey: 'destination', header: 'Destination' },
          { accessorKey: 'estimatedCharge', header: 'Est. Charge', cell: (i) => formatCurrency(Number(i.getValue())) },
          { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
        ]}
      />
    </div>
  );
}

export function RentalsPage() {
  const assets = useLiveQuery(() => db.rentalAssets.toArray()) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Equipment & Rental Asset Register" subtitle="Track in-house inventory and externally rented wedding assets." />
      <DataTable
        data={assets}
        exportFilename="leo-rental-assets.csv"
        columns={[
          { accessorKey: 'code', header: 'Code', cell: (i) => <span className="font-mono text-xs text-[var(--theme-primary)]">{String(i.getValue())}</span> },
          { accessorKey: 'name', header: 'Asset Name', cell: (i) => <span className="font-medium">{String(i.getValue())}</span> },
          { accessorKey: 'category', header: 'Category' },
          { accessorKey: 'ownership', header: 'Ownership' },
          { accessorKey: 'availableQty', header: 'Available' },
          { accessorKey: 'reservedQty', header: 'Reserved' },
          { accessorKey: 'rentalCost', header: 'Unit Rate', cell: (i) => formatCurrency(Number(i.getValue())) },
          { accessorKey: 'storageLocation', header: 'Storage' },
          { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
        ]}
      />
    </div>
  );
}

export function TeamAssignmentsPage() {
  const events = useLiveQuery(() => db.events.toArray()) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray()) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Team Assignments" subtitle="Event coordinators and staff responsibilities across upcoming celebrations." />
      <DataTable
        data={events}
        exportFilename="leo-team-assignments.csv"
        columns={[
          { accessorKey: 'title', header: 'Event', cell: (i) => <span className="font-medium">{String(i.getValue())}</span> },
          { accessorKey: 'date', header: 'Date', cell: (i) => formatDate(String(i.getValue())) },
          { id: 'slot', header: 'Time', cell: ({ row }) => `${row.original.startTime}–${row.original.endTime}` },
          { accessorKey: 'coordinatorId', header: 'Assigned Coordinator', cell: (i) => employees.find((e) => e.id === i.getValue())?.name || 'Unassigned' },
          { accessorKey: 'hallArea', header: 'Zone / Area' },
          { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
        ]}
      />
    </div>
  );
}

export function EventCompletionPage() {
  const projects = useLiveQuery(() => db.projects.toArray()) ?? [];
  const events = useLiveQuery(() => db.events.toArray()) ?? [];
  const bills = useLiveQuery(() => db.vendorBills.toArray()) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Event Completion & Project Closure" subtitle="Track operational event completion independently from pending financial settlements." />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {projects.map((p) => {
          const pEvents = events.filter((e) => e.projectId === p.id);
          const doneEvents = pEvents.filter((e) => e.status === 'Completed').length;
          const unpaidBills = bills.filter((b) => b.projectId === p.id && b.status !== 'Paid').length;
          return (
            <Card key={p.id} className="p-4 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-mono text-[10px] text-[var(--theme-primary)]">{p.reference}</div>
                  <div className="font-heading font-semibold text-sm">{p.title}</div>
                </div>
                <StatusBadge status={p.status} />
              </div>
              <div className="text-xs text-[var(--theme-text-secondary)] flex flex-wrap gap-4">
                <span>Events Completed: <strong>{doneEvents}/{pEvents.length}</strong></span>
                <span>Pending Vendor Bills: <strong>{unpaidBills}</strong></span>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
