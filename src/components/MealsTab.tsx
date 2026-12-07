import React, { useState, useRef } from 'react';
import { MonthData, DailyMealRecord, AuditActionType } from '../types';
import { getTodayDateISO, formatDateDDMMYY } from '../utils/storage';
import { ChevronLeft, ChevronRight, CheckSquare, Utensils, Calendar } from 'lucide-react';

interface MealsTabProps {
  month: MonthData;
  onUpdateDailyMeals: (
    records: DailyMealRecord[],
    audit?: {
      actionType: AuditActionType;
      entityId: string;
      summary: string;
      previousValue?: string;
      newValue: string;
    }
  ) => void;
}

export const MealsTab: React.FC<MealsTabProps> = ({ month, onUpdateDailyMeals }) => {
  const [selectedDate, setSelectedDate] = useState(() => getTodayDateISO());
  const dateInputRef = useRef<HTMLInputElement>(null);

  const handleDateChange = (days: number) => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    const dt = new Date(y, (m || 1) - 1, (d || 1) + days);
    const nextY = dt.getFullYear();
    const nextM = String(dt.getMonth() + 1).padStart(2, '0');
    const nextD = String(dt.getDate()).padStart(2, '0');
    setSelectedDate(`${nextY}-${nextM}-${nextD}`);
  };

  // Unmarked dates start at 0 until marked via Mark All 1L+1D or +/- steppers
  const getRecordForDate = (date: string): DailyMealRecord => {
    const existing = month.dailyMeals.find((r) => r.date === date);
    if (existing) return existing;

    const meals: Record<string, { lunch: number; dinner: number }> = {};
    month.members.forEach((m) => {
      meals[m.id] = { lunch: 0, dinner: 0 };
    });
    return { date, meals };
  };

  const currentRecord = getRecordForDate(selectedDate);

  const updateMemberMeal = (memberId: string, mealType: 'lunch' | 'dinner', delta: number) => {
    const prevEntry = currentRecord.meals[memberId] || { lunch: 0, dinner: 0 };
    const nextVal = Math.max(0, (prevEntry[mealType] ?? 0) + delta);
    const updatedMeals = {
      ...currentRecord.meals,
      [memberId]: {
        lunch: prevEntry.lunch ?? 0,
        dinner: prevEntry.dinner ?? 0,
        [mealType]: nextVal,
      },
    };

    const newRecord: DailyMealRecord = { date: selectedDate, meals: updatedMeals };
    const filtered = month.dailyMeals.filter((r) => r.date !== selectedDate);
    const memberName = month.members.find((m) => m.id === memberId)?.name || memberId;

    onUpdateDailyMeals([...filtered, newRecord], {
      actionType: 'MEAL_UPDATE',
      entityId: `${selectedDate}_${memberId}`,
      summary: `${memberName} ${mealType} on ${formatDateDDMMYY(selectedDate)}`,
      previousValue: `L:${prevEntry.lunch}, D:${prevEntry.dinner}`,
      newValue: `L:${updatedMeals[memberId].lunch}, D:${updatedMeals[memberId].dinner}`,
    });
  };

  const handleMarkAll1L1D = () => {
    const updatedMeals: Record<string, { lunch: number; dinner: number }> = {};
    month.members.forEach((m) => {
      updatedMeals[m.id] = { lunch: 1, dinner: 1 };
    });
    const newRecord: DailyMealRecord = { date: selectedDate, meals: updatedMeals };
    const filtered = month.dailyMeals.filter((r) => r.date !== selectedDate);
    onUpdateDailyMeals([...filtered, newRecord], {
      actionType: 'MEAL_UPDATE',
      entityId: `${selectedDate}_all_1l1d`,
      summary: `Marked All 1L + 1D on ${formatDateDDMMYY(selectedDate)}`,
      newValue: `${month.members.length} members set to 1L + 1D`,
    });
  };

  const handleMarkAllZero = () => {
    const updatedMeals: Record<string, { lunch: number; dinner: number }> = {};
    month.members.forEach((m) => {
      updatedMeals[m.id] = { lunch: 0, dinner: 0 };
    });
    const newRecord: DailyMealRecord = { date: selectedDate, meals: updatedMeals };
    const filtered = month.dailyMeals.filter((r) => r.date !== selectedDate);
    onUpdateDailyMeals([...filtered, newRecord], {
      actionType: 'MEAL_UPDATE',
      entityId: `${selectedDate}_clear`,
      summary: `Cleared meals on ${formatDateDDMMYY(selectedDate)}`,
      newValue: 'All members set to 0L + 0D',
    });
  };

  const totalLunchToday = Object.values(currentRecord.meals).reduce((sum, e) => sum + (e.lunch || 0), 0);
  const totalDinnerToday = Object.values(currentRecord.meals).reduce((sum, e) => sum + (e.dinner || 0), 0);
  const isDateMarked = month.dailyMeals.some((r) => r.date === selectedDate);

  return (
    <div className="space-y-3">
      {/* Date Navigation & Shortcuts */}
      <div className="bg-[#FFFEFB] border border-[#DED5C8] rounded-2xl p-3.5 sm:p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xs font-medium text-[#166534]">
            Daily Meal Register (Lunch &amp; Dinner Only)
          </div>
          <div className="flex items-center gap-2 mt-1.5">
            <button
              type="button"
              onClick={() => handleDateChange(-1)}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#FFFEFB] border border-[#DED5C8] text-[#1F1915] hover:bg-[#EFE8DC] transition shrink-0"
              aria-label="Previous Day"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div
              className="relative min-h-[44px] px-3 py-2 bg-[#FFFEFB] border border-[#DED5C8] rounded-xl flex items-center justify-between gap-2 text-sm font-bold font-mono-nums text-[#1F1915] focus-within:ring-2 focus-within:ring-[#166534] flex-1 sm:min-w-[160px] sm:flex-initial cursor-pointer"
              onClick={() => {
                try {
                  dateInputRef.current?.showPicker?.();
                } catch {
                  // ignore on browsers without showPicker
                }
              }}
            >
              <span>{formatDateDDMMYY(selectedDate)}</span>
              <Calendar className="w-4 h-4 text-[#6E6256] shrink-0" />
              <input
                ref={dateInputRef}
                type="date"
                value={selectedDate}
                onChange={(e) => {
                  if (e.target.value) setSelectedDate(e.target.value);
                }}
                aria-label="Select Meal Date"
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
            </div>
            <button
              type="button"
              onClick={() => handleDateChange(1)}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#FFFEFB] border border-[#DED5C8] text-[#1F1915] hover:bg-[#EFE8DC] transition shrink-0"
              aria-label="Next Day"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs text-[#6E6256] mt-1.5 font-mono-nums">
            {totalLunchToday}L · {totalDinnerToday}D · <strong className="text-[#1F1915]">{totalLunchToday + totalDinnerToday} Total Meals</strong>
            {!isDateMarked && <span> · Unmarked</span>}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={handleMarkAll1L1D}
            className="min-h-[44px] flex items-center justify-center gap-1.5 px-3.5 py-2 bg-[#166534] text-white text-xs font-semibold rounded-xl shadow-xs hover:opacity-95 transition whitespace-nowrap"
          >
            <CheckSquare className="w-4 h-4 shrink-0" />
            <span>Mark All 1L + 1D</span>
          </button>
          <button
            type="button"
            onClick={handleMarkAllZero}
            className="min-h-[44px] px-3.5 py-2 bg-[#EFE8DC] text-[#1F1915] text-xs font-semibold rounded-xl border border-[#DED5C8] hover:bg-[#E6DDD0] transition whitespace-nowrap"
          >
            Clear (0)
          </button>
        </div>
      </div>

      {/* Stacked Per-Roommate Cards (Zero Horizontal Clipping on 360px Screens) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
        {month.members.map((m) => {
          const entry = currentRecord.meals[m.id] || { lunch: 0, dinner: 0 };
          const dayTotal = entry.lunch + entry.dinner;
          return (
            <div
              key={m.id}
              className="bg-[#FFFEFB] border border-[#DED5C8] rounded-2xl p-3.5 shadow-xs flex flex-col gap-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Utensils className="w-4 h-4 text-[#166534] shrink-0" />
                  <span className="font-sans font-bold text-sm text-[#1F1915] truncate">{m.name}</span>
                </div>
                <span className="text-xs font-mono-nums font-bold text-[#166534] shrink-0 whitespace-nowrap">
                  {dayTotal} {dayTotal === 1 ? 'meal' : 'meals'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {/* Lunch Stepper */}
                <div className="flex items-center justify-between bg-[#EFE8DC]/70 border border-[#DED5C8] rounded-xl px-2 py-1">
                  <span className="text-xs font-semibold text-[#6E6256] pl-1">Lunch</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => updateMemberMeal(m.id, 'lunch', -1)}
                      className="min-w-[36px] min-h-[38px] flex items-center justify-center bg-[#FFFEFB] border border-[#DED5C8] rounded-lg text-sm font-bold text-[#1F1915] hover:bg-[#EFE8DC] transition"
                      aria-label={`Decrease lunch for ${m.name}`}
                    >
                      -
                    </button>
                    <span className="w-6 text-center font-bold text-sm font-mono-nums text-[#1F1915]">
                      {entry.lunch}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateMemberMeal(m.id, 'lunch', 1)}
                      className="min-w-[36px] min-h-[38px] flex items-center justify-center bg-[#FFFEFB] border border-[#DED5C8] rounded-lg text-sm font-bold text-[#1F1915] hover:bg-[#EFE8DC] transition"
                      aria-label={`Increase lunch for ${m.name}`}
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* Dinner Stepper */}
                <div className="flex items-center justify-between bg-[#EFE8DC]/70 border border-[#DED5C8] rounded-xl px-2 py-1">
                  <span className="text-xs font-semibold text-[#6E6256] pl-1">Dinner</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => updateMemberMeal(m.id, 'dinner', -1)}
                      className="min-w-[36px] min-h-[38px] flex items-center justify-center bg-[#FFFEFB] border border-[#DED5C8] rounded-lg text-sm font-bold text-[#1F1915] hover:bg-[#EFE8DC] transition"
                      aria-label={`Decrease dinner for ${m.name}`}
                    >
                      -
                    </button>
                    <span className="w-6 text-center font-bold text-sm font-mono-nums text-[#1F1915]">
                      {entry.dinner}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateMemberMeal(m.id, 'dinner', 1)}
                      className="min-w-[36px] min-h-[38px] flex items-center justify-center bg-[#FFFEFB] border border-[#DED5C8] rounded-lg text-sm font-bold text-[#1F1915] hover:bg-[#EFE8DC] transition"
                      aria-label={`Increase dinner for ${m.name}`}
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
