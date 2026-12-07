import { Member, MonthData, AppSettings, SyncLogEntry } from '../types';

const STORAGE_KEY_MONTHS = 'apartment_meal_ledger_months_v1';
const STORAGE_KEY_CURRENT_MONTH = 'apartment_meal_ledger_current_month_v1';
const STORAGE_KEY_SETTINGS = 'apartment_meal_ledger_settings_v1';
const STORAGE_KEY_QUEUE = 'apartment_meal_ledger_sync_queue_v1';

export const DEFAULT_MEMBERS: Member[] = [
  { id: 'm1', name: 'Sohel Rana', phone: '01700000001', openingBalance: 0, monthlyDeposit: 3000 },
  { id: 'm2', name: 'Ashik', phone: '01700000002', openingBalance: 0, monthlyDeposit: 3000 },
  { id: 'm3', name: 'Engr. Nurunnabi', phone: '01700000003', openingBalance: 0, monthlyDeposit: 3000 },
  { id: 'm4', name: 'Nurunnabi (Acc)', phone: '01700000004', openingBalance: 0, monthlyDeposit: 3000 },
  { id: 'm5', name: 'Sabbir', phone: '01700000005', openingBalance: 0, monthlyDeposit: 3000 },
  { id: 'm6', name: 'Zaman', phone: '01700000006', openingBalance: 0, monthlyDeposit: 3000 },
];

function normalizeMemberName(name: string, id?: string): string {
  const cleaned = name.replace(/\s+bhai/gi, '').trim();
  if (/^engr\.?\s*nurun\s*nabi$/i.test(cleaned) || id === 'm3') {
    if (/nurun/i.test(cleaned) && /engr/i.test(cleaned)) return 'Engr. Nurunnabi';
  }
  if (/^nabi$/i.test(cleaned) || (id === 'm4' && /^nabi$/i.test(cleaned))) {
    return 'Nurunnabi (Acc)';
  }
  return cleaned;
}

export function getTodayDateISO(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatDateDDMMYY(dateStr: string): string {
  if (!dateStr) return '';
  const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    const [, yyyy, mm, dd] = match;
    return `${dd}-${mm}-${yyyy.slice(-2)}`;
  }
  const dt = new Date(dateStr);
  if (isNaN(dt.getTime())) return dateStr;
  const dd = String(dt.getDate()).padStart(2, '0');
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const yy = String(dt.getFullYear()).slice(-2);
  return `${dd}-${mm}-${yy}`;
}

export function formatDateTimeDDMMYY(dateInput: Date = new Date()): string {
  const dd = String(dateInput.getDate()).padStart(2, '0');
  const mm = String(dateInput.getMonth() + 1).padStart(2, '0');
  const yy = String(dateInput.getFullYear()).slice(-2);
  const hh = String(dateInput.getHours()).padStart(2, '0');
  const min = String(dateInput.getMinutes()).padStart(2, '0');
  return `${dd}-${mm}-${yy} ${hh}:${min}`;
}

export function getInitialMonthId(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function getInitialMonthName(): string {
  const now = new Date();
  return now.toLocaleString('en-US', { month: 'long', year: 'numeric' });
}

export function getNextMonthMeta(currentMonthId: string): { monthId: string; monthName: string } {
  const [yearStr, monthStr] = currentMonthId.split('-');
  const year = parseInt(yearStr, 10) || new Date().getFullYear();
  const monthIdx = (parseInt(monthStr, 10) || (new Date().getMonth() + 1)) - 1;
  const nextDate = new Date(year, monthIdx + 1, 1);
  const nextYear = nextDate.getFullYear();
  const nextMonthNum = String(nextDate.getMonth() + 1).padStart(2, '0');
  return {
    monthId: `${nextYear}-${nextMonthNum}`,
    monthName: nextDate.toLocaleString('en-US', { month: 'long', year: 'numeric' }),
  };
}

export function loadMonths(): MonthData[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_MONTHS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((m: MonthData) => ({
          ...m,
          members: (m.members || []).map((mem: Member) => ({
            ...mem,
            name: normalizeMemberName(mem.name, mem.id),
          })),
        }));
      }
    }
  } catch (e) {
    console.error('Failed to load months from localStorage', e);
  }

  const initial: MonthData = {
    monthId: getInitialMonthId(),
    monthName: getInitialMonthName(),
    status: 'open',
    members: DEFAULT_MEMBERS,
    bazarItems: [],
    dailyMeals: [],
  };
  saveMonths([initial]);
  return [initial];
}

export function saveMonths(months: MonthData[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_MONTHS, JSON.stringify(months));
  } catch (e) {
    console.error('Failed to save months', e);
  }
}

export function loadCurrentMonthId(): string {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_CURRENT_MONTH);
    if (saved) return saved;
  } catch (e) {
    console.error(e);
  }
  return getInitialMonthId();
}

