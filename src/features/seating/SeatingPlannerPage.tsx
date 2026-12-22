import { useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus, Trash2, FileDown, ZoomIn, ZoomOut, UserPlus, UserMinus } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { validateSeatingAssignment } from '@/domain/validators/rules';
import type { SeatingElement, SeatingElementType } from '@/types/models';
import { Button, Card, PageHeader, Select } from '@/components/ui/primitives';
import { generateId } from '@/lib/utils';
import { exportBrandedPDF } from '@/lib/exportUtils';

const ELEMENT_STYLES: Record<SeatingElementType, { fill: string; stroke: string; label: string }> = {
  'round-table': { fill: '#F4E9EC', stroke: '#8A4961', label: 'Round Table' },
  'rect-table': { fill: '#F4E9EC', stroke: '#8A4961', label: 'Rectangular Table' },
  'long-table': { fill: '#F4E9EC', stroke: '#8A4961', label: 'Long Dining Table' },
  'chairs-row': { fill: '#F8F5F3', stroke: '#756672', label: 'Chair Row' },
  stage: { fill: '#47313E', stroke: '#C5A46D', label: 'Stage' },
  'dance-floor': { fill: '#E8DDE2', stroke: '#8A4961', label: 'Dance Floor' },
  entrance: { fill: '#278266', stroke: '#278266', label: 'Entrance' },
  buffet: { fill: '#C5A46D', stroke: '#8F713F', label: 'Buffet Area' },
  walkway: { fill: '#EFEAE7', stroke: '#897C87', label: 'Walkway' },
  decor: { fill: '#DDB6C1', stroke: '#8A4961', label: 'Decor Zone' },
};

