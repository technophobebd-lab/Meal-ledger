import React, { useState } from 'react';
import { MonthData, Member, AuditActionType } from '../types';
import { InlineCalculator } from './InlineCalculator';
import { Users, Plus, Edit3, Trash2, Phone } from 'lucide-react';

interface MembersTabProps {
  month: MonthData;
  onUpdateMembers: (
    members: Member[],
    audit?: {
      actionType: AuditActionType;
      entityId: string;
      summary: string;
      previousValue?: string;
      newValue: string;
      amount?: number;
    }
  ) => void;
  onModalOpenChange: (isOpen: boolean) => void;
  onNotify: (msg: string, tone?: 'success' | 'error' | 'info') => void;
  onConfirm: (opts: {
    title: string;
    message: string;
    confirmLabel?: string;
    destructive?: boolean;
    onConfirm: () => void;
  }) => void;
}

export const MembersTab: React.FC<MembersTabProps> = ({
  month,
  onUpdateMembers,
  onModalOpenChange,
  onNotify,
  onConfirm,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [openingBalance, setOpeningBalance] = useState(0);
  const [monthlyDeposit, setMonthlyDeposit] = useState(3000);

  const setModal = (open: boolean) => {
    setIsModalOpen(open);
    onModalOpenChange(open);
  };

  const handleOpenAdd = () => {
    setEditingId(null);
    setName('');
    setPhone('');
    setOpeningBalance(0);
    setMonthlyDeposit(3000);
    setModal(true);
  };

  const handleOpenEdit = (m: Member) => {
    setEditingId(m.id);
    setName(m.name);
    setPhone(m.phone || '');
    setOpeningBalance(m.openingBalance);
    setMonthlyDeposit(m.monthlyDeposit);
    setModal(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    if (editingId) {
      const oldMem = month.members.find((m) => m.id === editingId);
      const updated = month.members.map((m) =>
        m.id === editingId
          ? { ...m, name: name.trim(), phone: phone.trim(), openingBalance, monthlyDeposit }
          : m
      );
      onUpdateMembers(updated, {
        actionType: 'MEMBER_UPDATE',
        entityId: editingId,
        summary: `Updated Member: ${name.trim()}`,
        previousValue: oldMem
          ? `${oldMem.name} · Opening ৳${oldMem.openingBalance} · Deposit ৳${oldMem.monthlyDeposit}`
          : undefined,
        newValue: `${name.trim()} · Opening ৳${openingBalance} · Deposit ৳${monthlyDeposit}`,
        amount: monthlyDeposit,
      });
    } else {
      const newId = 'm_' + Date.now();
      const newMember: Member = {
        id: newId,
        name: name.trim(),
        phone: phone.trim(),
        openingBalance,
        monthlyDeposit,
      };
      onUpdateMembers([...month.members, newMember], {
        actionType: 'CREATE',
        entityId: newId,
        summary: `Added Member: ${name.trim()}`,
        newValue: `${name.trim()} · Opening ৳${openingBalance} · Deposit ৳${monthlyDeposit}`,
        amount: monthlyDeposit,
      });
    }
    setModal(false);
  };

  const handleDelete = (m: Member) => {
    if (month.members.length <= 1) {
      onNotify('You must keep at least one roommate in the mess.', 'error');
      return;
    }
    onConfirm({
      title: 'Remove Roommate',
      message: `Are you sure you want to remove ${m.name} from ${month.monthName}?`,
      confirmLabel: 'Remove',
      destructive: true,
      onConfirm: () => {
        onUpdateMembers(
          month.members.filter((item) => item.id !== m.id),
          {
            actionType: 'DELETE',
            entityId: m.id,
            summary: `Removed Member: ${m.name}`,
            previousValue: `${m.name} · Opening ৳${m.openingBalance} · Deposit ৳${m.monthlyDeposit}`,
            newValue: 'REMOVED',
          }
        );
      },
    });
  };

  return (
    <div className="space-y-3">
      {/* Header & Add Member */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#FFFEFB] border border-[#DED5C8] rounded-2xl p-3.5 sm:p-4 shadow-xs">
        <div className="min-w-0">
          <div className="text-xs font-medium text-[#166534]">
            Roommates &amp; Monthly Pool
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#1F1915] mt-0.5">
            {month.members.length} Roommates Enrolled
          </h2>
          <p className="text-xs text-[#6E6256] mt-0.5">
            Default monthly deposit ৳3,000 · Tap balances to edit
          </p>
        </div>
        <button
          type="button"
          onClick={handleOpenAdd}
          className="flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 bg-[#166534] text-white text-xs font-semibold rounded-xl shadow-xs hover:opacity-90 transition whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Add Roommate</span>
        </button>
      </div>

      {/* Compact Per-Member Cards with Side-by-Side Opening Balance & Monthly Deposit */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
        {month.members.map((m) => (
          <div
            key={m.id}
            className="bg-[#FFFEFB] border border-[#DED5C8] rounded-2xl p-3.5 shadow-xs space-y-2.5"
          >
            {/* Top Row: Name + Phone on left, Edit / Delete on right */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#EFE8DC] border border-[#DED5C8] text-[#166534] flex items-center justify-center shrink-0">
                  <Users className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h4 className="font-bold text-sm sm:text-base text-[#1F1915] truncate">{m.name}</h4>
                  <p className="text-xs text-[#6E6256] font-mono-nums truncate">
                    {m.phone || 'No phone'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => handleOpenEdit(m)}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#1F1915] bg-[#EFE8DC] border border-[#DED5C8] rounded-xl hover:bg-[#E6DDD0] transition whitespace-nowrap"
                  aria-label={`Edit ${m.name}`}
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(m)}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#991B1B] bg-rose-50 border border-rose-200 rounded-xl hover:bg-rose-100 transition whitespace-nowrap"
                  aria-label={`Delete ${m.name}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Delete</span>
                </button>
              </div>
            </div>

            {/* Side-by-side Opening Balance & Monthly Deposit */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleOpenEdit(m)}
                className="min-h-[44px] text-left bg-[#EFE8DC]/70 border border-[#DED5C8] rounded-xl px-3 py-2 hover:bg-[#EFE8DC] transition min-w-0"
              >
                <div className="text-[11px] font-medium text-[#6E6256] truncate">Opening Balance</div>
                <div className="text-sm font-bold font-mono-nums text-[#1F1915]">
                  ৳{m.openingBalance.toLocaleString()}
                </div>
              </button>
              <button
                type="button"
                onClick={() => handleOpenEdit(m)}
                className="min-h-[44px] text-left bg-emerald-50/70 border border-emerald-200 rounded-xl px-3 py-2 hover:bg-emerald-50 transition min-w-0"
              >
                <div className="text-[11px] font-medium text-[#166534] truncate">Monthly Deposit</div>
                <div className="text-sm font-bold font-mono-nums text-[#166534]">
                  ৳{m.monthlyDeposit.toLocaleString()}
                </div>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Add / Edit Member Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg bg-[#FFFEFB] rounded-2xl shadow-xl border border-[#DED5C8] max-h-[85dvh] flex flex-col overflow-hidden">
            <div className="p-4 border-b border-[#DED5C8] flex items-center justify-between bg-[#F7F3EC]">
              <h3 className="text-lg font-bold text-[#1F1915]">
                {editingId ? 'Edit Roommate' : 'Add Roommate'}
              </h3>
              <button
                type="button"
                onClick={() => setModal(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#6E6256] hover:text-[#1F1915] text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSave} className="flex flex-col flex-1 overflow-hidden">
              <div className="p-5 space-y-3.5 overflow-y-auto flex-1">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#6E6256]">Full Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    onFocus={(e) => e.target.scrollIntoView({ block: 'center', behavior: 'smooth' })}
                    placeholder="e.g. Sohel Rana"
                    className="w-full min-h-[44px] px-3.5 py-2 bg-[#FFFEFB] border border-[#DED5C8] rounded-xl text-[#1F1915] focus:outline-none focus:ring-2 focus:ring-[#166534]"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#6E6256] flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5" /> Phone Number (Optional)
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    onFocus={(e) => e.target.scrollIntoView({ block: 'center', behavior: 'smooth' })}
                    placeholder="017xxxxxxxx"
                    className="w-full min-h-[44px] px-3.5 py-2 bg-[#FFFEFB] border border-[#DED5C8] rounded-xl text-[#1F1915] font-mono-nums focus:outline-none focus:ring-2 focus:ring-[#166534]"
                  />
                </div>

                <InlineCalculator value={openingBalance} onChange={setOpeningBalance} label="Opening Balance (৳)" />
                <InlineCalculator value={monthlyDeposit} onChange={setMonthlyDeposit} label="Monthly Deposit (৳)" />
              </div>

              <div
                className="p-4 border-t border-[#DED5C8] flex items-center justify-end gap-2.5 bg-[#FFFEFB]"
                style={{ paddingBottom: 'max(16px, env(safe-area-inset-bottom))' }}
              >
                <button
                  type="button"
                  onClick={() => setModal(false)}
                  className="min-h-[44px] px-4 py-2 bg-[#EFE8DC] text-[#1F1915] border border-[#DED5C8] text-xs font-semibold rounded-xl hover:bg-[#E6DDD0] transition whitespace-nowrap"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2 bg-[#166534] text-white text-xs font-semibold rounded-xl shadow-xs hover:opacity-90 transition whitespace-nowrap"
                >
                  {editingId ? 'Update Roommate' : 'Save Roommate'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