export function saveCurrentMonthId(monthId: string): void {
  try {
    localStorage.setItem(STORAGE_KEY_CURRENT_MONTH, monthId);
  } catch (e) {
    console.error(e);
  }
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_SETTINGS);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        syncUrl: typeof parsed.syncUrl === 'string' ? parsed.syncUrl : '',
        apartmentPin: typeof parsed.apartmentPin === 'string' ? parsed.apartmentPin : '',
        adminPin: typeof parsed.adminPin === 'string' && parsed.adminPin.trim() !== '' ? parsed.adminPin : '1234',
        actorName: typeof parsed.actorName === 'string' && parsed.actorName.trim() !== '' ? parsed.actorName : 'Sohel Rana',
      };
    }
  } catch (e) {
    console.error(e);
  }
  return { syncUrl: '', apartmentPin: '', adminPin: '1234', actorName: 'Sohel Rana' };
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(settings));
  } catch (e) {
    console.error(e);
  }
}

export function loadPendingQueue(): SyncLogEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_QUEUE);
    if (raw) {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    }
  } catch (e) {
    console.error(e);
  }
  return [];
}

export function savePendingQueue(queue: SyncLogEntry[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_QUEUE, JSON.stringify(queue));
  } catch (e) {
    console.error(e);
  }
}

export function validateBackupSchema(data: unknown): data is MonthData[] {
  if (!Array.isArray(data) || data.length === 0) return false;
  return data.every((item) => {
    if (!item || typeof item !== 'object') return false;
    const m = item as Record<string, unknown>;
    if (typeof m.monthId !== 'string' || typeof m.monthName !== 'string') return false;
    if (m.status !== 'open' && m.status !== 'closed') return false;
    if (!Array.isArray(m.members) || !Array.isArray(m.bazarItems) || !Array.isArray(m.dailyMeals)) return false;

    const validMembers = m.members.every((mem: unknown) => {
      if (!mem || typeof mem !== 'object') return false;
      const r = mem as Record<string, unknown>;
      return (
        typeof r.id === 'string' &&
        typeof r.name === 'string' &&
        typeof r.openingBalance === 'number' &&
        typeof r.monthlyDeposit === 'number'
      );
    });
    if (!validMembers) return false;

    const validBazar = m.bazarItems.every((b: unknown) => {
      if (!b || typeof b !== 'object') return false;
      const r = b as Record<string, unknown>;
      return (
        typeof r.id === 'string' &&
        typeof r.date === 'string' &&
        typeof r.items === 'string' &&
        typeof r.category === 'string' &&
        typeof r.amount === 'number' &&
        typeof r.boughtById === 'string' &&
        (r.paidFrom === 'common' || r.paidFrom === 'pocket')
      );
    });
    if (!validBazar) return false;

    return m.dailyMeals.every((d: unknown) => {
      if (!d || typeof d !== 'object') return false;
      const r = d as Record<string, unknown>;
      return typeof r.date === 'string' && r.meals !== null && typeof r.meals === 'object';
    });
  });
}

export function calculateMonthStats(month: MonthData) {
  let totalBazarCost = 0;
  let totalCommonBazar = 0;
  let totalPocketBazar = 0;
  let totalDeposit = 0;
  let totalMealsAll = 0;

  const memberMealsMap: Record<string, { lunch: number; dinner: number; total: number }> = {};
  month.members.forEach((m) => {
    memberMealsMap[m.id] = { lunch: 0, dinner: 0, total: 0 };
  });

  month.bazarItems.forEach((b) => {
    totalBazarCost += b.amount;
    if (b.paidFrom === 'common') {
      totalCommonBazar += b.amount;
    } else {
      totalPocketBazar += b.amount;
    }
  });

  month.members.forEach((m) => {
    totalDeposit += m.monthlyDeposit;
  });

  month.dailyMeals.forEach((d) => {
    Object.entries(d.meals).forEach(([mId, entry]) => {
      if (memberMealsMap[mId]) {
        memberMealsMap[mId].lunch += entry.lunch;
        memberMealsMap[mId].dinner += entry.dinner;
        memberMealsMap[mId].total += entry.lunch + entry.dinner;
        totalMealsAll += entry.lunch + entry.dinner;
      }
    });
  });

  const mealRate = totalMealsAll > 0 ? totalBazarCost / totalMealsAll : 0;

  const settlements = month.members.map((m) => {
    const mMeals = memberMealsMap[m.id]?.total || 0;
    const mealCost = mMeals * mealRate;

    const pocketPaid = month.bazarItems
      .filter((b) => b.boughtById === m.id && b.paidFrom === 'pocket')
      .reduce((sum, b) => sum + b.amount, 0);

    const net = (m.openingBalance + m.monthlyDeposit + pocketPaid) - mealCost;

    return {
      memberId: m.id,
      name: m.name,
      openingBalance: m.openingBalance,
      deposit: m.monthlyDeposit,
      pocketPaid,
      meals: mMeals,
      mealCost,
      net,
      status: net >= 0 ? 'gets' : 'pays',
    };
  });

  return {
    totalBazarCost,
    totalCommonBazar,
    totalPocketBazar,
    totalDeposit,
    totalMealsAll,
    mealRate,
    settlements,
  };
}
