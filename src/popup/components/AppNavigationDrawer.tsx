import React from 'react';
import {
  Drawer,
  DrawerContent,
  DrawerTrigger,
  DrawerClose,
} from '@/components/ui/drawer';
import { Badge } from '@/components/ui/badge';
import {
  Menu,
  Sparkles,
  Briefcase,
  User,
  Settings as SettingsIcon,
  ChevronRight,
  Zap,
} from 'lucide-react';
import logoUrl from '@/assets/icons/logo.png';

export type AppNavView = 'main' | 'jobs' | 'candidate' | 'settings' | 'about';

interface AppNavigationDrawerProps {
  activeView: AppNavView;
  onSelectView: (view: AppNavView) => void;
  cachedJobCount: number;
}

export const AppNavigationDrawer: React.FC<AppNavigationDrawerProps> = ({
  activeView,
  onSelectView,
  cachedJobCount,
}) => {
  const [open, setOpen] = React.useState(false);

  const navItems = [
    {
      id: 'main' as AppNavView,
      label: 'Job Analyzer',
      desc: 'Active JD extraction',
      icon: Sparkles,
      badge: null,
    },
    {
      id: 'jobs' as AppNavView,
      label: 'Cached Jobs',
      desc: 'History & session memory',
      icon: Briefcase,
      badge: cachedJobCount > 0 ? `${cachedJobCount}` : null,
    },
    {
      id: 'candidate' as AppNavView,
      label: 'Candidate Profile',
      desc: 'Resume & skill inventory',
      icon: User,
      badge: null,
    },
    {
      id: 'settings' as AppNavView,
      label: 'Settings',
      desc: 'Ollama model & memory',
      icon: SettingsIcon,
      badge: null,
    },
    {
      id: 'about' as AppNavView,
      label: 'About',
      desc: 'Author & local-first AI',
      icon: Zap,
      badge: null,
    },
  ];

  const handleSelect = (view: AppNavView) => {
    onSelectView(view);
    setOpen(false);
  };

  return (
    <Drawer open={open} onOpenChange={setOpen} swipeDirection="right">
      <DrawerTrigger
        className="h-7 w-7 inline-flex items-center justify-center rounded-md text-slate-700 hover:text-black hover:bg-slate-100 transition-colors cursor-pointer"
      >
        <Menu className="h-4 w-4" />
      </DrawerTrigger>

      <DrawerContent className="h-full w-[260px] ml-auto p-0 bg-white border-l border-slate-200 flex flex-col focus:outline-none shadow-xl">
        {/* Top Header Bar: perfectly left-aligned brand + right-aligned close icon */}
        <div className="w-full px-3.5 py-2.5 border-b border-slate-100 flex flex-row items-center justify-between bg-white shrink-0">
          <div className="flex flex-row items-center gap-2 text-left">
            <img
              src={logoUrl}
              alt="JobCopilot Logo"
              className="h-6 w-6 rounded-md object-cover shrink-0 shadow-2xs"
            />
            <div className="flex flex-col text-left">
              <span className="text-xs font-bold text-black leading-tight tracking-tight">
                Menu
              </span>
              <span className="text-[9.5px] text-slate-400 leading-none font-medium mt-0.5">
                JobCopilot
              </span>
            </div>
          </div>

          <DrawerClose className="h-6 w-6 rounded-md flex items-center justify-center text-slate-400 hover:text-black hover:bg-slate-100 transition-colors text-xs font-bold cursor-pointer shrink-0">
            ✕
          </DrawerClose>
        </div>

        {/* Menu list */}
        <div className="flex-1 p-2 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;

            return (
              <button
                key={item.id}
                onClick={() => handleSelect(item.id)}
                className={`w-full flex items-center justify-between p-2 rounded-lg text-left transition-all cursor-pointer ${
                  isActive
                    ? 'bg-slate-900 text-white font-medium shadow-xs'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-black'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? 'text-white' : 'text-slate-500'
                    }`}
                  />
                  <div className="min-w-0">
                    <p
                      className={`text-xs leading-none truncate ${
                        isActive ? 'font-bold text-white' : 'font-medium text-slate-800'
                      }`}
                    >
                      {item.label}
                    </p>
                    <p
                      className={`text-[9.5px] mt-0.5 leading-none truncate ${
                        isActive ? 'text-slate-300' : 'text-slate-400'
                      }`}
                    >
                      {item.desc}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {item.badge && (
                    <Badge
                      variant="secondary"
                      className={`h-4 px-1 text-[9px] font-semibold ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {item.badge}
                    </Badge>
                  )}
                  <ChevronRight
                    className={`h-3 w-3 ${
                      isActive ? 'text-slate-400' : 'text-slate-300'
                    }`}
                  />
                </div>
              </button>
            );
          })}
        </div>

        {/* Drawer Footer - Author & Authenticity */}
        <div className="p-3 border-t border-slate-100 bg-slate-50/70 flex flex-col gap-1.5 shrink-0">
          <div className="flex items-center justify-between text-[10px]">
            <div className="flex items-center gap-1.5">
              <div className="h-5 w-5 rounded-full bg-black text-white flex items-center justify-center font-bold text-[9px]">
                RT
              </div>
              <div className="flex flex-col">
                <span className="font-semibold text-slate-800 text-[10.5px] leading-tight">
                  Rishabh Tiwari
                </span>
                <span className="text-[9px] text-slate-400 leading-tight">
                  rishabh.tiwari0504@gmail.com
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1 font-semibold text-slate-500 bg-white px-1.5 py-0.5 rounded border border-slate-200 text-[9px]">
              <Zap className="h-2.5 w-2.5 text-amber-500 fill-amber-500" />
              <span>v0.1.0</span>
            </div>
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  );
};
