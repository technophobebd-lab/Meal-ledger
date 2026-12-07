/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { MonthData, Member, BazarItem, DailyMealRecord, AppSettings, SyncLogEntry, AuditActionType } from './types';
import {
  loadMonths,
  saveMonths,
  loadCurrentMonthId,
  saveCurrentMonthId,
  loadSettings,
  saveSettings,
  loadPendingQueue,
  savePendingQueue,
  getNextMonthMeta,
  formatDateTimeDDMMYY,
} from './utils/storage';
import { uploadAuditQueueToSheet } from './utils/sync';
import { fetchLatestRelease, ReleaseInfo } from './config';
import { Header } from './components/Header';
import { BottomNav, TabType } from './components/BottomNav';
import { OverviewTab } from './components/OverviewTab';
import { BazarTab } from './components/BazarTab';
import { MealsTab } from './components/MealsTab';
import { MembersTab } from './components/MembersTab';
import { SettlementTab } from './components/SettlementTab';
import { ManageTab } from './components/ManageTab';

export default function App() {
  const [months, setMonths] = useState<MonthData[]>(() => loadMonths());
  const [currentMonthId, setCurrentMonthId] = useState<string>(() => loadCurrentMonthId());
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [pendingQueue, setPendingQueue] = useState<SyncLogEntry[]>(() => loadPendingQueue());
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [isInputFocused, setIsInputFocused] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isOnline, setIsOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncMessage, setLastSyncMessage] = useState('');
  const [releaseInfo, setReleaseInfo] = useState<ReleaseInfo | null>(null);
  const [toast, setToast] = useState<{ message: string; tone: 'success' | 'error' | 'info' } | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{
    title: string;
    message: string;
    confirmLabel?: string;
    destructive?: boolean;
    onConfirm: () => void;
  } | null>(null);

  const notify = useCallback((message: string, tone: 'success' | 'error' | 'info' = 'info') => {
    setToast({ message, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    saveMonths(months);
  }, [months]);

  useEffect(() => {
    saveCurrentMonthId(currentMonthId);
  }, [currentMonthId]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    savePendingQueue(pendingQueue);
  }, [pendingQueue]);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Silent once-per-session GitHub release check
  useEffect(() => {
    fetchLatestRelease(false).then((info) => {
      if (info) setReleaseInfo(info);
    });
  }, []);

  // Auto-hide bottom bar when any input, textarea, or select is focused
  useEffect(() => {
    const handleFocusIn = (e: FocusEvent) => {
      const target = e.target as HTMLElement;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) {
        setIsInputFocused(true);
      }
    };
    const handleFocusOut = () => {
      setTimeout(() => {
        const activeTag = document.activeElement?.tagName || '';
        if (!['INPUT', 'TEXTAREA', 'SELECT'].includes(activeTag)) {
          setIsInputFocused(false);
        }
      }, 100);
    };

    window.addEventListener('focusin', handleFocusIn);
    window.addEventListener('focusout', handleFocusOut);
    return () => {
      window.removeEventListener('focusin', handleFocusIn);
      window.removeEventListener('focusout', handleFocusOut);
    };
  }, []);

  const currentMonth = months.find((m) => m.monthId === currentMonthId) || months[0];

  const enqueueAudit = useCallback(
    (audit?: {
      actionType: AuditActionType;
      entityType?: 'bazar' | 'meal' | 'member' | 'cycle';
      entityId: string;
      summary: string;
      previousValue?: string;
      newValue: string;
      amount?: number;
    }) => {
      if (!audit || !settings.syncUrl.trim()) return;
      const entry: SyncLogEntry = {
        id: 'log_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        timestamp: formatDateTimeDDMMYY(new Date()),
        monthId: currentMonth.monthId,
        monthName: currentMonth.monthName,
        actor: settings.actorName || 'Member',
        actionType: audit.actionType,
        entityType: audit.entityType || 'bazar',
        entityId: audit.entityId,
        summary: audit.summary,
        previousValue: audit.previousValue,
        newValue: audit.newValue,
        amount: audit.amount,
      };
      setPendingQueue((prev) => [...prev, entry]);
    },
    [currentMonth.monthId, currentMonth.monthName, settings.actorName, settings.syncUrl]
  );

  const handleUploadSheet = async () => {
    setIsSyncing(true);
    const result = await uploadAuditQueueToSheet(settings, pendingQueue, months);
    setIsSyncing(false);
    setLastSyncMessage(result.message);
    if (result.ok) {
      setPendingQueue([]);
    }
    notify(result.message, result.ok ? 'success' : 'error');
  };

  const handleAddNewMonth = () => {
    const { monthId: newMonthId, monthName: newMonthName } = getNextMonthMeta(currentMonth.monthId);

    if (months.some((m) => m.monthId === newMonthId)) {
      setCurrentMonthId(newMonthId);
      return;
    }

    const newMembers: Member[] = currentMonth.members.map((m) => ({
      ...m,
      openingBalance: 0,
      monthlyDeposit: m.monthlyDeposit,
    }));

    const newMonth: MonthData = {
      monthId: newMonthId,
      monthName: newMonthName,
      status: 'open',
      members: newMembers,
      bazarItems: [],
      dailyMeals: [],
    };

    setMonths([newMonth, ...months]);
    setCurrentMonthId(newMonthId);
  };

  const handleUpdateCurrentMonth = (updater: (m: MonthData) => MonthData) => {
    setMonths((prev) => prev.map((m) => (m.monthId === currentMonth.monthId ? updater(m) : m)));
  };

  const handleCloseMonthAndStartNext = (carryBalances: Record<string, number>) => {
    const updatedCurrent: MonthData = { ...currentMonth, status: 'closed' };
    const { monthId: nextMonthId, monthName: nextMonthName } = getNextMonthMeta(currentMonth.monthId);

    const nextMembers: Member[] = currentMonth.members.map((m) => ({
      ...m,
      openingBalance: carryBalances[m.id] || 0,
      monthlyDeposit: m.monthlyDeposit,
    }));

    const existingNext = months.find((m) => m.monthId === nextMonthId);
    const nextMonth: MonthData = existingNext
      ? { ...existingNext, members: nextMembers, status: 'open' }
      : {
          monthId: nextMonthId,
          monthName: nextMonthName,
          status: 'open',
          members: nextMembers,
          bazarItems: [],
          dailyMeals: [],
        };

    setMonths((prev) => {
      const mapped = prev.map((m) => {
        if (m.monthId === currentMonth.monthId) return updatedCurrent;
        if (m.monthId === nextMonthId) return nextMonth;
        return m;
      });
      return existingNext ? mapped : [nextMonth, ...mapped];
    });
    setCurrentMonthId(nextMonthId);

    enqueueAudit({
      actionType: 'CLOSE_MONTH',
      entityType: 'cycle',
      entityId: currentMonth.monthId,
      summary: `Closed ${currentMonth.monthName} & started ${nextMonthName}`,
      newValue: `Carried forward balances for ${nextMembers.length} roommates`,
    });

    notify(`${currentMonth.monthName} closed! Started next cycle: ${nextMonthName}`, 'success');
  };

  const handleCheckRelease = async () => {
    const info = await fetchLatestRelease(true);
    if (info) setReleaseInfo(info);
    return info;
  };

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[var(--bg-paper)] text-[var(--ink-primary)]">
      <Header
        months={months}
        currentMonthId={currentMonthId}
        onSelectMonth={setCurrentMonthId}
        onAddNewMonth={handleAddNewMonth}
        hasSyncUrl={Boolean(settings.syncUrl.trim())}
        pendingCount={pendingQueue.length}
        isOnline={isOnline}
        isSyncing={isSyncing}
        onQuickUpload={handleUploadSheet}
        updateAvailable={Boolean(releaseInfo?.hasNewer)}
        onOpenUpdates={() => setActiveTab('manage')}
      />

      <main
        className="flex-1 max-w-7xl w-full mx-auto p-3 sm:p-5"
        style={{ paddingBottom: 'calc(96px + env(safe-area-inset-bottom))' }}
      >
        {activeTab === 'overview' && (
          <OverviewTab
            month={currentMonth}
            onNavigate={setActiveTab}
            hasSyncUrl={Boolean(settings.syncUrl.trim())}
            pendingCount={pendingQueue.length}
            isSyncing={isSyncing}
            onUploadSheet={handleUploadSheet}
          />
        )}
        {activeTab === 'bazar' && (
          <BazarTab
            month={currentMonth}
            onUpdateBazar={(items: BazarItem[], audit) => {
              handleUpdateCurrentMonth((m) => ({ ...m, bazarItems: items }));
              if (audit) enqueueAudit({ ...audit, entityType: 'bazar' });
            }}
            onModalOpenChange={setIsModalOpen}
            onConfirm={setConfirmDialog}
          />
        )}
        {activeTab === 'meals' && (
          <MealsTab
            month={currentMonth}
            onUpdateDailyMeals={(records: DailyMealRecord[], audit) => {
              handleUpdateCurrentMonth((m) => ({ ...m, dailyMeals: records }));
              if (audit) enqueueAudit({ ...audit, entityType: 'meal' });
            }}
          />
        )}
        {activeTab === 'members' && (
          <MembersTab
            month={currentMonth}
            onUpdateMembers={(members: Member[], audit) => {
              handleUpdateCurrentMonth((m) => ({ ...m, members }));
              if (audit) enqueueAudit({ ...audit, entityType: 'member' });
            }}
            onModalOpenChange={setIsModalOpen}
            onNotify={notify}
            onConfirm={setConfirmDialog}
          />
        )}
        {activeTab === 'settlement' && (
          <SettlementTab
            month={currentMonth}
            onCloseMonthAndStartNext={handleCloseMonthAndStartNext}
            onNotify={notify}
            onConfirm={setConfirmDialog}
          />
        )}
        {activeTab === 'manage' && (
          <ManageTab
            months={months}
            onRestoreMonths={setMonths}
            settings={settings}
            onUpdateSettings={setSettings}
            pendingQueue={pendingQueue}
            isOnline={isOnline}
            isSyncing={isSyncing}
            onUploadSheet={handleUploadSheet}
            lastSyncMessage={lastSyncMessage}
            releaseInfo={releaseInfo}
            onCheckRelease={handleCheckRelease}
            onNotify={notify}
          />
        )}
      </main>

      {/* Non-blocking In-App Toast Notification */}
      {toast && (
        <div
          className="fixed left-1/2 -translate-x-1/2 z-[60] max-w-sm w-[calc(100%-2rem)] pointer-events-auto"
          style={{ bottom: 'calc(84px + env(safe-area-inset-bottom))' }}
        >
          <div
            className={`px-4 py-3 rounded-2xl shadow-lg border text-xs font-semibold flex items-center justify-between gap-3 ${
              toast.tone === 'success'
                ? 'bg-[#166534] text-white border-[#14532D]'
                : toast.tone === 'error'
                ? 'bg-[#991B1B] text-white border-rose-900'
                : 'bg-[#1F1915] text-white border-[#3B322C]'
            }`}
          >
            <span className="leading-snug">{toast.message}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="text-white/80 hover:text-white font-bold px-1 shrink-0"
              aria-label="Dismiss message"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Non-blocking In-App Confirmation Modal */}
      {confirmDialog && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm bg-[#FFFEFB] rounded-2xl shadow-xl border border-[#DED5C8] overflow-hidden">
            <div className="p-4 border-b border-[#DED5C8] bg-[#F7F3EC]">
              <h3 className="text-base font-bold text-[#1F1915]">{confirmDialog.title}</h3>
            </div>
            <div className="p-4 text-xs sm:text-sm text-[#6E6256] leading-relaxed">
              {confirmDialog.message}
            </div>
            <div className="p-4 border-t border-[#DED5C8] flex items-center justify-end gap-2 bg-[#FFFEFB]">
              <button
                type="button"
                onClick={() => setConfirmDialog(null)}
                className="min-h-[44px] px-4 py-2 bg-[#EFE8DC] text-[#1F1915] border border-[#DED5C8] text-xs font-semibold rounded-xl hover:bg-[#E6DDD0] transition whitespace-nowrap"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const fn = confirmDialog.onConfirm;
                  setConfirmDialog(null);
                  fn();
                }}
                className={`min-h-[44px] px-4 py-2 text-white text-xs font-semibold rounded-xl shadow-xs hover:opacity-90 transition whitespace-nowrap ${
                  confirmDialog.destructive ? 'bg-[#991B1B]' : 'bg-[#166534]'
                }`}
              >
                {confirmDialog.confirmLabel || 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}

      <BottomNav
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setIsModalOpen(false);
          setActiveTab(tab);
        }}
        isHidden={isInputFocused || isModalOpen || confirmDialog !== null}
      />
    </div>
  );
}
