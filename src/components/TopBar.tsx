import React from 'react';
import {Camera, FolderOpen, Grid, Home, Layers, Sliders} from 'lucide-react';
import {NavTab} from '../types/studio';

interface TopBarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onTriggerImport: () => void;
}

const NAV_ITEMS: {id: NavTab; label: string; icon: React.ComponentType<{className?: string}>}[] = [
  {id: 'home', label: 'Home', icon: Home},
  {id: 'camera', label: 'Camera', icon: Camera},
  {id: 'editor', label: 'Editor', icon: Sliders},
  {id: 'presets', label: 'Presets', icon: Layers},
  {id: 'gallery', label: 'Gallery', icon: Grid},
];

export const TopBar: React.FC<TopBarProps> = ({activeTab, onSelectTab, onTriggerImport}) => {
  return (
    <>
      <header className="sticky top-0 z-40 h-14 border-b border-[#D6DDD7] bg-[#F4F5F2]/92 backdrop-blur-md dark:border-[#303D34] dark:bg-[#101713]/92">
        <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-8 px-4 md:px-6">
          {/* Zone 1: Single text wordmark */}
          <button
            type="button"
            onClick={() => onSelectTab('home')}
            className="text-base font-medium tracking-tight text-[#151D18] dark:text-[#F1F0E8] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#78947D]"
          >
            Silvergrain
          </button>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#78947D] ${
                    active
                      ? 'text-[#151D18] dark:text-[#F1F0E8]'
                      : 'text-[#5C6960] hover:text-[#151D18] dark:text-[#A7B2A8] dark:hover:text-[#F1F0E8]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute inset-x-0 -bottom-[17px] h-[2px] bg-[#536D5C] dark:bg-[#78947D]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action — muted sage green with dark readable text */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onTriggerImport}
              className="inline-flex items-center gap-2 rounded-lg bg-[#78947D] px-4 py-2 text-xs font-medium text-[#101713] transition-colors hover:bg-[#8BA590] active:bg-[#6A856F] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B7C5B4]"
            >
              <FolderOpen className="h-3.5 w-3.5" />
              Import Photo
            </button>
          </div>
        </div>
      </header>

      {/* Mobile thumb-zone bottom tab bar (< 15% viewport height) */}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 grid h-14 grid-cols-5 border-t border-[#D6DDD7] bg-[#F4F5F2]/95 backdrop-blur-md dark:border-[#303D34] dark:bg-[#101713]/95 md:hidden"
        aria-label="Mobile navigation"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                active
                  ? 'text-[#536D5C] dark:text-[#78947D]'
                  : 'text-[#68756C] dark:text-[#A7B2A8]'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span className="whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
};
