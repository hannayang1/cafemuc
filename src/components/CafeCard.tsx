import { useState } from 'react';
import { Coffee, MapPin, Star } from 'lucide-react';
import type { CafePlace } from '../types/cafe.ts';
import {
  getAtmosphereHighlights,
  getPhotoDisplayUrl,
  getPriceDisplayInfo,
  normalizeExternalUrl,
} from '../utils/cafeFormatters.ts';

interface CafeCardProps {
  cafe: CafePlace;
  isSelected: boolean;
  isHovered: boolean;
  onHover: (id: string | null) => void;
  onSelect: (cafe: CafePlace) => void;
}

export function CafeCard({
  cafe,
  isSelected,
  isHovered,
  onHover,
  onSelect,
}: CafeCardProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const heroPhoto = cafe.photos[0];
  const photoUrl = !imageFailed ? getPhotoDisplayUrl(heroPhoto, 'card') : null;
  const attribution = heroPhoto?.authorAttributions?.[0];
  const attributionHref = normalizeExternalUrl(attribution?.uri);
  const priceInfo = getPriceDisplayInfo(cafe.priceLevel, cafe.priceRange);
  const atmosphereList = getAtmosphereHighlights(cafe);

  return (
    <article
      id={`cafe-card-${cafe.id}`}
      onMouseEnter={() => onHover(cafe.id)}
      onMouseLeave={() => onHover(null)}
      className={`group bg-white rounded-xl overflow-hidden border transition-all duration-150 ${
        isSelected
          ? 'border-[#3E2723] ring-1 ring-[#3E2723]'
          : isHovered
            ? 'border-[#B8AB99] shadow-md'
            : 'border-[#E6DFD3] hover:border-[#CBBFA8] hover:shadow-sm'
      }`}
    >
      <button
        type="button"
        onClick={() => onSelect(cafe)}
        className="w-full text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3E2723]"
      >
        {/* 4:3 Photo Preview with graceful CSS fallback */}
        <div className="relative aspect-[4/3] w-full bg-[#EFE9DF] overflow-hidden">
          {photoUrl ? (
            <img
              src={photoUrl}
              alt={`${cafe.name} in Munich`}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setImageFailed(true)}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#F1ECE3] to-[#E5DDD0] text-[#7A6F64] px-4 text-center">
              <Coffee className="w-8 h-8 mb-2 opacity-70" aria-hidden="true" />
              <span className="font-display text-sm font-medium text-[#4A433C] line-clamp-1">
                {cafe.name}
              </span>
            </div>
          )}

          {/* Subtle bottom contrast scrim when photo has attribution or photo count */}
          {photoUrl && (cafe.photos.length > 1 || attribution) && (
            <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/65 via-black/25 to-transparent pointer-events-none" />
          )}

          {photoUrl && cafe.photos.length > 1 && (
            <span className="absolute bottom-2.5 right-3 text-[11px] font-medium text-white/95 tabular-nums tracking-wide drop-shadow-sm">
              {cafe.photos.length} photos
            </span>
          )}

          {photoUrl && attribution && (
            <span className="absolute bottom-2.5 left-3 text-[11px] text-white/90 truncate max-w-[65%] drop-shadow-sm">
              Photo: {attribution.displayName}
            </span>
          )}
        </div>

        {/* Editorial Card Content (Zero-Pill Unboxed Metadata) */}
        <div className="p-4 space-y-2">
          <div className="flex items-start justify-between gap-3">
            <h3 className="font-display text-lg font-semibold leading-snug text-[#1C1917] group-hover:text-[#3E2723] transition-colors line-clamp-1">
              {cafe.name}
            </h3>
            {typeof cafe.rating === 'number' && (
              <div className="flex items-center gap-1 shrink-0 pt-0.5 text-sm font-semibold text-[#1C1917] tabular-nums">
                <Star className="w-3.5 h-3.5 fill-[#C28B37] text-[#C28B37]" aria-hidden="true" />
                <span>{cafe.rating.toFixed(1)}</span>
                {typeof cafe.userRatingCount === 'number' && (
                  <span className="text-xs font-normal text-[#787066]">
                    ({cafe.userRatingCount.toLocaleString()})
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Unboxed Price + Open Status + Category */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#5C544D] tabular-nums">
            <span className="font-semibold text-[#3E2723]">{priceInfo.symbol}</span>
            <span aria-hidden="true">·</span>
            {typeof cafe.openNow === 'boolean' ? (
              <span className={`font-medium ${cafe.openNow ? 'text-[#3F5E4D]' : 'text-[#8C3B2B]'}`}>
                {cafe.openNow ? 'Open now' : 'Closed'}
              </span>
            ) : (
              <span>Hours unlisted</span>
            )}
            <span aria-hidden="true">·</span>
            <span className="truncate">{cafe.primaryTypeLabel || 'Café'}</span>
          </div>

          {/* Street Address */}
          <p className="flex items-start gap-1.5 text-xs text-[#6B655D] leading-relaxed">
            <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#8A8075]" aria-hidden="true" />
            <span className="line-clamp-1">{cafe.shortFormattedAddress}</span>
          </p>

          {/* Editorial / Atmosphere Line */}
          {(cafe.editorialSummary || atmosphereList.length > 0) && (
            <p className="pt-1.5 border-t border-[#F1ECE3] text-xs text-[#6B655D] line-clamp-1">
              {atmosphereList.length > 0 ? atmosphereList.slice(0, 3).join(' · ') : cafe.editorialSummary}
            </p>
          )}
        </div>
      </button>

      {/* External attribution link if needed without nested button */}
      {photoUrl && attribution && attributionHref && (
        <div className="sr-only">
          <a href={attributionHref} target="_blank" rel="noopener noreferrer">
            Photo credit: {attribution.displayName}
          </a>
        </div>
      )}
    </article>
  );
}

export function CafeCardSkeleton() {
  return (
    <div className="bg-white rounded-xl overflow-hidden border border-[#E6DFD3] animate-pulse">
      <div className="aspect-[4/3] w-full bg-[#EFE9DF]" />
      <div className="p-4 space-y-3">
        <div className="flex items-center justify-between gap-4">
          <div className="h-5 bg-[#EAE3D7] rounded w-2/3" />
          <div className="h-4 bg-[#EAE3D7] rounded w-12" />
        </div>
        <div className="h-3.5 bg-[#F1ECE3] rounded w-1/2" />
        <div className="h-3.5 bg-[#F1ECE3] rounded w-3/4" />
      </div>
    </div>
  );
}
