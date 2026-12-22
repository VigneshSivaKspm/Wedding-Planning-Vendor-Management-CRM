import { db } from '@/database/db';
import type { ReferenceCounter } from '@/types/models';

const DEFAULT_COUNTERS: Record<string, { prefix: string; includeYear: boolean }> = {
  lead: { prefix: 'LEAD', includeYear: false },
  client: { prefix: 'CLT', includeYear: false },
  project: { prefix: 'WED', includeYear: true },
  event: { prefix: 'EVT', includeYear: true },
  proposal: { prefix: 'PROP', includeYear: true },
  quotation: { prefix: 'QUO', includeYear: true },
  budget: { prefix: 'BDG', includeYear: true },
  vendor: { prefix: 'VND', includeYear: false },
  venue: { prefix: 'VEN', includeYear: false },
  workOrder: { prefix: 'WO', includeYear: true },
  guest: { prefix: 'GST', includeYear: false },
  task: { prefix: 'TASK', includeYear: true },
  invoice: { prefix: 'INV', includeYear: true },
  receipt: { prefix: 'RCT', includeYear: true },
  vendorBill: { prefix: 'BILL', includeYear: true },
  expense: { prefix: 'EXP', includeYear: true },
  refund: { prefix: 'REF', includeYear: true },
  employee: { prefix: 'EMP', includeYear: false },
  consultation: { prefix: 'CON', includeYear: true },
  vendorQuote: { prefix: 'VQ', includeYear: true },
};

export function formatReference(prefix: string, num: number, includeYear: boolean, year?: number): string {
  const padLen = includeYear ? 5 : 6;
  const padded = String(num).padStart(padLen, '0');
  if (includeYear) {
    return `${prefix}-${year ?? new Date().getFullYear()}-${padded}`;
  }
  return `${prefix}-${padded}`;
}

export async function nextReference(key: string): Promise<string> {
  return db.transaction('rw', db.referenceCounters, async () => {
    const existing: ReferenceCounter | undefined = await db.referenceCounters.get(key);
    const meta = existing ?? {
      key,
      prefix: DEFAULT_COUNTERS[key]?.prefix ?? key.toUpperCase(),
      lastNumber: 0,
      includeYear: DEFAULT_COUNTERS[key]?.includeYear ?? false,
    };
    const nextNum = meta.lastNumber + 1;
    await db.referenceCounters.put({ ...meta, lastNumber: nextNum });
    return formatReference(meta.prefix, nextNum, meta.includeYear);
  });
}
