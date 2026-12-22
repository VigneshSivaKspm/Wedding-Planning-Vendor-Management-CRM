import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Search, HeartHandshake, Users, Store, Building2, FileText, CreditCard } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { Modal, Input } from '@/components/ui/primitives';

interface SearchResult {
  id: string;
  group: string;
  label: string;
  sub: string;
  path: string;
  icon: React.ReactNode;
}

export function GlobalSearch() {
  const open = useAppStore((s) => s.globalSearchOpen);
  const setOpen = useAppStore((s) => s.setGlobalSearchOpen);
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(!open);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, setOpen]);

  const projects = useLiveQuery(() => (open ? db.projects.toArray() : []), [open]) ?? [];
  const leads = useLiveQuery(() => (open ? db.leads.toArray() : []), [open]) ?? [];
  const vendors = useLiveQuery(() => (open ? db.vendors.toArray() : []), [open]) ?? [];
  const venues = useLiveQuery(() => (open ? db.venues.toArray() : []), [open]) ?? [];
  const invoices = useLiveQuery(() => (open ? db.invoices.toArray() : []), [open]) ?? [];
  const employees = useLiveQuery(() => (open ? db.employees.toArray() : []), [open]) ?? [];

  const results = useMemo<SearchResult[]>(() => {
    const q = query.trim().toLowerCase();
    const list: SearchResult[] = [];
    projects.forEach((p) => {
      if (!q || p.title.toLowerCase().includes(q) || p.reference.toLowerCase().includes(q) || p.coupleNames.toLowerCase().includes(q)) {
        list.push({ id: p.id, group: 'Wedding Projects', label: p.title, sub: `${p.reference} • ${p.status}`, path: `/projects/${p.id}`, icon: <HeartHandshake className="w-4 h-4" /> });
      }
    });
    leads.forEach((l) => {
      if (!q || l.coupleNames.toLowerCase().includes(q) || l.reference.toLowerCase().includes(q) || l.clientName.toLowerCase().includes(q)) {
        list.push({ id: l.id, group: 'Leads & Enquiries', label: `${l.coupleNames} (${l.clientName})`, sub: `${l.reference} • ${l.status}`, path: '/leads', icon: <Users className="w-4 h-4" /> });
      }
    });
    vendors.forEach((v) => {
      if (!q || v.name.toLowerCase().includes(q) || v.category.toLowerCase().includes(q)) {
        list.push({ id: v.id, group: 'Vendors', label: v.name, sub: `${v.category} • ${v.reference}`, path: '/vendors', icon: <Store className="w-4 h-4" /> });
      }
    });
    venues.forEach((v) => {
      if (!q || v.name.toLowerCase().includes(q) || v.city.toLowerCase().includes(q)) {
        list.push({ id: v.id, group: 'Venues', label: v.name, sub: `${v.city} • Cap ${v.capacity}`, path: '/venues', icon: <Building2 className="w-4 h-4" /> });
      }
    });
    invoices.forEach((i) => {
      if (!q || i.reference.toLowerCase().includes(q) || i.coupleNames.toLowerCase().includes(q)) {
        list.push({ id: i.id, group: 'Invoices', label: `${i.reference} — ${i.coupleNames}`, sub: i.status, path: '/billing', icon: <CreditCard className="w-4 h-4" /> });
      }
    });
    employees.forEach((e) => {
      if (!q || e.name.toLowerCase().includes(q) || e.role.toLowerCase().includes(q)) {
        list.push({ id: e.id, group: 'Employees', label: e.name, sub: `${e.role} • ${e.department}`, path: '/employees', icon: <FileText className="w-4 h-4" /> });
      }
    });
    return list.slice(0, 20);
  }, [query, projects, leads, vendors, venues, invoices, employees]);

  return (
    <Modal open={open} onOpenChange={setOpen} title="Global Search" description="Search couples, wedding references, venues, vendors, invoices, and team members." maxWidth="max-w-xl">
      <div className="relative mb-3">
        <Search className="w-4 h-4 text-[var(--theme-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
        <Input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Type a couple name, WED-2026, venue, vendor, or invoice..."
          className="pl-9 h-10"
        />
      </div>
      <div className="space-y-1 max-h-[360px] overflow-y-auto">
        {results.length === 0 ? (
          <div className="text-center py-8 text-sm text-[var(--theme-text-muted)]">No matching records found.</div>
        ) : (
          results.map((r) => (
            <button
              key={`${r.group}-${r.id}`}
              type="button"
              onClick={() => {
                navigate(r.path);
                setOpen(false);
                setQuery('');
              }}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left hover:bg-[var(--theme-surface-2)] transition-colors cursor-pointer"
            >
              <div className="p-2 rounded-lg bg-[var(--theme-surface-2)] text-[var(--theme-primary)] shrink-0">
                {r.icon}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium text-[var(--theme-text)] truncate">{r.label}</div>
                <div className="text-xs text-[var(--theme-text-muted)] truncate">
                  {r.group} • {r.sub}
                </div>
              </div>
            </button>
          ))
        )}
      </div>
    </Modal>
  );
}
