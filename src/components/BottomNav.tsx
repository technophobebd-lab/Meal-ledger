import React from 'react';
import { Home, ShoppingCart, Utensils, Users, Calculator, Settings } from 'lucide-react';

export type TabType = 'overview' | 'bazar' | 'meals' | 'members' | 'settlement' | 'manage';

interface BottomNavProps {
  activeTab: TabType;
  onSelectTab: (tab: TabType) => void;
  isHidden: boolean;
}

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onSelectTab, isHidden }) => {
  if (isHidden) return null;

  const tabs: { id: TabType; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'overview', label: 'Overview', icon: Home },
    { id: 'bazar', label: 'Bazar', icon: ShoppingCart },
    { id: 'meals', label: 'Meals', icon: Utensils },
    { id: 'members', label: 'Members', icon: Users },
    { id: 'settlement', label: 'Settlement', icon: Calculator },
    { id: 'manage', label: 'Manage', icon: Settings },
  ];

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 bg-[#FFFEFB]/95 backdrop-blur-md border-t border-[#DED5C8] shadow-sm"
      style={{ paddingBottom: 'max(8px, env(safe-area-inset-bottom))', paddingTop: '6px' }}
    >
      <div className="max-w-4xl mx-auto px-1 flex items-center justify-around">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              className={`min-h-[44px] min-w-[44px] flex flex-col items-center justify-center py-1 px-2 rounded-xl transition whitespace-nowrap ${
                isActive
                  ? 'text-[#166534] font-bold'
                  : 'text-[#6E6256] hover:text-[#1F1915] font-medium'
              }`}
            >
              <Icon className={`w-5 h-5 mb-0.5 ${isActive ? 'text-[#166534]' : 'text-[#6E6256]'}`} />
              <span className="text-[11px] leading-tight whitespace-nowrap">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
