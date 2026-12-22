import { useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Download, Upload, RotateCcw, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { exportDatabaseBackup, restoreDatabaseBackup, validateBackupPayload } from '@/database/backup/backup';
import { resetAndSeedDatabase } from '@/database/seed/seedData';
import { useAppStore } from '@/stores/appStore';
import { BrandLogo } from '@/components/branding/BrandLogo';
import { PoweredByLegendaryOne } from '@/components/branding/PoweredByLegendaryOne';
import { Button, Card, Input, Label, Modal, PageHeader, Select } from '@/components/ui/primitives';
import {
  APP_VERSION,
  COMPANY_TAGLINE,
  OFFICIAL_WEBSITE,
  PRODUCT_NAME,
  PRODUCT_TAGLINE,
  downloadJSON,
} from '@/lib/utils';

export function SettingsPage() {
  const { theme, setTheme, compactTables, setCompactTables } = useAppStore();
  const profile = useLiveQuery(() => db.companyProfile.get('company-main'));
  const fileRef = useRef<HTMLInputElement>(null);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetConfirmText, setResetConfirmText] = useState('');

  const handleBackup = async () => {
    const payload = await exportDatabaseBackup();
    downloadJSON(`leo-wedding-backup-${new Date().toISOString().slice(0, 10)}.json`, payload);
    toast.success('JSON backup exported');
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const check = validateBackupPayload(parsed);
      if (!check.valid) {
        toast.error(check.error || 'Invalid backup file.');
        return;
      }
      await restoreDatabaseBackup(parsed);
      toast.success('Backup restored successfully');
    } catch {
      toast.error('Failed to read backup file. Existing records were not modified.');
    } finally {
      e.target.value = '';
    }
  };

  const handleReset = async () => {
    if (resetConfirmText !== 'RESET') {
      toast.error('Please type RESET exactly to confirm.');
      return;
    }
    await resetAndSeedDatabase();
    setResetOpen(false);
    setResetConfirmText('');
    toast.success('Demonstration database reset to default fictional records.');
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Settings & Data Management" subtitle="Configure appearance, regional defaults, backups, and demonstration data." />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="p-5 space-y-4">
          <h3 className="font-heading font-semibold text-base">Appearance & Preferences</h3>
          <div>
            <Label>Theme Mode</Label>
            <Select value={theme} onChange={(e) => setTheme(e.target.value as any)}>
              <option value="light">Light — Warm Ivory & Plum</option>
              <option value="dark">Dark — Luxury Velvet</option>
              <option value="system">System Preference</option>
            </Select>
          </div>
          <label className="flex items-center gap-2.5 text-sm cursor-pointer">
            <input type="checkbox" checked={compactTables} onChange={(e) => setCompactTables(e.target.checked)} className="rounded" />
            Enable compact table density
          </label>
        </Card>

        <Card className="p-5 space-y-3">
          <h3 className="font-heading font-semibold text-base">Fictional Company Profile</h3>
          <div className="text-sm space-y-1 text-[var(--theme-text-secondary)]">
            <div><strong>Name:</strong> {profile?.name}</div>
            <div><strong>Location:</strong> {profile?.city}, {profile?.state}</div>
            <div><strong>Currency / Locale:</strong> {profile?.currency} ({profile?.locale})</div>
            <div><strong>Timezone:</strong> {profile?.timezone}</div>
            <div><strong>Demo Tax Rate:</strong> {profile?.defaultTaxRate}%</div>
          </div>
        </Card>

        <Card className="p-5 space-y-4 lg:col-span-2">
          <h3 className="font-heading font-semibold text-base">Backup, Restore & Reset</h3>
          <p className="text-xs text-[var(--theme-text-muted)]">
            Export all IndexedDB tables as a validated JSON backup. Invalid backups are safely rejected without overwriting existing records.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button variant="outline" onClick={handleBackup}><Download className="w-4 h-4" />Download JSON Backup</Button>
            <Button variant="outline" onClick={() => fileRef.current?.click()}><Upload className="w-4 h-4" />Restore JSON Backup</Button>
            <input ref={fileRef} type="file" accept="application/json,.json" onChange={handleRestoreFile} className="hidden" />
            <Button variant="danger" onClick={() => setResetOpen(true)}><RotateCcw className="w-4 h-4" />Reset Demo Database</Button>
          </div>
        </Card>
      </div>

      <Modal open={resetOpen} onOpenChange={setResetOpen} title="Reset Demonstration Database" maxWidth="max-w-md">
        <div className="space-y-4">
          <p className="text-sm text-[var(--theme-text-secondary)]">
            This will clear all local changes and re-seed the default fictional dataset. Type <strong>RESET</strong> below to confirm.
          </p>
          <Input value={resetConfirmText} onChange={(e) => setResetConfirmText(e.target.value)} placeholder="Type RESET" />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setResetOpen(false)}>Cancel</Button>
            <Button variant="danger" disabled={resetConfirmText !== 'RESET'} onClick={handleReset}>Reset Data</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export function HelpPage() {
  const steps = [
    ['1. Client Enquiries & Pipeline', 'Record enquiries in Leads or drag cards across the interactive Wedding Sales Pipeline.'],
    ['2. Proposals & Projects', 'Create versioned proposals, export branded PDFs, and convert accepted proposals into one Wedding Project.'],
    ['3. Budgets & Vendors', 'Compare vendor quotations side by side, issue conflict-checked work orders, and track approved vs committed vs actual budgets.'],
    ['4. Creative Studio', 'Build moodboards with interactive HEX colour palettes, inspiration cards, and saved design revisions.'],
    ['5. Guests & Seating Planner', 'Manage guests, update RSVP counts, and arrange drag-and-drop seating charts with duplicate and capacity protection.'],
    ['6. Event-Day Run Sheet & Finance', 'Execute time-block run sheets, generate invoices/receipts, and review non-double-counted project profitability.'],
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Help & User Guide" subtitle="Quick overview of the end-to-end wedding planning lifecycle in LEO Wedding CRM." />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {steps.map(([t, d]) => (
          <Card key={t} className="p-5">
            <h3 className="font-heading font-semibold text-sm text-[var(--theme-primary)]">{t}</h3>
            <p className="text-xs text-[var(--theme-text-secondary)] mt-1.5 leading-relaxed">{d}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function AboutPage() {
  return (
    <div className="space-y-5 max-w-2xl">
      <PageHeader editorial title="About Software" />
      <Card className="p-6 space-y-5">
        <div className="flex items-center gap-4">
          <BrandLogo size="xl" />
          <div>
            <h2 className="font-heading font-bold text-xl text-[var(--theme-text)]">{PRODUCT_NAME}</h2>
            <p className="font-editorial italic text-lg text-[var(--theme-primary)]">{PRODUCT_TAGLINE}</p>
            <p className="text-xs text-[var(--theme-text-muted)] mt-1">Version {APP_VERSION}</p>
          </div>
        </div>
        <div className="border-t border-[var(--theme-border)] pt-4 space-y-2 text-sm text-[var(--theme-text-secondary)]">
          <p>Developed by <strong>Legendary One</strong> — <em>{COMPANY_TAGLINE}</em></p>
          <a
            href={OFFICIAL_WEBSITE}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-[var(--theme-primary)] font-medium hover:underline"
          >
            {OFFICIAL_WEBSITE}
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
        <div className="p-3.5 rounded-lg bg-[var(--theme-surface-2)] text-xs text-[var(--theme-text-secondary)] leading-relaxed">
          <strong>Demonstration Environment Notice:</strong> All weddings, clients, vendors, venues, guest lists, financial transactions, invoices, receipts, and ratings are strictly fictional demonstration data persisted locally in your browser via IndexedDB. No backend server, external database, live bookings, or real payment processing are included.
        </div>
        <PoweredByLegendaryOne />
      </Card>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <Card className="p-10 text-center max-w-md mx-auto mt-10">
      <h1 className="font-editorial text-4xl font-semibold text-[var(--theme-primary)]">404</h1>
      <p className="text-sm text-[var(--theme-text-secondary)] mt-2">The requested workspace page was not found.</p>
      <Button className="mt-5" onClick={() => (window.location.href = '/dashboard')}>Return to Dashboard</Button>
    </Card>
  );
}
