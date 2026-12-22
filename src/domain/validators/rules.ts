import type { ProjectTask, SeatingElement, VenueReservation, VendorAssignment } from '@/types/models';

export function timeToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

export function intervalsOverlap(
  startA: string,
  endA: string,
  startB: string,
  endB: string,
): boolean {
  const a0 = timeToMinutes(startA);
  const a1 = timeToMinutes(endA);
  const b0 = timeToMinutes(startB);
  const b1 = timeToMinutes(endB);
  return a0 < b1 && b0 < a1;
}

export function findVenueReservationConflict(
  existing: VenueReservation[],
  candidate: Pick<VenueReservation, 'id' | 'venueId' | 'hallArea' | 'date' | 'setupStartTime' | 'dismantleEndTime'>,
): VenueReservation | null {
  for (const res of existing) {
    if (res.id === candidate.id || res.status === 'Cancelled') continue;
    if (res.venueId !== candidate.venueId || res.date !== candidate.date) continue;
    if (res.hallArea.trim().toLowerCase() !== candidate.hallArea.trim().toLowerCase()) continue;
    if (
      intervalsOverlap(
        res.setupStartTime,
        res.dismantleEndTime,
        candidate.setupStartTime,
        candidate.dismantleEndTime,
      )
    ) {
      return res;
    }
  }
  return null;
}

export function findVendorConflict(
  existing: VendorAssignment[],
  candidate: Pick<VendorAssignment, 'id' | 'vendorId' | 'date' | 'startTime' | 'endTime'>,
): VendorAssignment | null {
  for (const a of existing) {
    if (a.id === candidate.id || a.status === 'Cancelled') continue;
    if (a.vendorId !== candidate.vendorId || a.date !== candidate.date) continue;
    if (intervalsOverlap(a.startTime, a.endTime, candidate.startTime, candidate.endTime)) {
      return a;
    }
  }
  return null;
}

export function hasCircularTaskDependency(
  tasks: ProjectTask[],
  taskId: string,
  newDependencyIds: string[],
): boolean {
  const adj = new Map<string, string[]>();
  for (const t of tasks) {
    adj.set(t.id, t.id === taskId ? newDependencyIds : t.dependencies);
  }
  if (!adj.has(taskId)) {
    adj.set(taskId, newDependencyIds);
  }

  const visited = new Set<string>();
  const stack = new Set<string>();

  function dfs(node: string): boolean {
    if (stack.has(node)) return true;
    if (visited.has(node)) return false;
    visited.add(node);
    stack.add(node);
    for (const dep of adj.get(node) || []) {
      if (dfs(dep)) return true;
    }
    stack.delete(node);
    return false;
  }

  return dfs(taskId);
}

export function validateSeatingAssignment(
  elements: SeatingElement[],
  tableId: string,
  guestId: string,
): { valid: boolean; reason?: string } {
  const target = elements.find((e) => e.id === tableId);
  if (!target) {
    return { valid: false, reason: 'Target table not found.' };
  }
  if (target.capacity <= 0) {
    return { valid: false, reason: 'Selected element does not have seating capacity.' };
  }
  const alreadyTable = elements.find(
    (e) => e.id !== tableId && e.assignedGuestIds.includes(guestId),
  );
  if (alreadyTable) {
    return {
      valid: false,
      reason: `Guest is already assigned to "${alreadyTable.label}". Remove them first or reassign.`,
    };
  }
  if (!target.assignedGuestIds.includes(guestId) && target.assignedGuestIds.length >= target.capacity) {
    return {
      valid: false,
      reason: `"${target.label}" is at full configured capacity (${target.capacity} seats).`,
    };
  }
  return { valid: true };
}

export function calculateProjectProgress(tasks: ProjectTask[]): number {
  const active = tasks.filter((t) => t.status !== 'Cancelled');
  if (active.length === 0) return 0;
  const totalWeight = active.reduce((acc, t) => acc + (t.weight || 1), 0);
  const doneWeight = active
    .filter((t) => t.status === 'Completed')
    .reduce((acc, t) => acc + (t.weight || 1), 0);
  return Math.round((doneWeight / totalWeight) * 100);
}
