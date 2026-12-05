import type { RefObject } from 'react';
import { Clock, List, Map as MapIcon, Search, Sun, Coffee, Dog, X } from 'lucide-react';
import { MUNICH_DISTRICTS } from '../data/districts.ts';
import type { PriceTier, VibeFilters } from '../types/cafe.ts';

interface FilterBarProps {
  selectedDistrictId: string;
  onSelectDistrict: (id: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  priceTier: PriceTier;
  onPriceTierChange: (tier: PriceTier) => void;
  openNowOnly: boolean;
  onToggleOpenNow: () => void;
  vibeFilters: VibeFilters;
  onToggleVibe: (key: keyof VibeFilters) => void;
  mobileView: 'list' | 'map';
  onMobileViewChange: (view: 'list' | 'map') => void;
  onResetFilters: () => void;
  hasActiveFilters: boolean;
  districtSectionRef: RefObject<HTMLDivElement | null>;
  searchInputRef: RefObject<HTMLInputElement | null>;
}

const PRICE_OPTIONS: Array<{ value: PriceTier; label: string; title: string }> = [
  { value: 'ALL', label: 'All €', title: 'All price tiers' },
  { value: '1', label: '€', title: 'Inexpensive (around €4–€9)' },
  { value: '2', label: '€€', title: 'Moderate (around €9–€18)' },
  { value: '3', label: '€€€', title: 'Upscale (€18+)' },
];

export function FilterBar({
  selectedDistrictId,
  onSelectDistrict,
  searchQuery,
  onSearchChange,
  priceTier,
  onPriceTierChange,
  openNowOnly,
  onToggleOpenNow,
  vibeFilters,
  onToggleVibe,
  mobileView,
  onMobileViewChange,
  onResetFilters,
  hasActiveFilters,
  districtSectionRef,
  searchInputRef,
}: FilterBarProps) {
  return (
    <section
      aria-label="District and café filters"
      className="bg-[#FAF8F4] border-b border-[#E6DFD3]"
    >
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-3 space-y-3">
        {/* Munich Stadtteil Selector */}
        <div
          ref={districtSectionRef}
          className="flex items-center gap-1.5 overflow-x-auto pb-1 editorial-scroll"
          role="tablist"
          aria-label="Munich Stadtteile"
        >
          {MUNICH_DISTRICTS.map((district) => {
            const isActive = district.id === selectedDistrictId;
            return (
              <button
                key={district.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onSelectDistrict(district.id)}
                className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3E2723] ${
                  isActive
                    ? 'bg-[#3E2723] text-[#FAF8F4]'
                    : 'bg-[#F1ECE3]/80 text-[#4B443E] hover:bg-[#E8E0D4] hover:text-[#1C1917]'
                }`}
              >
                {district.name}
              </button>
            );
          })}
        </div>

        {/* Search, Price Tiers, Atmosphere & Mobile View Switcher */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Search input */}
          <div className="relative flex-1 min-w-[210px] sm:max-w-xs">
            <Search
              className="w-4 h-4 text-[#787066] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search café or street..."
              aria-label="Search café name or street"
              className="w-full h-10 pl-9 pr-8 text-sm bg-white border border-[#E2DACD] rounded-lg text-[#1C1917] placeholder:text-[#8C8378] focus:outline-none focus:border-[#3E2723] transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#787066] hover:text-[#1C1917] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Price Tier Segmented Control */}
          <div
            className="inline-flex items-center p-1 bg-[#F1ECE3] rounded-lg border border-[#E6DFD3]"
            role="group"
            aria-label="Price range filter"
          >
            {PRICE_OPTIONS.map((opt) => {
              const active = priceTier === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  title={opt.title}
                  aria-pressed={active}
                  onClick={() => onPriceTierChange(opt.value)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-[#1C1917] shadow-xs'
                      : 'text-[#5C544D] hover:text-[#1C1917]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Open Now Toggle */}
          <button
            type="button"
            aria-pressed={openNowOnly}
            onClick={onToggleOpenNow}
            className={`inline-flex items-center gap-1.5 h-10 px-3.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              openNowOnly
                ? 'bg-[#3F5E4D] text-white border-[#3F5E4D]'
                : 'bg-white text-[#4B443E] border-[#E2DACD] hover:border-[#C9BFAF]'
            }`}
          >
            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Open Now</span>
          </button>

          {/* Vibe Quick Filters */}
          <button
            type="button"
            aria-pressed={vibeFilters.outdoorSeating}
            onClick={() => onToggleVibe('outdoorSeating')}
            className={`inline-flex items-center gap-1.5 h-10 px-3 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              vibeFilters.outdoorSeating
                ? 'bg-[#3E2723] text-[#FAF8F4] border-[#3E2723]'
                : 'bg-white text-[#4B443E] border-[#E2DACD] hover:border-[#C9BFAF]'
            }`}
          >
            <Sun className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Outdoor Terrace</span>
          </button>

          <button
            type="button"
            aria-pressed={vibeFilters.servesBreakfast}
            onClick={() => onToggleVibe('servesBreakfast')}
            className={`inline-flex items-center gap-1.5 h-10 px-3 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              vibeFilters.servesBreakfast
                ? 'bg-[#3E2723] text-[#FAF8F4] border-[#3E2723]'
                : 'bg-white text-[#4B443E] border-[#E2DACD] hover:border-[#C9BFAF]'
            }`}
          >
            <Coffee className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Breakfast &amp; Brunch</span>
          </button>

          <button
            type="button"
            aria-pressed={vibeFilters.allowsDogs}
            onClick={() => onToggleVibe('allowsDogs')}
            className={`hidden sm:inline-flex items-center gap-1.5 h-10 px-3 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              vibeFilters.allowsDogs
                ? 'bg-[#3E2723] text-[#FAF8F4] border-[#3E2723]'
                : 'bg-white text-[#4B443E] border-[#E2DACD] hover:border-[#C9BFAF]'
            }`}
          >
            <Dog className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Dog Friendly</span>
          </button>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="text-xs font-medium text-[#6B655D] hover:text-[#1C1917] underline underline-offset-4 px-2 py-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Reset
            </button>
          )}

          {/* Mobile List / Map View Switcher */}
          <div className="lg:hidden ml-auto inline-flex items-center p-1 bg-[#F1ECE3] rounded-lg border border-[#E6DFD3]">
            <button
              type="button"
              onClick={() => onMobileViewChange('list')}
              aria-pressed={mobileView === 'list'}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                mobileView === 'list' ? 'bg-white text-[#1C1917] shadow-xs' : 'text-[#5C544D]'
              }`}
            >
              <List className="w-3.5 h-3.5" aria-hidden="true" />
              <span>List</span>
            </button>
            <button
              type="button"
              onClick={() => onMobileViewChange('map')}
              aria-pressed={mobileView === 'map'}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                mobileView === 'map' ? 'bg-white text-[#1C1917] shadow-xs' : 'text-[#5C544D]'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Map</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
