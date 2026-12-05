import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { APIProvider, useMapsLibrary } from '@vis.gl/react-google-maps';
import { AlertCircle, Coffee, RefreshCw } from 'lucide-react';
import { AboutModal } from './components/AboutModal.tsx';
import { CafeCard, CafeCardSkeleton } from './components/CafeCard.tsx';
import { CafeDetailDrawer } from './components/CafeDetailDrawer.tsx';
import { FilterBar } from './components/FilterBar.tsx';
import { Header } from './components/Header.tsx';
import { MunichMapPanel } from './components/MunichMapPanel.tsx';
import { getDistrictById } from './data/districts.ts';
import type { CafePlace, CafesApiResponse, PriceTier, VibeFilters } from './types/cafe.ts';
import { normalizeJsPlace } from './utils/cafeFormatters.ts';

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();

const INITIAL_VIBE_FILTERS: VibeFilters = {
  outdoorSeating: false,
  servesBreakfast: false,
  allowsDogs: false,
};

const JS_PLACE_SEARCH_FIELDS = [
  'id',
  'displayName',
  'primaryTypeDisplayName',
  'formattedAddress',
  'location',
  'rating',
  'userRatingCount',
  'priceLevel',
  'priceRange',
  'regularOpeningHours',
  'currentOpeningHours',
  'photos',
  'googleMapsURI',
  'websiteURI',
  'editorialSummary',
  'businessStatus',
  'hasOutdoorSeating',
  'servesCoffee',
  'servesBreakfast',
  'servesBrunch',
  'servesDessert',
  'allowsDogs',
  'isGoodForGroups',
  'hasRestroom',
  'hasTakeout',
  'hasDineIn',
];

function mapJsPriceLevels(
  priceTier: PriceTier,
  placesLib: google.maps.PlacesLibrary
): google.maps.places.PriceLevelString[] | undefined {
  switch (priceTier) {
    case '1':
      return [placesLib.PriceLevel.INEXPENSIVE];
    case '2':
      return [placesLib.PriceLevel.MODERATE];
    case '3':
      return [placesLib.PriceLevel.EXPENSIVE, placesLib.PriceLevel.VERY_EXPENSIVE];
    default:
      return undefined;
  }
}

