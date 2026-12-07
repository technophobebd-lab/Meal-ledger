export interface Member {
  id: string;
  name: string;
  phone?: string;
  openingBalance: number;
  monthlyDeposit: number;
}

export interface BazarItem {
  id: string;
  date: string; // YYYY-MM-DD
  items: string;
  category: string;
  amount: number;
  boughtById: string;
  paidFrom: 'common' | 'pocket';
}

export interface MemberMealEntry {
  lunch: number;
  dinner: number;
}

export interface DailyMealRecord {
  date: string; // YYYY-MM-DD
  meals: Record<string, MemberMealEntry>;
}

export interface MonthData {
  monthId: string; // YYYY-MM
  monthName: string; // e.g., December 2026
  status: 'open' | 'closed';
  members: Member[];
  bazarItems: BazarItem[];
  dailyMeals: DailyMealRecord[];
}

export interface AppSettings {
  syncUrl: string;
  apartmentPin: string;
  adminPin: string;
  actorName: string;
}

export type AuditActionType =
  | 'CREATE'
  | 'EDIT'
  | 'DELETE'
  | 'MEAL_UPDATE'
  | 'MEMBER_UPDATE'
  | 'CLOSE_MONTH';

export interface SyncLogEntry {
  id: string;
  timestamp: string;
  monthId: string;
  monthName: string;
  actor: string;
  actionType: AuditActionType;
  entityType: 'bazar' | 'meal' | 'member' | 'cycle';
  entityId: string;
  summary: string;
  previousValue?: string;
  newValue: string;
  amount?: number;
}
