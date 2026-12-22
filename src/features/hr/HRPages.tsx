import { useLiveQuery } from 'dexie-react-hooks';
import { FileDown, Star } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { calculatePayroll } from '@/domain/calculations/finance';
import { DataTable } from '@/components/shared/DataTable';
import { Button, PageHeader, StatusBadge } from '@/components/ui/primitives';
import { formatCurrency, formatDate } from '@/lib/utils';
import { exportBrandedPDF } from '@/lib/exportUtils';

export function EmployeesPage() {
  const employees = useLiveQuery(() => db.employees.toArray()) ?? [];
  const branches = useLiveQuery(() => db.branches.toArray()) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Employee Directory" subtitle="Fictional wedding studio team members and role allocations." />
      <DataTable
        data={employees}
        exportFilename="leo-employees.csv"
        columns={[
          { accessorKey: 'reference', header: 'Emp ID', cell: (i) => <span className="font-mono text-xs text-[var(--theme-primary)]">{String(i.getValue())}</span> },
          { accessorKey: 'name', header: 'Name', cell: (i) => <span className="font-medium">{String(i.getValue())}</span> },
          { accessorKey: 'role', header: 'Role' },
          { accessorKey: 'department', header: 'Department' },
          { accessorKey: 'branchId', header: 'Branch', cell: (i) => branches.find((b) => b.id === i.getValue())?.city || '—' },
          { accessorKey: 'employmentType', header: 'Type' },
          { accessorKey: 'basicSalary', header: 'Basic Pay', cell: (i) => formatCurrency(Number(i.getValue())) },
        ]}
      />
    </div>
  );
}

export function AttendancePage() {
  const attendance = useLiveQuery(() => db.attendance.toArray()) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray()) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Staff Attendance" subtitle="Daily demonstration attendance register." />
      <DataTable
        data={attendance}
        exportFilename="leo-attendance.csv"
        columns={[
          { accessorKey: 'employeeId', header: 'Employee', cell: (i) => employees.find((e) => e.id === i.getValue())?.name || '—' },
          { accessorKey: 'date', header: 'Date', cell: (i) => formatDate(String(i.getValue())) },
          { accessorKey: 'checkIn', header: 'Check-In', cell: (i) => String(i.getValue() || '—') },
          { accessorKey: 'checkOut', header: 'Check-Out', cell: (i) => String(i.getValue() || '—') },
          { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
        ]}
      />
    </div>
  );
}

export function LeavePage() {
  const leaves = useLiveQuery(() => db.leaveRequests.toArray()) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray()) ?? [];
  const setLeaveStatus = async (id: string, status: 'Approved' | 'Rejected') => {
    await db.leaveRequests.update(id, { status });
    toast.success(`Leave request ${status.toLowerCase()}`);
  };
  return (
    <div className="space-y-5">
      <PageHeader title="Leave Management" subtitle="Review leave requests affecting event-day team availability." />
      <DataTable
        data={leaves}
        exportFilename="leo-leaves.csv"
        columns={[
          { accessorKey: 'employeeId', header: 'Employee', cell: (i) => employees.find((e) => e.id === i.getValue())?.name || '—' },
          { accessorKey: 'leaveType', header: 'Type' },
          { accessorKey: 'startDate', header: 'From', cell: (i) => formatDate(String(i.getValue())) },
          { accessorKey: 'endDate', header: 'To', cell: (i) => formatDate(String(i.getValue())) },
          { accessorKey: 'reason', header: 'Reason' },
          { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
          {
            id: 'actions',
            header: 'Decision',
            enableSorting: false,
            cell: ({ row }) =>
              row.original.status === 'Pending' ? (
                <div className="flex gap-1">
                  <Button size="sm" variant="outline" onClick={() => setLeaveStatus(row.original.id, 'Approved')}>Approve</Button>
                  <Button size="sm" variant="ghost" onClick={() => setLeaveStatus(row.original.id, 'Rejected')}>Reject</Button>
                </div>
              ) : null,
          },
        ]}
      />
    </div>
  );
}

export function PayrollPage() {
  const payroll = useLiveQuery(() => db.payroll.toArray()) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray()) ?? [];

  const exportPayslip = async (pr: typeof payroll[number]) => {
    const emp = employees.find((e) => e.id === pr.employeeId);
    const calc = calculatePayroll(pr.basicSalary, pr.allowances, pr.deductions);
    await exportBrandedPDF({
      title: `Employee Payslip — ${emp?.name || 'Employee'}`,
      subtitle: `Period: ${pr.period} • Demonstration Payslip (not statutory payroll)`,
      reference: emp?.reference,
      filename: `payslip-${emp?.reference || pr.id}-${pr.period}.pdf`,
      headers: ['Component', 'Amount'],
      rows: [
        ['Basic Salary', formatCurrency(pr.basicSalary)],
        ['Allowances', formatCurrency(pr.allowances)],
        ['Gross Pay', formatCurrency(calc.grossPay)],
        ['Demo Deductions', `- ${formatCurrency(pr.deductions)}`],
      ],
      summaryLines: [{ label: 'Net Pay:', value: formatCurrency(calc.netPay) }],
    });
    toast.success('Payslip PDF exported');
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Payroll" subtitle="Simulated payroll register — not compliant with statutory payroll filings." />
      <DataTable
        data={payroll}
        exportFilename="leo-payroll.csv"
        columns={[
          { accessorKey: 'employeeId', header: 'Employee', cell: (i) => employees.find((e) => e.id === i.getValue())?.name || '—' },
          { accessorKey: 'period', header: 'Period' },
          { accessorKey: 'grossPay', header: 'Gross Pay', cell: (i) => formatCurrency(Number(i.getValue())) },
          { accessorKey: 'deductions', header: 'Deductions', cell: (i) => formatCurrency(Number(i.getValue())) },
          { accessorKey: 'netPay', header: 'Net Pay', cell: (i) => <span className="font-semibold tabular-nums">{formatCurrency(Number(i.getValue()))}</span> },
          { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
          { id: 'pdf', header: 'Payslip', enableSorting: false, cell: ({ row }) => <Button variant="ghost" size="sm" onClick={() => exportPayslip(row.original)}><FileDown className="w-3.5 h-3.5" /></Button> },
        ]}
      />
    </div>
  );
}

export function FeedbackPage() {
  const feedback = useLiveQuery(() => db.feedback.toArray()) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Client Feedback & Vendor Ratings" subtitle="Fictional demonstration reviews — not verified real-world feedback." />
      <DataTable
        data={feedback}
        exportFilename="leo-feedback.csv"
        columns={[
          { accessorKey: 'targetType', header: 'Type' },
          { accessorKey: 'targetName', header: 'Client / Vendor', cell: (i) => <span className="font-medium">{String(i.getValue())}</span> },
          { accessorKey: 'category', header: 'Category' },
          { accessorKey: 'rating', header: 'Rating', cell: (i) => <span className="inline-flex items-center gap-1 font-semibold"><Star className="w-3.5 h-3.5 fill-[#C5A46D] text-[#C5A46D]" />{String(i.getValue())}</span> },
          { accessorKey: 'comments', header: 'Comments' },
          { accessorKey: 'date', header: 'Date', cell: (i) => formatDate(String(i.getValue())) },
        ]}
      />
    </div>
  );
}