function MunichCafeWorkspace({
  hasApiKey,
  quotaExceeded,
  onQuotaExceeded,
}: {
  hasApiKey: boolean;
  quotaExceeded: boolean;
  onQuotaExceeded: () => void;
}) {
  const placesLib = useMapsLibrary('places');

  const [selectedDistrictId, setSelectedDistrictId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [debouncedSearch, setDebouncedSearch] = useState<string>('');
  const [priceTier, setPriceTier] = useState<PriceTier>('ALL');
  const [openNowOnly, setOpenNowOnly] = useState<boolean>(false);
  const [vibeFilters, setVibeFilters] = useState<VibeFilters>(INITIAL_VIBE_FILTERS);
  const [mobileView, setMobileView] = useState<'list' | 'map'>('list');

  const [cafes, setCafes] = useState<CafePlace[]>([]);
  const [nextPageToken, setNextPageToken] = useState<string | undefined>(undefined);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);

  const [hoveredCafeId, setHoveredCafeId] = useState<string | null>(null);
  const [selectedCafeId, setSelectedCafeId] = useState<string | null>(null);
  const [infoWindowCafeId, setInfoWindowCafeId] = useState<string | null>(null);
  const [drawerCafe, setDrawerCafe] = useState<CafePlace | null>(null);
  const [isAboutOpen, setIsAboutOpen] = useState<boolean>(false);

  const districtSectionRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const lastFetchedKeyRef = useRef<string | null>(null);
  const inFlightRef = useRef<{ key: string; promise: Promise<void> } | null>(null);
  const requestIdRef = useRef<number>(0);

  // Debounce search input (>= 350ms)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
    }, 350);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  const activeDistrict = useMemo(
    () => getDistrictById(selectedDistrictId),
    [selectedDistrictId]
  );

  const fetchCafes = useCallback(
    async (
      districtId: string,
      q: string,
      price: PriceTier,
      openNow: boolean,
      pageToken?: string
    ) => {
      // Wait for Google Maps Places JS SDK when an API key is configured
      if (hasApiKey && !placesLib) {
        return;
      }

      const sourceMode = placesLib ? 'js' : 'rest';
      const requestKey = `${sourceMode}|${districtId}|${q}|${price}|${openNow}|${pageToken || ''}`;
      if (!pageToken && lastFetchedKeyRef.current === requestKey) {
        return;
      }

      if (!pageToken && inFlightRef.current?.key === requestKey) {
        return inFlightRef.current.promise;
      }

      const requestId = ++requestIdRef.current;

      if (pageToken) {
        setIsLoadingMore(true);
      } else {
        setIsLoading(true);
        setErrorMsg(null);
        setErrorCode(null);
      }

      const district = getDistrictById(districtId);

      const run = (async () => {
        try {
          if (placesLib) {
            const textQuery = q
              ? district.id === 'all'
                ? `${q} cafe Munich`
                : `${q} cafe ${district.name} Munich`
              : district.searchQuery;

            const request: google.maps.places.SearchByTextRequest = {
              textQuery,
              fields: JS_PLACE_SEARCH_FIELDS,
              includedType: 'cafe',
              useStrictTypeFiltering: false,
              language: 'en',
              region: 'DE',
              maxResultCount: 20,
              locationBias: {
                center: district.center,
                radius: district.radiusMeters,
              },
              internalUsageAttributionIds: ['gmp_mcp_codeassist_v1_aistudio'],
            };

            if (openNow) {
              request.isOpenNow = true;
            }

            const jsPriceLevels = mapJsPriceLevels(price, placesLib);
            if (jsPriceLevels) {
              request.priceLevels = jsPriceLevels;
            }

            const { places: rawPlaces } = await placesLib.Place.searchByText(request);
            if (requestId !== requestIdRef.current) return;

            lastFetchedKeyRef.current = requestKey;
            const normalized = (rawPlaces || [])
              .map(normalizeJsPlace)
              .filter((p): p is CafePlace => p !== null && p.businessStatus !== 'CLOSED_PERMANENTLY');

            setCafes(normalized);
            setNextPageToken(undefined);
            setSelectedCafeId(null);
            setInfoWindowCafeId(null);
            return;
          }

          // Fallback to server proxy when Places JS library is unavailable
          const params = new URLSearchParams({
            district: districtId,
            price,
            openNow: String(openNow),
          });
          if (q) params.set('q', q);
          if (pageToken) params.set('pageToken', pageToken);

          const res = await fetch(`/api/cafes?${params.toString()}`);
          const payload = (await res.json()) as CafesApiResponse & {
            error?: string;
            code?: string;
            quotaExceeded?: boolean;
          };

          if (res.status === 429 || payload.quotaExceeded || payload.code === 'RESOURCE_EXHAUSTED') {
            onQuotaExceeded();
          }

          if (requestId !== requestIdRef.current) return;

          if (!res.ok) {
            if (!pageToken) {
              lastFetchedKeyRef.current = requestKey;
              setCafes([]);
              setNextPageToken(undefined);
            }
            setErrorMsg(payload.error || 'Unable to load Munich cafés right now.');
            setErrorCode(payload.code || null);
            return;
          }

          lastFetchedKeyRef.current = requestKey;
          const incoming = payload.places || [];

          if (pageToken) {
            setCafes((prev) => {
              const seen = new Set(prev.map((p) => p.id));
              const merged = [...prev];
              for (const item of incoming) {
                if (!seen.has(item.id)) {
                  merged.push(item);
                  seen.add(item.id);
                }
              }
              return merged;
            });
          } else {
            setCafes(incoming);
            setSelectedCafeId(null);
            setInfoWindowCafeId(null);
          }

          setNextPageToken(payload.nextPageToken);
        } catch (err) {
          if (requestId !== requestIdRef.current) return;
          const msg = err instanceof Error ? err.message : String(err);
          const lower = msg.toLowerCase();
          if (
            msg.includes('RESOURCE_EXHAUSTED') ||
            msg.includes('OVER_QUERY_LIMIT') ||
            msg.includes('429') ||
            lower.includes('quota')
          ) {
            onQuotaExceeded();
          }

          if (!pageToken) {
            lastFetchedKeyRef.current = requestKey;
            setCafes([]);
            setNextPageToken(undefined);
          }
          setErrorMsg(msg || 'Unable to load Munich cafés right now.');
          setErrorCode('PLACES_ERROR');
        } finally {
          if (inFlightRef.current?.key === requestKey) {
            inFlightRef.current = null;
          }
          if (requestId === requestIdRef.current) {
            setIsLoading(false);
            setIsLoadingMore(false);
          }
        }
      })();

      if (!pageToken) {
        inFlightRef.current = { key: requestKey, promise: run };
      }

      return run;
    },
    [hasApiKey, placesLib, onQuotaExceeded]
  );

  useEffect(() => {
    void fetchCafes(selectedDistrictId, debouncedSearch, priceTier, openNowOnly);
  }, [selectedDistrictId, debouncedSearch, priceTier, openNowOnly, fetchCafes]);

  const handleRetry = useCallback(() => {
    lastFetchedKeyRef.current = null;
    void fetchCafes(selectedDistrictId, debouncedSearch, priceTier, openNowOnly);
  }, [selectedDistrictId, debouncedSearch, priceTier, openNowOnly, fetchCafes]);

  const handleLoadMore = useCallback(() => {
    if (!nextPageToken || isLoadingMore) return;
    void fetchCafes(selectedDistrictId, debouncedSearch, priceTier, openNowOnly, nextPageToken);
  }, [nextPageToken, isLoadingMore, selectedDistrictId, debouncedSearch, priceTier, openNowOnly, fetchCafes]);

  const filteredCafes = useMemo(() => {
    return cafes.filter((cafe) => {
      if (vibeFilters.outdoorSeating && !cafe.atmosphere.outdoorSeating) return false;
      if (
        vibeFilters.servesBreakfast &&
        !cafe.atmosphere.servesBreakfast &&
        !cafe.atmosphere.servesBrunch
      ) {
        return false;
      }
      if (vibeFilters.allowsDogs && !cafe.atmosphere.allowsDogs) return false;
      return true;
    });
  }, [cafes, vibeFilters]);

  const hasActiveFilters = Boolean(
    selectedDistrictId !== 'all' ||
      searchQuery.trim() ||
      priceTier !== 'ALL' ||
      openNowOnly ||
      vibeFilters.outdoorSeating ||
      vibeFilters.servesBreakfast ||
      vibeFilters.allowsDogs
  );

  const handleResetFilters = useCallback(() => {
    setSelectedDistrictId('all');
    setSearchQuery('');
    setDebouncedSearch('');
    setPriceTier('ALL');
    setOpenNowOnly(false);
    setVibeFilters(INITIAL_VIBE_FILTERS);
  }, []);

  const handleToggleVibe = useCallback((key: keyof VibeFilters) => {
    setVibeFilters((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const handleSelectCafeCard = useCallback((cafe: CafePlace) => {
    setSelectedCafeId(cafe.id);
    setInfoWindowCafeId(cafe.id);
    setDrawerCafe(cafe);
  }, []);

  const handleSelectMarker = useCallback((cafe: CafePlace) => {
    setSelectedCafeId(cafe.id);
    setInfoWindowCafeId(cafe.id);
    const cardEl = document.getElementById(`cafe-card-${cafe.id}`);
    if (cardEl) {
      cardEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, []);

  const handleSurprisePick = useCallback(() => {
    if (filteredCafes.length === 0) return;
    const pool = filteredCafes.filter((c) => c.openNow !== false);
    const candidates = pool.length > 0 ? pool : filteredCafes;
    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    if (!chosen) return;
    setSelectedCafeId(chosen.id);
    setInfoWindowCafeId(chosen.id);
    setDrawerCafe(chosen);
  }, [filteredCafes]);

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden flex flex-col bg-[#FAF8F4] text-[#1C1917]">
      {quotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <Header
        onSelectExplore={() => setMobileView('list')}
        onFocusDistricts={() => {
          districtSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }}
        onFocusFilters={() => {
          searchInputRef.current?.focus();
        }}
        onOpenAbout={() => setIsAboutOpen(true)}
        onSurprisePick={handleSurprisePick}
        hasCafes={filteredCafes.length > 0}
      />

      <FilterBar
        selectedDistrictId={selectedDistrictId}
        onSelectDistrict={(id) => setSelectedDistrictId(id)}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        priceTier={priceTier}
        onPriceTierChange={setPriceTier}
        openNowOnly={openNowOnly}
        onToggleOpenNow={() => setOpenNowOnly((v) => !v)}
        vibeFilters={vibeFilters}
        onToggleVibe={handleToggleVibe}
        mobileView={mobileView}
        onMobileViewChange={setMobileView}
        onResetFilters={handleResetFilters}
        hasActiveFilters={hasActiveFilters}
        districtSectionRef={districtSectionRef}
        searchInputRef={searchInputRef}
      />

      <main
        id="explore"
        className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[minmax(460px,560px)_1fr] xl:grid-cols-[minmax(540px,640px)_1fr]"
      >
        {/* Left Pane: Scrollable Café Card Grid */}
        <section
          aria-label="Munich cafés list"
          className={`lg:h-full lg:overflow-y-auto editorial-scroll px-4 sm:px-6 lg:px-7 py-6 ${
            mobileView === 'map' ? 'hidden lg:block' : 'block'
          }`}
        >
          <div className="pb-5 mb-6 border-b border-[#E6DFD3]">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#1C1917] text-balance">
                {activeDistrict.name}
              </h1>
              {!isLoading && !errorMsg && (
                <span className="text-xs font-medium text-[#6B655D] tabular-nums">
                  {filteredCafes.length} {filteredCafes.length === 1 ? 'café' : 'cafés'} found
                </span>
              )}
            </div>
            <p className="text-sm text-[#5C544D] mt-1.5 leading-relaxed max-w-prose">
              {activeDistrict.description}
            </p>
          </div>

          {isLoading && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {Array.from({ length: 6 }).map((_, idx) => (
                <CafeCardSkeleton key={idx} />
              ))}
            </div>
          )}

          {!isLoading && errorMsg && (
            <div className="bg-white rounded-xl border border-[#E6DFD3] p-8 text-center space-y-3">
              <AlertCircle className="w-8 h-8 text-[#8C3B2B] mx-auto" aria-hidden="true" />
              <h2 className="font-display text-lg font-semibold text-[#1C1917]">
                {errorCode === 'MISSING_API_KEY'
                  ? 'Google Maps API Key Required'
                  : 'Could not load Munich cafés'}
              </h2>
              <p className="text-sm text-[#5C544D] max-w-md mx-auto leading-relaxed">
                {errorCode === 'MISSING_API_KEY'
                  ? 'Set VITE_GOOGLE_MAPS_API_KEY in your environment secrets with Places API (New) and Maps JavaScript API enabled to browse live cafés.'
                  : errorMsg}
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleRetry}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-[#3E2723] text-[#FAF8F4] hover:bg-[#2C1B18] transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" aria-hidden="true" />
                  <span>Try Again</span>
                </button>
              </div>
            </div>
          )}

          {!isLoading && !errorMsg && filteredCafes.length === 0 && (
            <div className="bg-white rounded-xl border border-[#E6DFD3] p-8 text-center space-y-3">
              <Coffee className="w-8 h-8 text-[#787066] mx-auto" aria-hidden="true" />
              <h2 className="font-display text-lg font-semibold text-[#1C1917]">
                No cafés match these filters
              </h2>
              <p className="text-sm text-[#5C544D] max-w-md mx-auto leading-relaxed">
                Try clearing your price tier, atmosphere toggles, or search terms to see more spots in{' '}
                {activeDistrict.name}.
              </p>
              {hasActiveFilters && (
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="px-4 py-2 text-sm font-medium rounded-lg bg-[#3E2723] text-[#FAF8F4] hover:bg-[#2C1B18] transition-colors cursor-pointer"
                  >
                    Clear All Filters
                  </button>
                </div>
              )}
            </div>
          )}

          {!isLoading && !errorMsg && filteredCafes.length > 0 && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {filteredCafes.map((cafe) => (
                  <CafeCard
                    key={cafe.id}
                    cafe={cafe}
                    isSelected={selectedCafeId === cafe.id}
                    isHovered={hoveredCafeId === cafe.id}
                    onHover={setHoveredCafeId}
                    onSelect={handleSelectCafeCard}
                  />
                ))}
              </div>

              {nextPageToken && (
                <div className="mt-6 flex justify-center">
                  <button
                    type="button"
                    onClick={handleLoadMore}
                    disabled={isLoadingMore}
                    className="px-5 py-2.5 text-sm font-medium rounded-lg bg-white border border-[#E2DACD] text-[#1C1917] hover:bg-[#F1ECE3] disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    {isLoadingMore ? 'Loading more cafés...' : 'Load More Cafés'}
                  </button>
                </div>
              )}

              <footer className="mt-8 pt-4 border-t border-[#E6DFD3] flex flex-wrap items-center justify-between gap-2 text-xs text-[#787066]">
                <span>Munich Café Guide · Live Google Places data</span>
                <button
                  type="button"
                  onClick={() => setIsAboutOpen(true)}
                  className="underline hover:text-[#1C1917] cursor-pointer"
                >
                  Terms &amp; Data Attribution
                </button>
              </footer>
            </>
          )}
        </section>

        {/* Right Pane: Interactive Google Map */}
        <section
          aria-label="Munich interactive café map"
          className={`border-t lg:border-t-0 lg:border-l border-[#E6DFD3] h-[calc(100vh-14.5rem)] min-h-[440px] lg:h-full ${
            mobileView === 'list' ? 'hidden lg:block' : 'block'
          }`}
        >
          {hasApiKey ? (
            <MunichMapPanel
              district={activeDistrict}
              cafes={filteredCafes}
              selectedCafeId={selectedCafeId}
              hoveredCafeId={hoveredCafeId}
              infoWindowCafeId={infoWindowCafeId}
              onHoverCafe={setHoveredCafeId}
              onSelectMarker={handleSelectMarker}
              onCloseInfoWindow={() => setInfoWindowCafeId(null)}
              onOpenDetail={(cafe) => setDrawerCafe(cafe)}
            />
          ) : (
            <div className="w-full h-full min-h-[420px] flex flex-col items-center justify-center bg-[#F1ECE3] text-center p-8">
              <Coffee className="w-9 h-9 text-[#787066] mb-3" aria-hidden="true" />
              <h2 className="font-display text-lg font-semibold text-[#1C1917]">
                Google Maps API Key Not Set
              </h2>
              <p className="text-sm text-[#6B655D] max-w-sm mt-1.5">
                Configure <code className="font-mono text-xs">VITE_GOOGLE_MAPS_API_KEY</code> to display the interactive Munich map and café pins.
              </p>
            </div>
          )}
        </section>
      </main>

      <CafeDetailDrawer
        cafe={drawerCafe}
        onClose={() => setDrawerCafe(null)}
        onQuotaExceeded={onQuotaExceeded}
      />

      <AboutModal isOpen={isAboutOpen} onClose={() => setIsAboutOpen(false)} />
    </div>
  );
}

export default function App() {
  const [quotaExceeded, setQuotaExceeded] = useState<boolean>(false);

  useEffect(() => {
    const handleQuotaEvent = () => {
      setQuotaExceeded(true);
    };
    window.addEventListener('gmp-quota-exceeded', handleQuotaEvent);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuotaEvent);
  }, []);

  const handleQuotaExceeded = useCallback(() => {
    setQuotaExceeded(true);
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }, []);

  if (!MAPS_API_KEY) {
    return (
      <MunichCafeWorkspace
        hasApiKey={false}
        quotaExceeded={quotaExceeded}
        onQuotaExceeded={handleQuotaExceeded}
      />
    );
  }

  return (
    <APIProvider apiKey={MAPS_API_KEY} libraries={['marker', 'places']} language="en" region="DE">
      <MunichCafeWorkspace
        hasApiKey={true}
        quotaExceeded={quotaExceeded}
        onQuotaExceeded={handleQuotaExceeded}
      />
    </APIProvider>
  );
}
