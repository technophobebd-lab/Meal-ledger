import React, { useState, useRef } from 'react';
import { MonthData, BazarItem, AuditActionType } from '../types';
import { getTodayDateISO, formatDateDDMMYY } from '../utils/storage';
import { InlineCalculator } from './InlineCalculator';
import { Plus, Trash2, Edit3, ShoppingBag, Calendar, User, CreditCard, ChevronRight } from 'lucide-react';

interface BazarTabProps {
  month: MonthData;
  onUpdateBazar: (
    items: BazarItem[],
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
  onConfirm: (opts: {
    title: string;
    message: string;
    confirmLabel?: string;
    destructive?: boolean;
    onConfirm: () => void;
  }) => void;
}

const CATEGORIES = ['Grocery', 'Fish', 'Meat', 'Vegetable', 'Spice', 'Utilities', 'Other'];

export const BazarTab: React.FC<BazarTabProps> = ({ month, onUpdateBazar, onModalOpenChange, onConfirm }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedBazar, setSelectedBazar] = useState<BazarItem | null>(null);
  const dateInputRef = useRef<HTMLInputElement>(null);

  const todayStr = getTodayDateISO();
  const [date, setDate] = useState(todayStr);
  const [itemsDesc, setItemsDesc] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [amount, setAmount] = useState<number>(0);
  const [boughtById, setBoughtById] = useState(month.members[0]?.id || '');
  const [paidFrom, setPaidFrom] = useState<'common' | 'pocket'>('common');

  const syncModalState = (formOpen: boolean, detailsItem: BazarItem | null) => {
    setIsModalOpen(formOpen);
    setSelectedBazar(detailsItem);
    onModalOpenChange(formOpen || detailsItem !== null);
  };

  const handleOpenAdd = () => {
    setEditingId(null);
    setDate(todayStr);
    setItemsDesc('');
    setCategory(CATEGORIES[0]);
    setAmount(0);
    setBoughtById(month.members[0]?.id || '');
    setPaidFrom('common');
    syncModalState(true, null);
  };

  const handleOpenEdit = (item: BazarItem) => {
    setEditingId(item.id);
    setDate(item.date);
    setItemsDesc(item.items);
    setCategory(item.category);
    setAmount(item.amount);
    setBoughtById(item.boughtById);
    setPaidFrom(item.paidFrom);
    syncModalState(true, null);
  };

  const getMemberName = (id: string) => {
    return month.members.find((m) => m.id === id)?.name || 'Unknown';
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemsDesc.trim() || amount <= 0) return;

    const buyerName = getMemberName(boughtById);
    const sourceLabel = paidFrom === 'common' ? 'Common Fund' : "Member's Own Pocket";

