import { BookOpen, Compass, Home, Moon, Radio, Search, Sun } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { ChannelInfo, RouteState } from '../types';

interface NavbarProps {
  route: RouteState;
  navigate: (r: RouteState) => void;
  dark: boolean;
  toggleTheme: () => void;
  channels: ChannelInfo[];
  selectedChannelId: string;
  onSelectChannel: (id: string) => void;
}

export function Navbar({
  route,
  navigate,
  dark,
  toggleTheme,
  channels,
  selectedChannelId,
  onSelectChannel,
}: NavbarProps) {
  const [searchInput, setSearchInput] = useState('');

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = searchInput.trim();
    if (q) {
      navigate({ view: 'search', query: q });
    }
  };

  const navItems: { id: RouteState['view']; label: string; icon: typeof Home; target: RouteState }[] = [
    { id: 'home', label: '首頁', icon: Home, target: { view: 'home' } },
    { id: 'bible', label: '聖經 66 卷', icon: BookOpen, target: { view: 'bible' } },
    { id: 'topics', label: '專題概論', icon: Compass, target: { view: 'topics' } },
    { id: 'channels', label: '頻道', icon: Radio, target: { view: 'channels' } },
  ];

  const isNavActive = (id: RouteState['view']) => {
    if (id === 'bible' && route.view === 'book') return true;
    return route.view === id;
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#EAE2D6] bg-[#FAF7F2]/90 backdrop-blur-md dark:border-[#342F2A] dark:bg-[#1B1917]/90">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Brand */}
        <button
          onClick={() => navigate({ view: 'home' })}
          className="flex items-center gap-2.5 text-left transition-opacity hover:opacity-85 cursor-pointer"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#B07D52] text-white shadow-sm">
            <Sun className="h-5 w-5" />
          </div>
          <div>
            <div className="font-serif-tc text-base font-bold tracking-wide text-[#2D2926] dark:text-[#F2ECE4] sm:text-lg">
              清晨恩言
            </div>
            <div className="hidden text-[11px] tracking-wider text-[#746B62] dark:text-[#A3988C] sm:block">
              聖經經卷影音導覽
            </div>
          </div>
        </button>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 md:flex">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isNavActive(item.id);
            return (
              <button
                key={item.id}
                onClick={() => navigate(item.target)}
                className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#F2E7D9] text-[#8E5E36] dark:bg-[#332A22] dark:text-[#DFB386]'
                    : 'text-[#625950] hover:bg-[#F3ECE2]/70 hover:text-[#2D2926] dark:text-[#B5AAA0] dark:hover:bg-[#2A2521] dark:hover:text-[#F2ECE4]'
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Search + Channel Filter + Theme */}
        <div className="flex items-center gap-2">
          <form onSubmit={handleSearch} className="relative hidden sm:block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#91867B]" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="搜尋書卷、章節或關鍵字…"
              className="w-44 rounded-full border border-[#E5DDD0] bg-white py-1.5 pl-9 pr-3 text-sm text-[#2D2926] placeholder-[#9B9085] outline-none transition-all focus:w-56 focus:border-[#B07D52] dark:border-[#3A342E] dark:bg-[#252220] dark:text-[#F2ECE4] dark:placeholder-[#837A70] lg:w-52 lg:focus:w-64"
            />
          </form>

          {channels.length > 1 && (
            <select
              value={selectedChannelId}
              onChange={(e) => onSelectChannel(e.target.value)}
              aria-label="篩選頻道"
              className="rounded-full border border-[#E5DDD0] bg-white px-3 py-1.5 text-xs font-medium text-[#4A433C] outline-none focus:border-[#B07D52] dark:border-[#3A342E] dark:bg-[#252220] dark:text-[#E5DDD4]"
            >
              <option value="all">全部頻道 ({channels.length})</option>
              {channels.map((ch) => (
                <option key={ch.id} value={ch.id}>
                  {ch.name}
                </option>
              ))}
            </select>
          )}

          <button
            onClick={toggleTheme}
            aria-label={dark ? '切換至日間模式' : '切換至夜間模式'}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E5DDD0] bg-white text-[#625950] transition-colors hover:border-[#B07D52] hover:text-[#B07D52] dark:border-[#3A342E] dark:bg-[#252220] dark:text-[#C9BEB2] cursor-pointer"
          >
            {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Bottom-style Subnav */}
      <div className="flex items-center justify-around border-t border-[#EAE2D6]/70 px-2 py-1.5 dark:border-[#342F2A]/70 md:hidden">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isNavActive(item.id);
          return (
            <button
              key={item.id}
              onClick={() => navigate(item.target)}
              className={`flex flex-1 flex-col items-center gap-0.5 rounded-lg py-1 text-[11px] font-medium ${
                active
                  ? 'text-[#96663F] dark:text-[#DFB386]'
                  : 'text-[#746B62] dark:text-[#9E9388]'
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </button>
          );
        })}
        <button
          onClick={() => navigate({ view: 'search', query: '' })}
          className={`flex flex-1 flex-col items-center gap-0.5 rounded-lg py-1 text-[11px] font-medium ${
            route.view === 'search'
              ? 'text-[#96663F] dark:text-[#DFB386]'
              : 'text-[#746B62] dark:text-[#9E9388]'
          }`}
        >
          <Search className="h-4 w-4" />
          搜尋
        </button>
      </div>
    </header>
  );
}
