import { Sparkles } from 'lucide-react';

interface HeaderProps {
  onSelectExplore: () => void;
  onFocusDistricts: () => void;
  onFocusFilters: () => void;
  onOpenAbout: () => void;
  onSurprisePick: () => void;
  hasCafes: boolean;
}

export function Header({
  onSelectExplore,
  onFocusDistricts,
  onFocusFilters,
  onOpenAbout,
  onSurprisePick,
  hasCafes,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 bg-[#FAF8F4]/95 backdrop-blur-sm border-b border-[#E6DFD3]">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        <a
          href="#explore"
          onClick={(e) => {
            e.preventDefault();
            onSelectExplore();
          }}
          className="font-display text-xl sm:text-[22px] font-semibold tracking-tight text-[#1C1917] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3E2723]"
        >
          Munich Café Guide
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#575049]"
        >
          <button
            type="button"
            onClick={onSelectExplore}
            className="hover:text-[#1C1917] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3E2723]"
          >
            Explore
          </button>
          <button
            type="button"
            onClick={onFocusDistricts}
            className="hover:text-[#1C1917] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3E2723]"
          >
            Stadtteile
          </button>
          <button
            type="button"
            onClick={onFocusFilters}
            className="hover:text-[#1C1917] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3E2723]"
          >
            Price &amp; Vibe
          </button>
          <button
            type="button"
            onClick={onOpenAbout}
            className="hover:text-[#1C1917] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3E2723]"
          >
            About
          </button>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onSurprisePick}
            disabled={!hasCafes}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium rounded-lg bg-[#3E2723] text-[#FAF8F4] hover:bg-[#2C1B18] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3E2723]"
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Pick a Café</span>
          </button>
        </div>
      </div>
    </header>
  );
}
