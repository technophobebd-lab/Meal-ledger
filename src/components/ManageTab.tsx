import React, { useState } from 'react';
import { MonthData, AppSettings, SyncLogEntry } from '../types';
import { calculateMonthStats, validateBackupSchema, getTodayDateISO, formatDateDDMMYY } from '../utils/storage';
import { APPS_SCRIPT_TEMPLATE } from '../utils/sync';
import { APP_VERSION, GITHUB_OWNER, GITHUB_REPO, ReleaseInfo } from '../config';
import {
  Share,
  Download,
  Upload,
  RefreshCw,
  Github,
  CheckCircle2,
  Database,
  Smartphone,
  Lock,
  Unlock,
  UploadCloud,
  Copy,
} from 'lucide-react';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share as CapacitorShare } from '@capacitor/share';
import { PWAInstallButton } from './PWAInstallButton';

interface ManageTabProps {
  months: MonthData[];
  onRestoreMonths: (months: MonthData[]) => void;
  settings: AppSettings;
  onUpdateSettings: (next: AppSettings) => void;
  pendingQueue: SyncLogEntry[];
  isOnline: boolean;
  isSyncing: boolean;
  onUploadSheet: () => Promise<void>;
  lastSyncMessage: string;
  releaseInfo: ReleaseInfo | null;
  onCheckRelease: () => Promise<ReleaseInfo | null>;
  onNotify: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}