    if (editingId) {
      const oldItem = month.bazarItems.find((b) => b.id === editingId);
      const updated = month.bazarItems.map((b) =>
        b.id === editingId
          ? { ...b, date, items: itemsDesc.trim(), category, amount, boughtById, paidFrom }
          : b
      );
      onUpdateBazar(updated, {
        actionType: 'EDIT',
        entityId: editingId,
        summary: `Edited Bazar: ${itemsDesc.trim()}`,
        previousValue: oldItem
          ? `${formatDateDDMMYY(oldItem.date)} · ${oldItem.items} (${oldItem.category}) · ৳${oldItem.amount} · ${getMemberName(oldItem.boughtById)} [${oldItem.paidFrom}]`
          : undefined,
        newValue: `${formatDateDDMMYY(date)} · ${itemsDesc.trim()} (${category}) · ৳${amount} · ${buyerName} [${sourceLabel}]`,
        amount,
      });
    } else {
      const newId = 'b_' + Date.now();
      const newItem: BazarItem = {
        id: newId,
        date,
        items: itemsDesc.trim(),
        category,
        amount,
        boughtById,
        paidFrom,
      };
      onUpdateBazar([newItem, ...month.bazarItems], {
        actionType: 'CREATE',
        entityId: newId,
        summary: `Added Bazar: ${itemsDesc.trim()}`,
        newValue: `${formatDateDDMMYY(date)} · ${itemsDesc.trim()} (${category}) · ৳${amount} · ${buyerName} [${sourceLabel}]`,
        amount,
      });
    }
    syncModalState(false, null);
  };

  const handleDelete = (item: BazarItem) => {
    onConfirm({
      title: 'Delete Bazar Purchase',
      message: `Remove "${item.items}" (৳${item.amount.toLocaleString('en-IN')}) from the active list? It will remain in the Sheet audit log.`,
      confirmLabel: 'Delete',
      destructive: true,
      onConfirm: () => {
        const buyerName = getMemberName(item.boughtById);
        onUpdateBazar(
          month.bazarItems.filter((b) => b.id !== item.id),
          {
            actionType: 'DELETE',
            entityId: item.id,
            summary: `Deleted Bazar: ${item.items}`,
            previousValue: `${formatDateDDMMYY(item.date)} · ${item.items} (${item.category}) · ৳${item.amount} · ${buyerName}`,
            newValue: 'DELETED (Preserved in Audit Log)',
            amount: item.amount,
          }
        );
        syncModalState(false, null);
      },
    });
  };

  const getShortName = (fullName: string) => {
    return fullName.replace(/^Engr\.\s+/i, 'Engr. ').split(' ')[0] || fullName;
  };

  const totalBazar = month.bazarItems.reduce((sum, b) => sum + b.amount, 0);

  return (
    <div className="space-y-3">
      {/* Header & Add Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#FFFEFB] border border-[#DED5C8] rounded-2xl p-3.5 sm:p-4 shadow-xs">
        <div className="min-w-0">
          <div className="text-xs font-medium text-[#166534]">
            Bazar &amp; Cooking Purchases
          </div>
          <h2 className="text-xl sm:text-2xl font-bold font-mono-nums text-[#1F1915] mt-0.5">
            Total Bazar: ৳{totalBazar.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
          </h2>
          <p className="text-xs text-[#6E6256] mt-0.5">
            {month.bazarItems.length} purchase entry(ies) recorded
          </p>
        </div>
        <button
          type="button"
          onClick={handleOpenAdd}
          className="flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 bg-[#166534] text-white text-xs font-semibold rounded-xl shadow-xs hover:opacity-90 transition whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Add Bazar Purchase</span>
        </button>
      </div>

      {/* Compact Single-Tap Bazar Rows (Max 2 Lines per Row) */}
      <div className="bg-[#FFFEFB] border border-[#DED5C8] rounded-2xl p-3 sm:p-4 shadow-xs">
        {month.bazarItems.length === 0 ? (
          <div className="text-center py-8 text-[#6E6256]">
            <ShoppingBag className="w-10 h-10 mx-auto mb-2 opacity-40" />
            <p className="text-sm font-medium">No bazar purchases added yet for this month.</p>
            <button
              type="button"
              onClick={handleOpenAdd}
              className="mt-2 min-h-[44px] px-3 text-xs font-semibold text-[#166534] hover:underline"
            >
              + Add your first bazar entry
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#EFE8DC]">
            {month.bazarItems.map((b) => {
              const fullName = getMemberName(b.boughtById);
              const shortName = getShortName(fullName);
              const formattedDate = formatDateDDMMYY(b.date);
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => syncModalState(false, b)}
                  className="w-full text-left py-3 px-2 hover:bg-[#F7F3EC]/70 rounded-xl transition flex flex-col gap-1 min-h-[44px]"
                >
                  {/* Top Line: Item summary on left, bold ৳ amount on right */}
                  <div className="flex items-center justify-between gap-3 w-full min-w-0">
                    <span className="font-sans font-semibold text-sm text-[#1F1915] truncate min-w-0">
                      {b.items}
                    </span>
                    <span className="font-mono-nums font-bold text-sm text-[#166534] shrink-0 whitespace-nowrap">
                      ৳{b.amount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                    </span>
                  </div>

                  {/* Bottom Line: Unboxed Short Date · Category · Buyer First Name */}
                  <div className="flex items-center justify-between gap-2 w-full text-xs text-[#6E6256]">
                    <div className="flex items-center gap-1.5 min-w-0 truncate">
                      <span className="font-mono-nums shrink-0">{formattedDate}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-[#1F1915] shrink-0">{b.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{shortName}</span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#6E6256] shrink-0" />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Details Modal (Opened on row tap) */}
      {selectedBazar && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md bg-[#FFFEFB] rounded-2xl shadow-xl border border-[#DED5C8] max-h-[85dvh] flex flex-col overflow-hidden">
            <div className="p-4 border-b border-[#DED5C8] flex items-center justify-between bg-[#F7F3EC]">
              <h3 className="text-lg font-bold text-[#1F1915]">
                Bazar Purchase Details
              </h3>
              <button
                type="button"
                onClick={() => syncModalState(false, null)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#6E6256] hover:text-[#1F1915] text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <div className="p-5 space-y-3.5 text-sm overflow-y-auto flex-1">
              <div>
                <span className="text-xs font-semibold text-[#6E6256]">Cooking Items / Notes</span>
                <p className="text-base font-bold text-[#1F1915] mt-0.5">{selectedBazar.items}</p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-xs font-semibold text-[#6E6256]">Date</span>
                  <p className="text-sm font-mono-nums font-semibold text-[#1F1915] mt-0.5">{formatDateDDMMYY(selectedBazar.date)}</p>
                </div>
                <div>
                  <span className="text-xs font-semibold text-[#6E6256]">Category</span>
                  <p className="text-sm font-semibold text-[#1F1915] mt-0.5">{selectedBazar.category}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-xs font-semibold text-[#6E6256]">Amount</span>
                  <p className="text-lg font-bold font-mono-nums text-[#166534] mt-0.5">
                    ৳{selectedBazar.amount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                  </p>
                </div>
                <div>
                  <span className="text-xs font-semibold text-[#6E6256]">Funding Source</span>
                  <p className="text-sm font-semibold text-[#1F1915] mt-0.5">
                    {selectedBazar.paidFrom === 'common' ? 'Common Fund' : "Member's Own Pocket"}
                  </p>
                </div>
              </div>

              <div>
                <span className="text-xs font-semibold text-[#6E6256]">Bought By (Member)</span>
                <p className="text-sm font-semibold text-[#1F1915] mt-0.5">{getMemberName(selectedBazar.boughtById)}</p>
              </div>
            </div>

            <div
              className="p-4 border-t border-[#DED5C8] flex items-center justify-end gap-2.5 bg-[#FFFEFB]"
              style={{ paddingBottom: 'max(16px, env(safe-area-inset-bottom))' }}
            >
              <button
                type="button"
                onClick={() => handleOpenEdit(selectedBazar)}
                className="flex items-center gap-1.5 min-h-[44px] px-4 py-2 bg-[#EFE8DC] text-[#1F1915] border border-[#DED5C8] text-xs font-semibold rounded-xl hover:bg-[#E6DDD0] transition whitespace-nowrap"
              >
                <Edit3 className="w-3.5 h-3.5" /> Edit
              </button>
              <button
                type="button"
                onClick={() => handleDelete(selectedBazar)}
                className="flex items-center gap-1.5 min-h-[44px] px-4 py-2 bg-rose-50 text-[#991B1B] border border-rose-200 text-xs font-semibold rounded-xl hover:bg-rose-100 transition whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Bazar Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg bg-[#FFFEFB] rounded-2xl shadow-xl border border-[#DED5C8] max-h-[85dvh] flex flex-col overflow-hidden">
            <div className="p-4 border-b border-[#DED5C8] flex items-center justify-between bg-[#F7F3EC]">
              <h3 className="text-lg font-bold text-[#1F1915]">
                {editingId ? 'Edit Bazar Purchase' : 'Add Bazar Purchase'}
              </h3>
              <button
                type="button"
                onClick={() => syncModalState(false, null)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#6E6256] hover:text-[#1F1915] text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSave} className="flex flex-col flex-1 overflow-hidden">
              <div className="p-5 space-y-3.5 overflow-y-auto flex-1">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#6E6256] flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" /> Date (dd-mm-yy)
                  </label>
                  <div
                    className="relative w-full min-h-[44px] px-3.5 py-2 bg-[#FFFEFB] border border-[#DED5C8] rounded-xl flex items-center justify-between text-[#1F1915] font-mono-nums focus-within:ring-2 focus-within:ring-[#166534] cursor-pointer"
                    onClick={() => {
                      try {
                        dateInputRef.current?.showPicker?.();
                      } catch {
                        // ignore on browsers without showPicker
                      }
                    }}
                  >
                    <span className="text-sm font-semibold">{formatDateDDMMYY(date)}</span>
                    <Calendar className="w-4 h-4 text-[#6E6256] shrink-0" />
                    <input
                      ref={dateInputRef}
                      type="date"
                      value={date}
                      onChange={(e) => {
                        if (e.target.value) setDate(e.target.value);
                      }}
                      onFocus={(e) => e.target.scrollIntoView({ block: 'center', behavior: 'smooth' })}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      aria-label="Purchase Date"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#6E6256]">
                    Cooking Items (Grocery, Fish, Meat, Spices...)
                  </label>
                  <input
                    type="text"
                    value={itemsDesc}
                    onChange={(e) => setItemsDesc(e.target.value)}
                    onFocus={(e) => e.target.scrollIntoView({ block: 'center', behavior: 'smooth' })}
                    placeholder="e.g. Rohu Fish 2kg, Onion 5kg, Potatoes"
                    className="w-full min-h-[44px] px-3.5 py-2 bg-[#FFFEFB] border border-[#DED5C8] rounded-xl text-[#1F1915] focus:outline-none focus:ring-2 focus:ring-[#166534]"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#6E6256]">Category</label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 py-2 bg-[#FFFEFB] border border-[#DED5C8] rounded-xl text-[#1F1915] focus:outline-none focus:ring-2 focus:ring-[#166534]"
                    >
                      {CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#6E6256] flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5" /> Bought By
                    </label>
                    <select
                      value={boughtById}
                      onChange={(e) => setBoughtById(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 py-2 bg-[#FFFEFB] border border-[#DED5C8] rounded-xl text-[#1F1915] focus:outline-none focus:ring-2 focus:ring-[#166534]"
                    >
                      {month.members.map((m) => (
                        <option key={m.id} value={m.id}>{m.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <InlineCalculator value={amount} onChange={setAmount} label="Amount (৳)" />

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#6E6256] flex items-center gap-1.5">
                    <CreditCard className="w-3.5 h-3.5" /> Paid From (Funding Source)
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setPaidFrom('common')}
                      className={`min-h-[44px] py-2 text-xs font-semibold rounded-xl border transition whitespace-nowrap ${
                        paidFrom === 'common'
                          ? 'bg-[#166534] text-white border-[#166534] shadow-xs'
                          : 'bg-[#FFFEFB] text-[#1F1915] border-[#DED5C8] hover:bg-[#EFE8DC]'
                      }`}
                    >
                      Common Fund
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaidFrom('pocket')}
                      className={`min-h-[44px] py-2 text-xs font-semibold rounded-xl border transition whitespace-nowrap ${
                        paidFrom === 'pocket'
                          ? 'bg-amber-800 text-white border-amber-800 shadow-xs'
                          : 'bg-[#FFFEFB] text-[#1F1915] border-[#DED5C8] hover:bg-[#EFE8DC]'
                      }`}
                    >
                      Member&apos;s Own Pocket
                    </button>
                  </div>
                </div>
              </div>

              <div
                className="p-4 border-t border-[#DED5C8] flex items-center justify-end gap-2.5 bg-[#FFFEFB]"
                style={{ paddingBottom: 'max(16px, env(safe-area-inset-bottom))' }}
              >
                <button
                  type="button"
                  onClick={() => syncModalState(false, null)}
                  className="min-h-[44px] px-4 py-2 bg-[#EFE8DC] text-[#1F1915] border border-[#DED5C8] text-xs font-semibold rounded-xl hover:bg-[#E6DDD0] transition whitespace-nowrap"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2 bg-[#166534] text-white text-xs font-semibold rounded-xl shadow-xs hover:opacity-90 transition whitespace-nowrap"
                >
                  {editingId ? 'Update Purchase' : 'Save Purchase'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
