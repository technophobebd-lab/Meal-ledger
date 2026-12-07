import React from 'react';
import { MonthData } from '../types';
import { Calendar, DownloadCloud, UploadCloud } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderProps {
  months: MonthData[];
  currentMonthId: string;
  onSelectMonth: (monthId: string) => void;
  onAddNewMonth: () => void;
  hasSyncUrl: boolean;
  pendingCount: number;
  isOnline: boolean;
  isSyncing: boolean;
  onQuickUpload: () => void;
  updateAvailable: boolean;
  onOpenUpdates: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  months,
  currentMonthId,
  onSelectMonth,
  onAddNewMonth,
  hasSyncUrl,
  pendingCount,
  isOnline,
  isSyncing,
  onQuickUpload,
  updateAvailable,
  onOpenUpdates,
}) => {
  const statusLabel = !hasSyncUrl
    ? 'Local Only'
    : isSyncing
    ? 'Uploading...'
    : !isOnline
    ? `Offline (${pendingCount} pending)`
    : pendingCount > 0
    ? `Upload (${pendingCount})`
    : 'Synced';

  const statusColor = !hasSyncUrl
    ? 'text-[#6E6256]'
    : !isOnline || pendingCount > 0
    ? 'text-[#991B1B]'
    : 'text-[#166534]';

  return (
    <header
      className="sticky top-0 z-40 bg-[#FFFEFB]/95 backdrop-blur-md border-b border-[#DED5C8] px-3 sm:px-6"
      style={{ paddingTop: 'max(10px, env(safe-area-inset-top))', paddingBottom: '10px' }}
    >
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        {/* Brand & Title */}
        <div className="flex items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <svg
              viewBox="0 0 64 64"
              className="w-9 h-9 rounded-xl shrink-0 border border-[#DED5C8]"
              aria-hidden="true"
            >
              <rect width="64" height="64" fill="#F7F3EC" />
              <circle cx="32" cy="32" r="19" fill="#FFFEFB" stroke="#1F1915" strokeWidth="2.5" />
              <circle cx="32" cy="32" r="14" fill="#166534" fillOpacity="0.1" stroke="#166534" strokeWidth="1.5" />
              <line x1="25" y1="27" x2="35" y2="27" stroke="#1F1915" strokeWidth="2.2" strokeLinecap="round" />
              <line x1="25" y1="31.5" x2="31.5" y2="31.5" stroke="#6E6256" strokeWidth="2.2" strokeLinecap="round" />
              <path d="M26 36 L30 39 L38 30" fill="none" stroke="#166534" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-[#1F1915] truncate">
                Apartment Meal Ledger
              </h1>
              <p className="text-[11px] sm:text-xs text-[#6E6256] font-medium truncate">
                Shared Mess &amp; Daily Meal Register
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:hidden shrink-0">
            {updateAvailable && (
              <button
                type="button"
                onClick={onOpenUpdates}
                className="flex items-center gap-1 min-h-[36px] px-2.5 py-1 text-[11px] font-semibold bg-[#166534] text-white rounded-lg whitespace-nowrap"
              >
                <DownloadCloud className="w-3.5 h-3.5" />
                <span>Update</span>
              </button>
            )}
          </div>
        </div>

        {/* Controls & Status */}
        <div className="flex items-center justify-between sm:justify-end gap-2 w-full sm:w-auto">
          {/* Month Selector */}
          <div className="flex items-center gap-1.5 min-w-0 flex-1 sm:flex-initial">
            <Calendar className="w-4 h-4 text-[#6E6256] shrink-0" />
            <select
              aria-label="Select Month Cycle"
              value={currentMonthId}
              onChange={(e) => {
                if (e.target.value === 'new') {
                  onAddNewMonth();
                } else {
                  onSelectMonth(e.target.value);
                }
              }}
              className="w-full sm:w-auto min-h-[44px] bg-[#FFFEFB] border border-[#DED5C8] rounded-xl px-3 py-2 text-xs font-semibold text-[#1F1915] focus:outline-none focus:ring-2 focus:ring-[#166534]"
            >
              {months.map((m) => (
                <option key={m.monthId} value={m.monthId}>
                  {m.monthName} {m.status === 'closed' ? '(Closed)' : ''}
                </option>
              ))}
              <option value="new">+ Start Next Month Cycle</option>
            </select>
          </div>

          {/* Sync Status / Quick Upload */}
          {hasSyncUrl ? (
            <button
              type="button"
              onClick={onQuickUpload}
              disabled={isSyncing}
              className={`min-h-[44px] px-3 py-2 rounded-xl bg-[#EFE8DC] border border-[#DED5C8] text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 hover:bg-[#E6DDD0] transition ${statusColor}`}
              title="Tap to upload queued changes to Google Sheet"
            >
              <UploadCloud className="w-3.5 h-3.5 shrink-0" />
              <span>{statusLabel}</span>
            </button>
          ) : (
            <span className="text-xs font-medium text-[#6E6256] whitespace-nowrap shrink-0 px-1.5">
              {statusLabel}
            </span>
          )}

          <div className="hidden sm:flex items-center gap-2 shrink-0">
            <PWAInstallButton />
            {updateAvailable && (
              <button
                type="button"
                onClick={onOpenUpdates}
                className="flex items-center gap-1.5 min-h-[44px] px-3 py-2 text-xs font-semibold text-white bg-[#166534] rounded-xl hover:opacity-90 transition whitespace-nowrap"
              >
                <DownloadCloud className="w-4 h-4" />
                <span>Update APK</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