export default function SeatingPlannerPage() {
  const plans = useLiveQuery(() => db.seatingPlans.toArray()) ?? [];
  const allGuests = useLiveQuery(() => db.guests.toArray()) ?? [];
  const [selectedPlanId, setSelectedPlanId] = useState('seat-1');
  const [selectedElId, setSelectedElId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [dragState, setDragState] = useState<{ id: string; ox: number; oy: number } | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const plan = plans.find((p) => p.id === selectedPlanId) || plans[0];
  const projectGuests = useMemo(
    () => (plan ? allGuests.filter((g) => g.projectId === plan.projectId) : []),
    [allGuests, plan],
  );

  const assignedGuestIds = useMemo(() => {
    const s = new Set<string>();
    plan?.elements.forEach((el) => el.assignedGuestIds.forEach((id) => s.add(id)));
    return s;
  }, [plan]);

  const unassignedGuests = projectGuests.filter((g) => !assignedGuestIds.has(g.id));
  const selectedEl = plan?.elements.find((e) => e.id === selectedElId) || null;

  const totalSeats = plan?.elements.reduce((s, e) => s + e.capacity, 0) ?? 0;

  const updateElements = async (nextElements: SeatingElement[]) => {
    if (!plan) return;
    await db.seatingPlans.update(plan.id, { elements: nextElements, updatedAt: new Date().toISOString() });
  };

  const addElement = async (type: SeatingElementType) => {
    if (!plan) return;
    const isRound = type === 'round-table';
    const isTable = type.includes('table');
    const newEl: SeatingElement = {
      id: generateId(),
      label: isTable ? `Table ${plan.elements.filter((e) => e.capacity > 0).length + 1}` : ELEMENT_STYLES[type].label,
      type,
      x: 120 + (plan.elements.length % 4) * 30,
      y: 120 + (plan.elements.length % 4) * 20,
      width: isRound ? 100 : type === 'stage' ? 280 : 140,
      height: isRound ? 100 : type === 'entrance' ? 42 : 76,
      rotation: 0,
      capacity: isRound ? 8 : type === 'rect-table' ? 10 : type === 'long-table' ? 12 : 0,
      assignedGuestIds: [],
    };
    await updateElements([...plan.elements, newEl]);
    setSelectedElId(newEl.id);
    toast.success(`Added ${newEl.label}`);
  };

  const removeSelected = async () => {
    if (!plan || !selectedElId) return;
    await updateElements(plan.elements.filter((e) => e.id !== selectedElId));
    setSelectedElId(null);
    toast.success('Element removed');
  };

  const assignGuest = async (guestId: string) => {
    if (!plan || !selectedElId) {
      toast.info('Select a table on the canvas first.');
      return;
    }
    const check = validateSeatingAssignment(plan.elements, selectedElId, guestId);
    if (!check.valid) {
      toast.error(check.reason || 'Cannot assign guest.');
      return;
    }
    const next = plan.elements.map((e) =>
      e.id === selectedElId ? { ...e, assignedGuestIds: [...e.assignedGuestIds, guestId] } : e,
    );
    await updateElements(next);
    toast.success('Guest assigned to table');
  };

  const unassignGuest = async (guestId: string) => {
    if (!plan || !selectedElId) return;
    const next = plan.elements.map((e) =>
      e.id === selectedElId ? { ...e, assignedGuestIds: e.assignedGuestIds.filter((id) => id !== guestId) } : e,
    );
    await updateElements(next);
    toast.success('Guest removed from table');
  };

  const onPointerDown = (e: React.PointerEvent, el: SeatingElement) => {
    e.stopPropagation();
    setSelectedElId(el.id);
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const sx = (e.clientX - rect.left) / zoom;
    const sy = (e.clientY - rect.top) / zoom;
    setDragState({ id: el.id, ox: sx - el.x, oy: sy - el.y });
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragState || !plan || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const nx = Math.max(0, Math.min(760, Math.round((e.clientX - rect.left) / zoom - dragState.ox)));
    const ny = Math.max(0, Math.min(480, Math.round((e.clientY - rect.top) / zoom - dragState.oy)));
    // Optimistically update in DB via drag end; here we keep visual position snappy via direct DOM or fast update
    const next = plan.elements.map((el) => (el.id === dragState.id ? { ...el, x: nx, y: ny } : el));
    db.seatingPlans.update(plan.id, { elements: next, updatedAt: new Date().toISOString() });
  };

  const onPointerUp = () => setDragState(null);

  const handlePDF = async () => {
    if (!plan) return;
    await exportBrandedPDF({
      title: `Seating Chart — ${plan.name}`,
      subtitle: `Illustrative layout only — not a fire safety or egress certification.`,
      filename: `${plan.id}-seating-chart.pdf`,
      headers: ['Table / Zone', 'Capacity', 'Assigned Count', 'Assigned Guests'],
      rows: plan.elements
        .filter((e) => e.capacity > 0)
        .map((e) => [
          e.label,
          e.capacity,
          e.assignedGuestIds.length,
          e.assignedGuestIds.map((gid) => projectGuests.find((g) => g.id === gid)?.name || gid).join(', ') || '—',
        ]),
    });
    toast.success('Seating chart PDF exported');
  };

  return (
    <div className="space-y-4">
      <PageHeader
        editorial
        title="Interactive Wedding Seating Planner"
        subtitle="Drag tables to arrange your layout, click a table to assign guests, and prevent duplicate or over-capacity seating. Not a certified safety/egress plan."
        actions={
          <>
            <Select value={selectedPlanId} onChange={(e) => { setSelectedPlanId(e.target.value); setSelectedElId(null); }} className="w-64">
              {plans.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </Select>
            <Button variant="outline" size="sm" onClick={() => setZoom((z) => Math.max(0.6, z - 0.1))} aria-label="Zoom out"><ZoomOut className="w-3.5 h-3.5" /></Button>
            <Button variant="outline" size="sm" onClick={() => setZoom((z) => Math.min(1.5, z + 0.1))} aria-label="Zoom in"><ZoomIn className="w-3.5 h-3.5" /></Button>
            <Button variant="outline" size="sm" onClick={handlePDF}><FileDown className="w-3.5 h-3.5" />Export PDF</Button>
          </>
        }
      />

      {/* Toolbar */}
      <Card className="p-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <Button variant="outline" size="sm" onClick={() => addElement('round-table')}><Plus className="w-3.5 h-3.5" />Round Table (8)</Button>
          <Button variant="outline" size="sm" onClick={() => addElement('rect-table')}><Plus className="w-3.5 h-3.5" />Rect Table (10)</Button>
          <Button variant="outline" size="sm" onClick={() => addElement('stage')}><Plus className="w-3.5 h-3.5" />Stage</Button>
          <Button variant="outline" size="sm" onClick={() => addElement('buffet')}><Plus className="w-3.5 h-3.5" />Buffet</Button>
          <Button variant="outline" size="sm" onClick={() => addElement('dance-floor')}><Plus className="w-3.5 h-3.5" />Dance Floor</Button>
        </div>
        <div className="text-xs text-[var(--theme-text-secondary)] flex gap-4">
          <span>Seats: <strong className="text-[var(--theme-text)]">{totalSeats}</strong></span>
          <span>Assigned: <strong className="text-[var(--theme-success)]">{assignedGuestIds.size}</strong></span>
          <span>Unassigned: <strong className="text-[var(--theme-warning)]">{unassignedGuests.length}</strong></span>
        </div>
      </Card>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-4">
        {/* Visual SVG Canvas */}
        <Card className="xl:col-span-3 p-3 overflow-auto bg-[var(--theme-surface-2)]/40">
          {plan && (
            <svg
              ref={svgRef}
              width={860 * zoom}
              height={540 * zoom}
              viewBox="0 0 860 540"
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerLeave={onPointerUp}
              onClick={() => setSelectedElId(null)}
              className="bg-[var(--theme-surface)] rounded-lg border border-[var(--theme-border)] shadow-inner select-none touch-none"
            >
              <defs>
                <pattern id="grid" width="24" height="24" patternUnits="userSpaceOnUse">
                  <path d="M 24 0 L 0 0 0 24" fill="none" stroke="var(--theme-border)" strokeWidth="0.6" />
                </pattern>
              </defs>
              <rect width="860" height="540" fill="url(#grid)" />

              {plan.elements.map((el) => {
                const st = ELEMENT_STYLES[el.type];
                const isSelected = el.id === selectedElId;
                const isRound = el.type === 'round-table';
                const isDarkFill = el.type === 'stage' || el.type === 'entrance';
                return (
                  <g
                    key={el.id}
                    transform={`translate(${el.x}, ${el.y})`}
                    onPointerDown={(e) => onPointerDown(e, el)}
                    onClick={(e) => e.stopPropagation()}
                    className="cursor-grab active:cursor-grabbing"
                  >
                    {isRound ? (
                      <circle
                        cx={el.width / 2}
                        cy={el.height / 2}
                        r={el.width / 2}
                        fill={st.fill}
                        stroke={isSelected ? '#C5A46D' : st.stroke}
                        strokeWidth={isSelected ? 4 : 2}
                      />
                    ) : (
                      <rect
                        width={el.width}
                        height={el.height}
                        rx={8}
                        fill={st.fill}
                        stroke={isSelected ? '#C5A46D' : st.stroke}
                        strokeWidth={isSelected ? 4 : 2}
                      />
                    )}
                    <text
                      x={el.width / 2}
                      y={el.height / 2 - (el.capacity > 0 ? 6 : 0)}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fontSize="11"
                      fontWeight="700"
                      fill={isDarkFill ? '#FFFFFF' : '#302730'}
                    >
                      {el.label}
                    </text>
                    {el.capacity > 0 && (
                      <text
                        x={el.width / 2}
                        y={el.height / 2 + 12}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fontSize="10"
                        fill={el.assignedGuestIds.length >= el.capacity ? '#C44555' : '#756672'}
                        fontWeight="600"
                      >
                        {el.assignedGuestIds.length} / {el.capacity} seats
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          )}
        </Card>

        {/* Right Side Inspector & Guest Assignment */}
        <div className="space-y-4">
          <Card className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-heading font-semibold text-sm">
                {selectedEl ? selectedEl.label : 'Select a Table'}
              </h3>
              {selectedEl && (
                <Button variant="ghost" size="sm" onClick={removeSelected} title="Remove element">
                  <Trash2 className="w-3.5 h-3.5 text-[var(--theme-danger)]" />
                </Button>
              )}
            </div>
            {selectedEl && selectedEl.capacity > 0 ? (
              <div className="space-y-2">
                <div className="text-xs text-[var(--theme-text-muted)]">
                  {selectedEl.assignedGuestIds.length} of {selectedEl.capacity} seats assigned
                </div>
                <div className="space-y-1 max-h-40 overflow-y-auto">
                  {selectedEl.assignedGuestIds.map((gid) => {
                    const g = projectGuests.find((x) => x.id === gid);
                    return (
                      <div key={gid} className="flex items-center justify-between text-xs p-1.5 rounded bg-[var(--theme-surface-2)]">
                        <span className="truncate">{g?.name || gid}</span>
                        <button type="button" onClick={() => unassignGuest(gid)} className="text-[var(--theme-danger)] hover:opacity-75 cursor-pointer" aria-label={`Remove ${g?.name}`}>
                          <UserMinus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                  {selectedEl.assignedGuestIds.length === 0 && (
                    <div className="text-[11px] text-[var(--theme-text-muted)]">No guests seated yet.</div>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-xs text-[var(--theme-text-muted)]">
                Click any round or rectangular table on the canvas to view capacity and assign guests.
              </p>
            )}
          </Card>

          <Card className="p-4 space-y-2">
            <h3 className="font-heading font-semibold text-sm">Unassigned Guests ({unassignedGuests.length})</h3>
            <div className="space-y-1 max-h-[260px] overflow-y-auto">
              {unassignedGuests.map((g) => (
                <div key={g.id} className="flex items-center justify-between gap-2 p-1.5 rounded hover:bg-[var(--theme-surface-2)] text-xs">
                  <div className="min-w-0">
                    <div className="font-medium truncate">{g.name}</div>
                    <div className="text-[10px] text-[var(--theme-text-muted)] truncate">{g.group}</div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => assignGuest(g.id)}
                    disabled={!selectedEl || selectedEl.capacity === 0}
                    className="h-7 px-2"
                    title="Assign to selected table"
                  >
                    <UserPlus className="w-3 h-3" />
                  </Button>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
