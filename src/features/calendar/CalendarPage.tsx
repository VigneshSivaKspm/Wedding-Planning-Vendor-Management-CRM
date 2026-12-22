import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  addMonths,
  subMonths,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  format,
  isSameMonth,
  isToday,
} from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { Button, Card, PageHeader, StatusBadge } from '@/components/ui/primitives';
import { formatDate } from '@/lib/utils';

export default function CalendarPage() {
  const branchId = useAppStore((s) => s.activeBranchId);
  const [cursor, setCursor] = useState(new Date());
  const [view, setView] = useState<'month' | 'list'>('month');

  const events = useLiveQuery(() => db.events.toArray()) ?? [];
  const filtered = branchId === 'all' ? events : events.filter((e) => e.branchId === branchId);

  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(cursor));
    const end = endOfWeek(endOfMonth(cursor));
    return eachDayOfInterval({ start, end });
  }, [cursor]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Master Wedding Calendar"
        subtitle="Unified view of scheduled ceremonies, receptions, consultations, and milestones."
        actions={
          <div className="flex items-center gap-2">
            <Button variant={view === 'month' ? 'primary' : 'outline'} size="sm" onClick={() => setView('month')}>Month</Button>
            <Button variant={view === 'list' ? 'primary' : 'outline'} size="sm" onClick={() => setView('list')}>List View</Button>
          </div>
        }
      />

      <Card className="p-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" onClick={() => setCursor(subMonths(cursor, 1))} aria-label="Previous month">
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <h2 className="font-heading font-semibold text-base min-w-[150px] text-center">
              {format(cursor, 'MMMM yyyy')}
            </h2>
            <Button variant="outline" size="icon" onClick={() => setCursor(addMonths(cursor, 1))} aria-label="Next month">
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
          <Button variant="ghost" size="sm" onClick={() => setCursor(new Date())}>Today</Button>
        </div>

        {view === 'month' ? (
          <div className="grid grid-cols-7 gap-px bg-[var(--theme-border)] border border-[var(--theme-border)] rounded-lg overflow-hidden">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="bg-[var(--theme-surface-2)] px-2 py-2 text-[11px] font-semibold text-center text-[var(--theme-text-secondary)]">
                {d}
              </div>
            ))}
            {days.map((day) => {
              const key = format(day, 'yyyy-MM-dd');
              const dayEvents = filtered.filter((e) => e.date === key);
              const inMonth = isSameMonth(day, cursor);
              return (
                <div
                  key={key}
                  className={`min-h-[96px] p-1.5 bg-[var(--theme-surface)] ${!inMonth ? 'opacity-45' : ''}`}
                >
                  <div
                    className={`text-[11px] font-semibold w-6 h-6 rounded-full flex items-center justify-center mb-1 ${
                      isToday(day) ? 'bg-[var(--theme-primary)] text-white' : 'text-[var(--theme-text-secondary)]'
                    }`}
                  >
                    {format(day, 'd')}
                  </div>
                  <div className="space-y-1">
                    {dayEvents.slice(0, 3).map((ev) => (
                      <div
                        key={ev.id}
                        title={`${ev.title} (${ev.startTime}–${ev.endTime})`}
                        className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--theme-primary)]/12 text-[var(--theme-primary)] font-medium truncate"
                      >
                        {ev.startTime} {ev.eventType}
                      </div>
                    ))}
                    {dayEvents.length > 3 && (
                      <div className="text-[9px] text-[var(--theme-text-muted)] px-1">+{dayEvents.length - 3} more</div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="divide-y divide-[var(--theme-border)]">
            {[...filtered]
              .sort((a, b) => a.date.localeCompare(b.date))
              .map((ev) => (
                <div key={ev.id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-medium">{ev.title}</div>
                    <div className="text-xs text-[var(--theme-text-muted)]">{formatDate(ev.date)} • {ev.startTime}–{ev.endTime} • {ev.hallArea}</div>
                  </div>
                  <StatusBadge status={ev.status} />
                </div>
              ))}
          </div>
        )}
      </Card>
    </div>
  );
}
