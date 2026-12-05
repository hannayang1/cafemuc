import { useEffect, useRef } from 'react';
import {
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  useAdvancedMarkerRef,
  useApiIsLoaded,
  useApiLoadingStatus,
  APILoadingStatus,
  useMap,
} from '@vis.gl/react-google-maps';
import { ArrowUpRight, Coffee, Star } from 'lucide-react';
import type { MunichDistrict } from '../data/districts.ts';
import type { CafePlace } from '../types/cafe.ts';
import { getPriceDisplayInfo } from '../utils/cafeFormatters.ts';

interface MunichMapPanelProps {
  district: MunichDistrict;
  cafes: CafePlace[];
  selectedCafeId: string | null;
  hoveredCafeId: string | null;
  infoWindowCafeId: string | null;
  onHoverCafe: (id: string | null) => void;
  onSelectMarker: (cafe: CafePlace) => void;
  onCloseInfoWindow: () => void;
  onOpenDetail: (cafe: CafePlace) => void;
}

function DistrictCameraController({
  district,
  focusedCafe,
}: {
  district: MunichDistrict;
  focusedCafe: CafePlace | null;
}) {
  const map = useMap();
  const prevDistrictIdRef = useRef<string>(district.id);

  useEffect(() => {
    if (!map) return;
    if (prevDistrictIdRef.current !== district.id) {
      prevDistrictIdRef.current = district.id;
      map.panTo(district.center);
      map.setZoom(district.zoom);
    }
  }, [map, district]);

  useEffect(() => {
    if (!map || !focusedCafe) return;
    map.panTo(focusedCafe.location);
    const currentZoom = map.getZoom();
    if (typeof currentZoom === 'number' && currentZoom < 14) {
      map.setZoom(15);
    }
  }, [map, focusedCafe]);

  return null;
}

function CafeMarkerItem({
  cafe,
  isHovered,
  isSelected,
  isInfoOpen,
  onHover,
  onClick,
  onCloseInfo,
  onOpenDetail,
}: {
  cafe: CafePlace;
  isHovered: boolean;
  isSelected: boolean;
  isInfoOpen: boolean;
  onHover: (id: string | null) => void;
  onClick: (cafe: CafePlace) => void;
  onCloseInfo: () => void;
  onOpenDetail: (cafe: CafePlace) => void;
}) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const active = isHovered || isSelected || isInfoOpen;
  const priceInfo = getPriceDisplayInfo(cafe.priceLevel, cafe.priceRange);

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={cafe.location}
        title={cafe.name}
        zIndex={isSelected || isInfoOpen ? 100 : isHovered ? 50 : 1}
        onClick={() => onClick(cafe)}
      >
        <button
          type="button"
          onMouseEnter={() => onHover(cafe.id)}
          onMouseLeave={() => onHover(null)}
          aria-label={`${cafe.name}${cafe.rating ? `, rated ${cafe.rating.toFixed(1)}` : ''}`}
          className={`flex items-center gap-1 px-2.5 py-1 rounded-full border text-xs font-semibold shadow-md transition-transform duration-150 cursor-pointer ${
            isSelected || isInfoOpen
              ? 'bg-[#3E2723] text-[#FAF8F4] border-[#261613] scale-110'
              : isHovered
                ? 'bg-[#3F5E4D] text-white border-[#2E4639] scale-110'
                : 'bg-white text-[#1C1917] border-[#D6CCC0] hover:border-[#3E2723]'
          }`}
        >
          <Coffee className="w-3 h-3 shrink-0" aria-hidden="true" />
          <span className="tabular-nums">
            {typeof cafe.rating === 'number' ? cafe.rating.toFixed(1) : priceInfo.symbol}
          </span>
        </button>
      </AdvancedMarker>

      {isInfoOpen && marker && (
        <InfoWindow anchor={marker} onCloseClick={onCloseInfo} maxWidth={280}>
          <div className="p-1 font-sans text-[#1C1917] max-w-[240px] space-y-1.5">
            <div className="font-display text-sm font-semibold leading-snug text-[#1C1917]">
              {cafe.name}
            </div>
            <div className="flex items-center gap-1.5 text-xs text-[#5C544D] tabular-nums">
              <span className="font-semibold text-[#3E2723]">{priceInfo.symbol}</span>
              {typeof cafe.rating === 'number' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-0.5 font-medium text-[#1C1917]">
                    <Star className="w-3 h-3 fill-[#C28B37] text-[#C28B37]" aria-hidden="true" />
                    {cafe.rating.toFixed(1)}
                  </span>
                </>
              )}
              {typeof cafe.openNow === 'boolean' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className={cafe.openNow ? 'text-[#3F5E4D] font-medium' : 'text-[#8C3B2B]'}>
                    {cafe.openNow ? 'Open' : 'Closed'}
                  </span>
                </>
              )}
            </div>
            <p className="text-xs text-[#6B655D] leading-snug">{cafe.shortFormattedAddress}</p>
            <button
              type="button"
              onClick={() => onOpenDetail(cafe)}
              className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#3E2723] hover:underline cursor-pointer"
            >
              <span>See vibe &amp; photos</span>
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

export function MunichMapPanel({
  district,
  cafes,
  selectedCafeId,
  hoveredCafeId,
  infoWindowCafeId,
  onHoverCafe,
  onSelectMarker,
  onCloseInfoWindow,
  onOpenDetail,
}: MunichMapPanelProps) {
  const isLoaded = useApiIsLoaded();
  const status = useApiLoadingStatus();

  const focusedCafe = cafes.find((c) => c.id === selectedCafeId) || null;

  if (status === APILoadingStatus.FAILED || status === APILoadingStatus.AUTH_FAILURE) {
    return (
      <div className="w-full h-full min-h-[420px] flex flex-col items-center justify-center bg-[#F1ECE3] text-center p-8">
        <Coffee className="w-9 h-9 text-[#787066] mb-3" aria-hidden="true" />
        <h3 className="font-display text-lg font-semibold text-[#1C1917]">
          Interactive map unavailable
        </h3>
        <p className="text-sm text-[#6B655D] max-w-sm mt-1.5">
          Google Maps could not initialize. Please verify your API key configuration or quota status.
        </p>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full min-h-[420px] bg-[#EDE7DD]">
      {!isLoaded && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#F1ECE3]/80">
          <div className="text-xs font-medium text-[#5C544D] tracking-wide">
            Loading Munich map...
          </div>
        </div>
      )}

      <GoogleMap
        mapId="DEMO_MAP_ID"
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        defaultCenter={district.center}
        defaultZoom={district.zoom}
        gestureHandling="greedy"
        mapTypeControl={false}
        streetViewControl={false}
        clickableIcons={false}
        style={{ width: '100%', height: '100%' }}
      >
        <DistrictCameraController district={district} focusedCafe={focusedCafe} />
        {cafes.map((cafe) => (
          <CafeMarkerItem
            key={cafe.id}
            cafe={cafe}
            isHovered={hoveredCafeId === cafe.id}
            isSelected={selectedCafeId === cafe.id}
            isInfoOpen={infoWindowCafeId === cafe.id}
            onHover={onHoverCafe}
            onClick={onSelectMarker}
            onCloseInfo={onCloseInfoWindow}
            onOpenDetail={onOpenDetail}
          />
        ))}
      </GoogleMap>
    </div>
  );
}
