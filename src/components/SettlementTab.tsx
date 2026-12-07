import React, { useState, useEffect } from 'react';
import { MonthData } from '../types';
import { calculateMonthStats } from '../utils/storage';
import { CheckCircle2, RefreshCw } from 'lucide-react';

interface SettlementTabProps {
  month: MonthData;
  onCloseMonthAndStartNext: (carryBalances: Record<string, number>) => void;
  onNotify: (msg: string, tone?: 'success' | 'error' | 'info') => void;
  onConfirm: (opts: {
    title: string;
    message: string;
    confirmLabel?: string;
    destructive?: boolean;
    onConfirm: () => void;
  }) => void;
}

export const SettlementTab: React.FC<SettlementTabProps> = ({
  month,
  onCloseMonthAndStartNext,
  onNotify,
  onConfirm,
}) => {
  const stats = calculateMonthStats(month);
  const [carryMap, setCarryMap] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const map: Record<string, boolean> = {};
    stats.settlements.forEach((s) => {
      map[s.memberId] = s.net > 0;
    });
    setCarryMap(map);
  }, [month.monthId, month.members.length]);

  const toggleCarry = (memberId: string) => {
    setCarryMap((prev) => ({ ...prev, [memberId]: !prev[memberId] }));
  };

  const handleCloseMonth = () => {
    if (month.status === 'closed') {
      onNotify('This month is already closed.', 'info');
      return;
    }

    onConfirm({
      title: `Close ${month.monthName}`,
      message:
        "Close this month and start the next cycle? Checked positive balances will carry forward into next month's Opening Balance.",
      confirmLabel: 'Close & Start Next',
      onConfirm: () => {
        const carryBalances: Record<string, number> = {};
        stats.settlements.forEach((s) => {
          carryBalances[s.memberId] =
            carryMap[s.memberId] && s.net > 0 ? Math.round(s.net * 100) / 100 : 0;
        });
        onCloseMonthAndStartNext(carryBalances);
      },
    });
  };

  return (
    <div className="space-y-3">
      {/* Settlement Header Banner */}
      <div className="bg-[#FFFEFB] border border-[#DED5C8] rounded-2xl p-3.5 sm:p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xs font-medium text-[#166534]">
            End-of-Month Settlement &amp; Carry-Forward
          </div>
          <h2 className="text-xl sm:text-2xl font-bold font-mono-nums text-[#1F1915] mt-0.5">
            Meal Rate: ৳{stats.mealRate.toFixed(2)}{' '}
            <span className="text-xs font-sans font-normal text-[#6E6256]">/ meal</span>
          </h2>
          <p className="text-xs text-[#6E6256] mt-0.5 font-mono-nums">
            Total Bazar ৳{stats.totalBazarCost.toLocaleString()} ÷ {stats.totalMealsAll} Meals (L+D)
          </p>
        </div>

        {month.status === 'open' ? (
          <button
            type="button"
            onClick={handleCloseMonth}
            className="min-h-[44px] flex items-center justify-center gap-2 px-4 py-2 bg-[#166534] text-white text-xs font-semibold rounded-xl shadow-xs hover:opacity-90 transition whitespace-nowrap"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Close Month &amp; Start Next Cycle</span>
          </button>
        ) : (
          <div className="min-h-[44px] px-4 py-2 bg-[#EFE8DC] text-[#1F1915] border border-[#DED5C8] text-xs font-bold rounded-xl flex items-center gap-1.5 whitespace-nowrap">
            <CheckCircle2 className="w-4 h-4 text-[#166534]" />
            <span>Month Closed</span>
          </div>
        )}
      </div>

      {/* Mobile Full-Information Cards (Zero Horizontal Clipping on 360px Screens) */}
      <div className="md:hidden space-y-2.5">
        {stats.settlements.map((s) => (
          <div
            key={s.memberId}
            className="bg-[#FFFEFB] border border-[#DED5C8] rounded-2xl p-3.5 shadow-xs space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <h4 className="font-bold text-sm text-[#1F1915] truncate">{s.name}</h4>
              <span
                className={`font-mono-nums text-sm font-bold whitespace-nowrap ${
                  s.net >= 0 ? 'text-[#166534]' : 'text-[#991B1B]'
                }`}
              >
                {s.net >= 0 ? `Gets Back ৳${s.net.toFixed(2)}` : `Pays ৳${Math.abs(s.net).toFixed(2)}`}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs font-mono-nums bg-[#F7F3EC] border border-[#DED5C8] rounded-xl p-2.5">
              <div>
                <div className="text-[10px] font-sans text-[#6E6256]">Opening</div>
                <div className="font-semibold text-[#1F1915]">৳{s.openingBalance.toLocaleString()}</div>
              </div>
              <div>
                <div className="text-[10px] font-sans text-[#6E6256]">Deposit</div>
                <div className="font-semibold text-[#166534]">৳{s.deposit.toLocaleString()}</div>
              </div>
              <div>
                <div className="text-[10px] font-sans text-[#6E6256]">Pocket</div>
                <div className="font-semibold text-amber-800">৳{s.pocketPaid.toLocaleString()}</div>
              </div>
              <div>
                <div className="text-[10px] font-sans text-[#6E6256]">Meals (L+D)</div>
                <div className="font-semibold text-[#1F1915]">{s.meals}</div>
              </div>
              <div className="col-span-2">
                <div className="text-[10px] font-sans text-[#6E6256]">Meal Cost</div>
                <div className="font-semibold text-[#1F1915]">৳{s.mealCost.toFixed(2)}</div>
              </div>
            </div>

            {s.net > 0 && month.status === 'open' && (
              <label className="min-h-[40px] flex items-center justify-between px-3 py-1.5 bg-[#EFE8DC]/60 border border-[#DED5C8] rounded-xl cursor-pointer">
                <span className="text-xs font-semibold text-[#1F1915]">Carry to Next Month</span>
                <input
                  type="checkbox"
                  checked={carryMap[s.memberId] ?? false}
                  onChange={() => toggleCarry(s.memberId)}
                  className="w-5 h-5 accent-[#166534]"
                />
              </label>
            )}
          </div>
        ))}
      </div>

      {/* Desktop Full Table */}
      <div className="hidden md:block bg-[#FFFEFB] border border-[#DED5C8] rounded-2xl p-4 shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#DED5C8] text-xs text-[#6E6256]">
                <th className="py-2.5 px-3 font-semibold">Roommate</th>
                <th className="py-2.5 px-3 font-semibold">Opening Bal.</th>
                <th className="py-2.5 px-3 font-semibold">Deposit</th>
                <th className="py-2.5 px-3 font-semibold">Pocket Paid</th>
                <th className="py-2.5 px-3 font-semibold">Meals (L+D)</th>
                <th className="py-2.5 px-3 font-semibold">Meal Cost</th>
                <th className="py-2.5 px-3 font-semibold text-right">Net Settlement</th>
                <th className="py-2.5 px-3 font-semibold text-center">Carry Forward</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE8DC] font-mono-nums">
              {stats.settlements.map((s) => (
                <tr key={s.memberId} className="hover:bg-[#F7F3EC]/50">
                  <td className="py-2.5 px-3 font-sans font-medium text-[#1F1915]">{s.name}</td>
                  <td className="py-2.5 px-3">৳{s.openingBalance.toLocaleString()}</td>
                  <td className="py-2.5 px-3 text-[#166534]">৳{s.deposit.toLocaleString()}</td>
                  <td className="py-2.5 px-3 text-amber-800">৳{s.pocketPaid.toLocaleString()}</td>
                  <td className="py-2.5 px-3">{s.meals}</td>
                  <td className="py-2.5 px-3">৳{s.mealCost.toFixed(2)}</td>
                  <td className={`py-2.5 px-3 text-right font-bold ${s.net >= 0 ? 'text-[#166534]' : 'text-[#991B1B]'}`}>
                    {s.net >= 0 ? `Gets Back ৳${s.net.toFixed(2)}` : `Pays ৳${Math.abs(s.net).toFixed(2)}`}
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    {s.net > 0 && month.status === 'open' ? (
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={carryMap[s.memberId] ?? false}
                          onChange={() => toggleCarry(s.memberId)}
                          className="w-4 h-4 accent-[#166534]"
                        />
                        <span className="text-xs font-sans text-[#6E6256]">Carry</span>
                      </label>
                    ) : (
                      <span className="text-xs text-[#6E6256]">—</span>
                    )}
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