export const ManageTab: React.FC<ManageTabProps> = ({
  months,
  onRestoreMonths,
  settings,
  onUpdateSettings,
  pendingQueue,
  isOnline,
  isSyncing,
  onUploadSheet,
  lastSyncMessage,
  releaseInfo,
  onCheckRelease,
  onNotify,
}) => {
  const [draftSettings, setDraftSettings] = useState<AppSettings>(settings);
  const [isSavedSettings, setIsSavedSettings] = useState(false);
  const [checkingUpdate, setCheckingUpdate] = useState(false);

  // Admin Privilege Lock (Meal Manager PIN)
  const [isAdminUnlocked, setIsAdminUnlocked] = useState(false);
  const [enteredPin, setEnteredPin] = useState('');
  const [pinError, setPinError] = useState(false);

  const handleUnlockAdmin = (e: React.FormEvent) => {
    e.preventDefault();
    const expectedAdminPin = settings.adminPin || '1234';
    if (enteredPin === expectedAdminPin) {
      setIsAdminUnlocked(true);
      setPinError(false);
      setEnteredPin('');
      setDraftSettings(settings);
    } else {
      setPinError(true);
    }
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned: AppSettings = {
      ...draftSettings,
      syncUrl: draftSettings.syncUrl.trim(),
      apartmentPin: draftSettings.apartmentPin.trim(),
      adminPin: draftSettings.adminPin.trim() || settings.adminPin || '1234',
      actorName: draftSettings.actorName.trim() || 'Sohel Rana',
    };
    onUpdateSettings(cleaned);
    setDraftSettings(cleaned);
    setIsSavedSettings(true);
    setTimeout(() => setIsSavedSettings(false), 3000);
  };

  const handleSaveJsonBackup = async () => {
    const dataStr = JSON.stringify(months, null, 2);
    const fileName = `ApartmentMealLedger_Backup_${formatDateDDMMYY(getTodayDateISO())}.json`;

    try {
      const savedFile = await Filesystem.writeFile({
        path: fileName,
        data: dataStr,
        directory: Directory.Cache,
        encoding: Encoding.UTF8,
      });

      await CapacitorShare.share({
        title: 'Apartment Meal Ledger Backup (.json)',
        text: 'Apartment Meal Ledger JSON backup',
        url: savedFile.uri,
        dialogTitle: 'Save or Share JSON Backup',
      });
    } catch {
      const blob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  const handleSaveCsvBackup = async () => {
    const csvRows = [
      'Month,Roommate,OpeningBalance,MonthlyDeposit,PocketBazarPaid,TotalMeals,MealRate,MealCost,NetSettlement',
    ];
    months.forEach((m) => {
      const stats = calculateMonthStats(m);
      stats.settlements.forEach((s) => {
        csvRows.push(
          `"${m.monthName.replace(/"/g, '""')}","${s.name.replace(/"/g, '""')}",${s.openingBalance},${s.deposit},${s.pocketPaid},${s.meals},${stats.mealRate.toFixed(2)},${s.mealCost.toFixed(2)},${s.net.toFixed(2)}`
        );
      });
    });

    const csvStr = csvRows.join('\n');
    const fileName = `ApartmentMealLedger_Summary_${formatDateDDMMYY(getTodayDateISO())}.csv`;

    try {
      const savedFile = await Filesystem.writeFile({
        path: fileName,
        data: csvStr,
        directory: Directory.Cache,
        encoding: Encoding.UTF8,
      });

      await CapacitorShare.share({
        title: 'Apartment Meal Ledger Summary (.csv)',
        text: 'Apartment Meal Ledger CSV report',
        url: savedFile.uri,
        dialogTitle: 'Save or Share CSV Report',
      });
    } catch {
      const blob = new Blob([csvStr], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  const handleRestoreJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (validateBackupSchema(parsed)) {
          onRestoreMonths(parsed);
          onNotify('Backup restored and verified successfully.', 'success');
        } else {
          onNotify('Invalid backup file schema. Restore cancelled.', 'error');
        }
      } catch {
        onNotify('Could not parse JSON backup file.', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleCheckUpdates = async () => {
    setCheckingUpdate(true);
    const info = await onCheckRelease();
    setCheckingUpdate(false);
    if (!info) {
      onNotify('Could not fetch releases from GitHub right now.', 'error');
    } else if (info.hasNewer) {
      onNotify(`New update available: ${info.tagName}`, 'info');
    } else {
      onNotify(`You are on the latest version (${info.tagName}).`, 'success');
    }
  };

  const resolvedApkUrl =
    releaseInfo?.apkUrl ||
    `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/download/v${APP_VERSION}/MealLedger-v${APP_VERSION}.apk`;

  const handleCopyApkLink = () => {
    navigator.clipboard.writeText(resolvedApkUrl);
    onNotify('APK link copied.', 'success');
  };

  const handleShareAppLink = async () => {
    const shareText = `Apartment Meal Ledger v${APP_VERSION}\nDownload APK: ${resolvedApkUrl}`;
    try {
      await CapacitorShare.share({
        title: `Apartment Meal Ledger v${APP_VERSION}`,
        text: shareText,
        url: resolvedApkUrl,
      });
    } catch {
      navigator.clipboard.writeText(shareText);
      onNotify('App summary and APK link copied.', 'success');
    }
  };

  const handleCopyScriptTemplate = () => {
    navigator.clipboard.writeText(APPS_SCRIPT_TEMPLATE);
    onNotify('Append-only Google Apps Script copied to clipboard.', 'success');
  };

  return (
    <div className="space-y-3">
      {/* 1. Google Sheet Audit Log Sync (Tap-to-Upload + Admin Lock) */}
      <div className="bg-[#FFFEFB] border border-[#DED5C8] rounded-2xl p-4 shadow-xs space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <UploadCloud className="w-5 h-5 text-[#166534] shrink-0" />
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-bold text-[#1F1915] truncate">
                Google Sheet Audit Sync
              </h3>
              <p className="text-xs text-[#6E6256]">
                {settings.syncUrl
                  ? `${isOnline ? 'Online' : 'Offline'} · ${pendingQueue.length} pending audit log(s)`
                  : 'Local Only · Meal Manager setup required'}
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold text-[#6E6256] flex items-center gap-1 shrink-0">
            {isAdminUnlocked ? <Unlock className="w-3.5 h-3.5 text-[#166534]" /> : <Lock className="w-3.5 h-3.5" />}
            <span>{isAdminUnlocked ? 'Admin Open' : 'Admin Locked'}</span>
          </span>
        </div>

        {/* Always-accessible Upload & Your Name / Status */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onUploadSheet}
            disabled={isSyncing || !settings.syncUrl}
            className="min-h-[44px] flex items-center justify-center gap-1.5 px-3 py-2 bg-[#166534] disabled:opacity-50 text-white text-xs font-semibold rounded-xl shadow-xs hover:opacity-90 transition whitespace-nowrap"
          >
            <UploadCloud className="w-4 h-4 shrink-0" />
            <span>{isSyncing ? 'Uploading...' : `Upload Sheet (${pendingQueue.length})`}</span>
          </button>

          {isAdminUnlocked ? (
            <button
              type="button"
              onClick={() => setIsAdminUnlocked(false)}
              className="min-h-[44px] flex items-center justify-center gap-1.5 px-3 py-2 bg-[#EFE8DC] text-[#1F1915] border border-[#DED5C8] text-xs font-semibold rounded-xl hover:bg-[#E6DDD0] transition whitespace-nowrap"
            >
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span>Lock Settings</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                const input = document.getElementById('admin-pin-input');
                input?.focus();
              }}
              className="min-h-[44px] flex items-center justify-center gap-1.5 px-3 py-2 bg-[#EFE8DC] text-[#1F1915] border border-[#DED5C8] text-xs font-semibold rounded-xl hover:bg-[#E6DDD0] transition whitespace-nowrap"
            >
              <Unlock className="w-3.5 h-3.5 shrink-0" />
              <span>Admin Setup</span>
            </button>
          )}
        </div>

        {lastSyncMessage && (
          <p className="text-xs font-medium text-[#1F1915] bg-[#F7F3EC] border border-[#DED5C8] rounded-xl px-3 py-2">
            {lastSyncMessage}
          </p>
        )}

        {/* Unlock Gate or Admin Controls */}
        {!isAdminUnlocked ? (
          <form onSubmit={handleUnlockAdmin} className="bg-[#F7F3EC] border border-[#DED5C8] rounded-xl p-3 space-y-2.5">
            <p className="text-xs text-[#6E6256]">
              Only the Meal Manager can edit the Google Sheet Link. Edits never overwrite existing Sheet rows—they append beside-column audit entries.
            </p>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                id="admin-pin-input"
                type="password"
                value={enteredPin}
                onChange={(e) => setEnteredPin(e.target.value)}
                onFocus={(e) => e.target.scrollIntoView({ block: 'center', behavior: 'smooth' })}
                placeholder="Enter Meal Manager PIN (initial: 1234)"
                className="flex-1 min-h-[44px] px-3 py-2 bg-[#FFFEFB] border border-[#DED5C8] rounded-xl text-xs font-mono-nums text-[#1F1915] focus:outline-none focus:ring-2 focus:ring-[#166534]"
              />
              <button
                type="submit"
                className="min-h-[44px] px-4 py-2 bg-[#166534] text-white text-xs font-semibold rounded-xl shadow-xs hover:opacity-90 transition whitespace-nowrap"
              >
                Unlock Admin
              </button>
            </div>
            {pinError && <p className="text-xs text-[#991B1B] font-semibold">Incorrect Meal Manager PIN.</p>}
          </form>
        ) : (
          <form onSubmit={handleSaveSettings} className="bg-[#F7F3EC] border border-[#DED5C8] rounded-xl p-3.5 space-y-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#6E6256]">Google Sheet Link</label>
              <input
                type="url"
                value={draftSettings.syncUrl}
                onChange={(e) => setDraftSettings({ ...draftSettings, syncUrl: e.target.value })}
                onFocus={(e) => e.target.scrollIntoView({ block: 'center', behavior: 'smooth' })}
                placeholder="Paste your Apps Script /exec link"
                className="w-full min-h-[44px] px-3 py-2 bg-[#FFFEFB] border border-[#DED5C8] rounded-xl text-xs font-mono-nums text-[#1F1915] focus:outline-none focus:ring-2 focus:ring-[#166534]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#6E6256]">Apartment PIN</label>
                <input
                  type="password"
                  value={draftSettings.apartmentPin}
                  onChange={(e) => setDraftSettings({ ...draftSettings, apartmentPin: e.target.value })}
                  onFocus={(e) => e.target.scrollIntoView({ block: 'center', behavior: 'smooth' })}
                  placeholder="Sheet PIN"
                  className="w-full min-h-[44px] px-3 py-2 bg-[#FFFEFB] border border-[#DED5C8] rounded-xl text-xs font-mono-nums text-[#1F1915] focus:outline-none focus:ring-2 focus:ring-[#166534]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#6E6256]">Your Name (Member Name)</label>
                <input
                  type="text"
                  value={draftSettings.actorName}
                  onChange={(e) => setDraftSettings({ ...draftSettings, actorName: e.target.value })}
                  onFocus={(e) => e.target.scrollIntoView({ block: 'center', behavior: 'smooth' })}
                  placeholder="e.g. Sohel Rana"
                  className="w-full min-h-[44px] px-3 py-2 bg-[#FFFEFB] border border-[#DED5C8] rounded-xl text-xs text-[#1F1915] focus:outline-none focus:ring-2 focus:ring-[#166534]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#6E6256]">Admin PIN (Change PIN)</label>
                <input
                  type="password"
                  value={draftSettings.adminPin}
                  onChange={(e) => setDraftSettings({ ...draftSettings, adminPin: e.target.value })}
                  onFocus={(e) => e.target.scrollIntoView({ block: 'center', behavior: 'smooth' })}
                  placeholder="Custom Admin PIN"
                  className="w-full min-h-[44px] px-3 py-2 bg-[#FFFEFB] border border-[#DED5C8] rounded-xl text-xs font-mono-nums text-[#1F1915] focus:outline-none focus:ring-2 focus:ring-[#166534]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="submit"
                className="min-h-[44px] px-3 py-2 bg-[#166534] text-white text-xs font-semibold rounded-xl shadow-xs hover:opacity-90 transition whitespace-nowrap"
              >
                Save Sync Settings
              </button>
              <button
                type="button"
                onClick={handleCopyScriptTemplate}
                className="min-h-[44px] flex items-center justify-center gap-1.5 px-3 py-2 bg-[#FFFEFB] text-[#1F1915] border border-[#DED5C8] text-xs font-semibold rounded-xl hover:bg-[#EFE8DC] transition whitespace-nowrap"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Apps Script</span>
              </button>
            </div>

            {isSavedSettings && (
              <p className="text-xs text-[#166534] font-semibold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Sync &amp; Admin settings saved.
              </p>
            )}
          </form>
        )}
      </div>

      {/* 2. Device Backup & Restore (JSON / CSV) */}
      <div className="bg-[#FFFEFB] border border-[#DED5C8] rounded-2xl p-4 shadow-xs space-y-3">
        <div className="flex items-center gap-2.5">
          <Database className="w-5 h-5 text-[#166534]" />
          <div>
            <h3 className="text-base sm:text-lg font-bold text-[#1F1915]">
              Device Backup &amp; Export
            </h3>
            <p className="text-xs text-[#6E6256]">
              Save local JSON backups, export calculated CSV summaries, or restore from JSON.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleSaveJsonBackup}
            className="min-h-[44px] flex items-center justify-center gap-1.5 px-3 py-2 bg-[#166534] text-white text-xs font-semibold rounded-xl shadow-xs hover:opacity-90 transition whitespace-nowrap"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>Save JSON to Drive</span>
          </button>

          <button
            type="button"
            onClick={handleSaveCsvBackup}
            className="min-h-[44px] flex items-center justify-center gap-1.5 px-3 py-2 bg-[#EFE8DC] text-[#1F1915] border border-[#DED5C8] text-xs font-semibold rounded-xl hover:bg-[#E6DDD0] transition whitespace-nowrap"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>Save CSV to Drive</span>
          </button>
        </div>

        <label className="min-h-[44px] w-full flex items-center justify-center gap-2 px-4 py-2 bg-[#FFFEFB] text-[#1F1915] text-xs font-semibold rounded-xl border border-[#DED5C8] hover:bg-[#EFE8DC] transition cursor-pointer whitespace-nowrap">
          <Upload className="w-4 h-4" />
          <span>Restore Backup (.json)</span>
          <input type="file" accept=".json" onChange={handleRestoreJson} className="hidden" />
        </label>
      </div>

      {/* 3. GitHub Releases Update, Share & PWA Install */}
      <div className="bg-[#FFFEFB] border border-[#DED5C8] rounded-2xl p-4 shadow-xs space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <Github className="w-5 h-5 text-[#1F1915] shrink-0" />
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-bold text-[#1F1915] truncate">
                App Updates &amp; APK Share
              </h3>
              <p className="text-xs text-[#6E6256] font-mono-nums truncate">
                v{APP_VERSION} · {GITHUB_OWNER}/{GITHUB_REPO}
              </p>
            </div>
          </div>
          <PWAInstallButton />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleCheckUpdates}
            disabled={checkingUpdate}
            className="min-h-[44px] flex items-center justify-center gap-1.5 px-3 py-2 bg-[#1F1915] text-white text-xs font-semibold rounded-xl shadow-xs hover:opacity-90 transition whitespace-nowrap"
          >
            <RefreshCw className={`w-4 h-4 shrink-0 ${checkingUpdate ? 'animate-spin' : ''}`} />
            <span>Check for Updates</span>
          </button>

          <a
            href={resolvedApkUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] flex items-center justify-center gap-1.5 px-3 py-2 bg-[#166534] text-white text-xs font-semibold rounded-xl shadow-xs hover:opacity-90 transition whitespace-nowrap"
          >
            <Smartphone className="w-4 h-4 shrink-0" />
            <span>Download Latest APK</span>
          </a>

          <button
            type="button"
            onClick={handleCopyApkLink}
            className="min-h-[44px] px-3 py-2 bg-[#EFE8DC] text-[#1F1915] text-xs font-semibold rounded-xl border border-[#DED5C8] hover:bg-[#E6DDD0] transition whitespace-nowrap"
          >
            Copy APK Link
          </button>

          <button
            type="button"
            onClick={handleShareAppLink}
            className="min-h-[44px] flex items-center justify-center gap-1.5 px-3 py-2 bg-[#EFE8DC] text-[#1F1915] text-xs font-semibold rounded-xl border border-[#DED5C8] hover:bg-[#E6DDD0] transition whitespace-nowrap"
          >
            <Share className="w-4 h-4 shrink-0" />
            <span>Share App Link</span>
          </button>
        </div>
      </div>
    </div>
  );
};
