import React, { useState } from 'react';
import { evaluateExpression } from '../utils/calculator';
import { Calculator } from 'lucide-react';

interface InlineCalculatorProps {
  value: number | string;
  onChange: (val: number) => void;
  label?: string;
}

export const InlineCalculator: React.FC<InlineCalculatorProps> = ({ value, onChange, label = 'Amount (৳)' }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [expr, setExpr] = useState(String(value || ''));

  const handleToggle = () => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setExpr(value ? String(value) : '');
    setIsOpen((prev) => !prev);
  };

  const handlePress = (char: string) => {
    if (char === 'C') {
      setExpr('');
    } else if (char === '⌫') {
      setExpr((prev) => prev.slice(0, -1));
    } else if (char === '=') {
      const res = evaluateExpression(expr);
      setExpr(String(res));
      onChange(res);
    } else {
      setExpr((prev) => prev + char);
    }
  };

  const handleApply = () => {
    const res = evaluateExpression(expr);
    onChange(res);
    setIsOpen(false);
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label className="text-xs font-semibold text-[#6E6256]">
          {label}
        </label>
        <button
          type="button"
          onClick={handleToggle}
          className="flex items-center gap-1.5 min-h-[44px] px-3 py-1.5 text-xs font-semibold bg-[#EFE8DC] border border-[#DED5C8] rounded-xl hover:bg-[#E6DDD0] transition text-[#1F1915] whitespace-nowrap"
        >
          <Calculator className="w-3.5 h-3.5 text-[#166534]" />
          <span>{isOpen ? 'Hide Calc' : 'Calculator'}</span>
        </button>
      </div>

      <input
        type="number"
        step="any"
        inputMode="decimal"
        readOnly={isOpen}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
        onFocus={(e) => {
          if (isOpen) {
            e.target.blur();
            return;
          }
          e.target.scrollIntoView({ block: 'center', behavior: 'smooth' });
        }}
        className="w-full min-h-[44px] px-3.5 py-2.5 bg-[#FFFEFB] border border-[#DED5C8] rounded-xl text-[#1F1915] font-mono-nums focus:outline-none focus:ring-2 focus:ring-[#166534] transition"
        placeholder="0.00"
      />

      {isOpen && (
        <div className="p-3 bg-[#FFFEFB] border border-[#DED5C8] rounded-xl shadow-sm space-y-2 mt-1">
          <div className="px-3 py-2 bg-[#EFE8DC] border border-[#DED5C8] rounded-lg text-right font-mono-nums text-base font-bold text-[#1F1915] overflow-x-auto min-h-[44px] flex items-center justify-end">
            {expr || '0'}
          </div>

          <div className="grid grid-cols-4 gap-1.5">
            {['7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '-', '0', '.', '⌫', '+', 'C', '='].map((btn) => (
              <button
                key={btn}
                type="button"
                onClick={() => handlePress(btn)}
                className={`min-h-[44px] text-sm font-semibold rounded-lg transition whitespace-nowrap ${
                  btn === '='
                    ? 'col-span-2 bg-[#166534] text-white hover:opacity-90'
                    : btn === 'C' || btn === '⌫'
                    ? 'bg-rose-50 border border-rose-200 text-[#991B1B] hover:bg-rose-100'
                    : 'bg-[#FFFEFB] border border-[#DED5C8] text-[#1F1915] hover:bg-[#EFE8DC] active:scale-95'
                }`}
              >
                {btn}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleApply}
            className="w-full min-h-[44px] py-2 bg-[#166534] text-white text-xs font-semibold rounded-xl shadow-xs hover:opacity-90 transition whitespace-nowrap"
          >
            Apply ({evaluateExpression(expr)})
          </button>
        </div>
      )}
    </div>
  );
};
