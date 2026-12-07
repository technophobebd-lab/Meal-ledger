import React from 'react';
import { MonthData } from '../types';
import { calculateMonthStats } from '../utils/storage';
import { ShoppingCart, Wallet, TrendingUp, Users, ArrowRight, UploadCloud } from 'lucide-react';
import { TabType } from './BottomNav';

interface OverviewTabProps {
  month: MonthData;
  onNavigate: (tab: TabType) => void;
  hasSyncUrl: boolean;
  pendingCount: number;
  isSyncing: boolean;
  onUploadSheet: () => void;
}

export const OverviewTab: React.FC<OverviewTabProps> = ({
  month,
  onNavigate,
  hasSyncUrl,
  pendingCount,
  isSyncing,
  onUploadSheet,
}) => {
  const stats = calculateMonthStats(month);

  return (
    <div className="space-y-3">
      {/* Month Banner with side-by-side action buttons */}
      <div className="bg-[#FFFEFB] border border-[#DED5C8] rounded-2xl p-3.5 sm:p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xs font-medium text-[#166534]">
            Current Mess Cycle
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#1F1915] mt-0.5 truncate">
            {month.monthName}
          </h2>
          <p className="text-xs text-[#6E6256] mt-0.5 flex items-center gap-1.5 flex-wrap">
            <span>Status: <strong className="capitalize text-[#1F1915]">{month.status}</strong></span>
            <span aria-hidden="true">·</span>
            <span>{month.members.length} Active Roommates</span>
          </p>
        </div>

        {/* Side-by-side Action + Upload Buttons */}
        <div className="grid grid-cols-3 sm:flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('bazar')}
            className="min-h-[44px] px-2.5 sm:px-4 py-2 bg-[#166534] text-white text-xs font-semibold rounded-xl shadow-xs hover:opacity-90 transition whitespace-nowrap flex items-center justify-center"
          >
            + Add Bazar
          </button>
          <button
            type="button"
            onClick={() => onNavigate('meals')}
            className="min-h-[44px] px-2.5 sm:px-4 py-2 bg-[#FFFEFB] text-[#1F1915] text-xs font-semibold rounded-xl border border-[#DED5C8] hover:bg-[#EFE8DC] transition whitespace-nowrap flex items-center justify-center"
          >
            Mark Meals
          </button>
          <button
            type="button"
            onClick={hasSyncUrl ? onUploadSheet : () => onNavigate('manage')}
            disabled={isSyncing}
            className="min-h-[44px] px-2.5 sm:px-4 py-2 bg-[#EFE8DC] text-[#1F1915] text-xs font-semibold rounded-xl border border-[#DED5C8] hover:bg-[#E6DDD0] transition whitespace-nowrap flex items-center justify-center gap-1"
          >
            <UploadCloud className="w-3.5 h-3.5 text-[#166534] shrink-0" />
            <span>{hasSyncUrl ? (pendingCount > 0 ? `Upload (${pendingCount})` : 'Upload') : 'Sheet Setup'}</span>
          </button>
        </div>
      </div>

      {/* 2x2 KPI Cards Grid on Mobile, 4-col on Desktop */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
        {/* Total Bazar */}
        <div className="bg-[#FFFEFB] border border-[#DED5C8] rounded-2xl p-3.5 shadow-xs min-w-0">
          <div className="flex items-center justify-between text-[#6E6256] gap-1">
            <span className="text-[11px] font-semibold uppercase tracking-wide truncate">Total Bazar</span>
            <ShoppingCart className="w-4 h-4 text-[#166534] shrink-0" />
          </div>
          <div className="text-lg sm:text-xl font-bold font-mono-nums text-[#1F1915] mt-1">
            ৳{stats.totalBazarCost.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
          </div>
          <div className="text-[11px] text-[#6E6256] mt-0.5 font-mono-nums truncate">
            Fund ৳{stats.totalCommonBazar.toLocaleString()} · Pocket ৳{stats.totalPocketBazar.toLocaleString()}
          </div>
        </div>

        {/* Meal Rate */}
        <div className="bg-[#FFFEFB] border border-[#DED5C8] rounded-2xl p-3.5 shadow-xs min-w-0">
          <div className="flex items-center justify-between text-[#6E6256] gap-1">
            <span className="text-[11px] font-semibold uppercase tracking-wide truncate">Meal Rate</span>
            <TrendingUp className="w-4 h-4 text-amber-700 shrink-0" />
          </div>
          <div className="text-lg sm:text-xl font-bold font-mono-nums text-[#1F1915] mt-1">
            ৳{stats.mealRate.toFixed(2)}
            <span className="text-[11px] font-normal text-[#6E6256]"> / meal</span>
          </div>
          <div className="text-[11px] text-[#6E6256] mt-0.5 font-mono-nums truncate">
            Total Meals (L+D): <strong className="text-[#1F1915]">{stats.totalMealsAll}</strong>
          </div>
        </div>

        {/* Total Deposits */}
        <div className="bg-[#FFFEFB] border border-[#DED5C8] rounded-2xl p-3.5 shadow-xs min-w-0">
          <div className="flex items-center justify-between text-[#6E6256] gap-1">
            <span className="text-[11px] font-semibold uppercase tracking-wide truncate">Total Deposits</span>
            <Wallet className="w-4 h-4 text-[#166534] shrink-0" />
          </div>
          <div className="text-lg sm:text-xl font-bold font-mono-nums text-[#1F1915] mt-1">
            ৳{stats.totalDeposit.toLocaleString()}
          </div>
          <div className="text-[11px] text-[#6E6256] mt-0.5 truncate">
            {month.members.length} roommates
          </div>
        </div>

        {/* Roommates */}
        <div className="bg-[#FFFEFB] border border-[#DED5C8] rounded-2xl p-3.5 shadow-xs flex flex-col justify-between min-w-0">
          <div>
            <div className="flex items-center justify-between text-[#6E6256] gap-1">
              <span className="text-[11px] font-semibold uppercase tracking-wide truncate">Roommates</span>
              <Users className="w-4 h-4 text-[#1F1915] shrink-0" />
            </div>
            <div className="text-lg sm:text-xl font-bold font-mono-nums text-[#1F1915] mt-1">
              {month.members.length} Members
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('members')}
            className="mt-1 flex items-center justify-between text-[11px] font-semibold text-[#166534] hover:underline whitespace-nowrap"
          >
            <span>Manage pool</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
          </button>
        </div>
      </div>

      {/* Full Balance Snapshot (ALL members, zero truncation, zero horizontal scroll on mobile) */}
      <div className="bg-[#FFFEFB] border border-[#DED5C8] rounded-2xl p-3.5 sm:p-4 shadow-xs space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base sm:text-lg font-bold text-[#1F1915]">
            Balance Snapshot ({stats.settlements.length})
          </h3>
          <button
            type="button"
            onClick={() => onNavigate('settlement')}
            className="min-h-[44px] px-2 text-xs font-semibold text-[#166534] hover:underline flex items-center gap-1 whitespace-nowrap"
          >
            <span>Full Settlement</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Mobile Stacked List (All Info Visible, Zero Clipping) */}
        <div className="md:hidden divide-y divide-[#EFE8DC]">
          {stats.settlements.map((s) => (
            <div key={s.memberId} className="py-2.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="font-semibold text-sm text-[#1F1915] truncate">{s.name}</div>
                <div className="text-xs text-[#6E6256] font-mono-nums flex items-center gap-1.5">
                  <span>{s.meals} meals</span>
                  <span aria-hidden="true">·</span>
                  <span>Cost ৳{s.mealCost.toFixed(2)}</span>
                </div>
              </div>
              <div
                className={`text-right font-mono-nums text-xs sm:text-sm font-bold shrink-0 ${
                  s.net >= 0 ? 'text-[#166534]' : 'text-[#991B1B]'
                }`}
              >
                {s.net >= 0 ? `Gets ৳${s.net.toFixed(2)}` : `Pays ৳${Math.abs(s.net).toFixed(2)}`}
              </div>
            </div>
          ))}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#DED5C8] text-xs text-[#6E6256]">
                <th className="py-2.5 px-3 font-semibold">Roommate</th>
                <th className="py-2.5 px-3 font-semibold">Meals (L+D)</th>
                <th className="py-2.5 px-3 font-semibold">Meal Cost</th>
                <th className="py-2.5 px-3 font-semibold text-right">Net Settlement</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE8DC] font-mono-nums">
              {stats.settlements.map((s) => (
                <tr key={s.memberId} className="hover:bg-[#F7F3EC]/50">
                  <td className="py-2.5 px-3 font-sans font-medium text-[#1F1915]">{s.name}</td>
                  <td className="py-2.5 px-3">{s.meals}</td>
                  <td className="py-2.5 px-3">৳{s.mealCost.toFixed(2)}</td>
                  <td className={`py-2.5 px-3 text-right font-bold ${s.net >= 0 ? 'text-[#166534]' : 'text-[#991B1B]'}`}>
                    {s.net >= 0 ? `Gets Back ৳${s.net.toFixed(2)}` : `Pays ৳${Math.abs(s.net).toFixed(2)}`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
