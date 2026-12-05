import { useEffect, useState } from 'react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coffee,
  ExternalLink,
  Globe,
  MapPin,
  Phone,
  Star,
  X,
} from 'lucide-react';
import type { CafePlace } from '../types/cafe.ts';
import {
  getPhotoDisplayUrl,
  getPriceDisplayInfo,
  normalizeExternalUrl,
  normalizeJsPlace,
} from '../utils/cafeFormatters.ts';

interface CafeDetailDrawerProps {
  cafe: CafePlace | null;
  onClose: () => void;
  onQuotaExceeded: () => void;
}

export function CafeDetailDrawer({
  cafe,
  onClose,
  onQuotaExceeded,
}: CafeDetailDrawerProps) {
  const placesLib = useMapsLibrary('places');
  const [detailedCafe, setDetailedCafe] = useState<CafePlace | null>(cafe);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [failedPhotoNames, setFailedPhotoNames] = useState<Record<string, boolean>>({});
  const [showAllHours, setShowAllHours] = useState(false);

  useEffect(() => {
    setDetailedCafe(cafe);
    setPhotoIndex(0);
    setFailedPhotoNames({});
    setShowAllHours(false);

    if (!cafe) return;

    let cancelled = false;
    setIsLoadingDetails(true);

    const loadDetails = async () => {
      try {
        if (placesLib) {
          const jsPlace = new placesLib.Place({ id: cafe.id });
          await jsPlace.fetchFields({
            fields: [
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
              'internationalPhoneNumber',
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
              'reviews',
            ],
          });

          if (!cancelled) {
            const normalized = normalizeJsPlace(jsPlace);
            if (normalized) {
              setDetailedCafe((prev) => ({
                ...(prev || cafe),
                ...normalized,
                photos: normalized.photos.length > 0 ? normalized.photos : (prev?.photos || cafe.photos),
              }));
            }
          }
          return;
        }

        const res = await fetch(`/api/places/${encodeURIComponent(cafe.id)}`);
        const body = (await res.json()) as {
          place?: CafePlace;
          quotaExceeded?: boolean;
          code?: string;
        };
        if (res.status === 429 || body.quotaExceeded || body.code === 'RESOURCE_EXHAUSTED') {
          onQuotaExceeded();
          return;
        }
        if (res.ok && body.place && !cancelled) {
          setDetailedCafe(body.place);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (
          msg.includes('RESOURCE_EXHAUSTED') ||
          msg.includes('OVER_QUERY_LIMIT') ||
          msg.includes('429')
        ) {
          onQuotaExceeded();
        }
      } finally {
        if (!cancelled) setIsLoadingDetails(false);
      }
    };

    void loadDetails();

    return () => {
      cancelled = true;
    };
  }, [cafe?.id, placesLib]);

  const activeCafe = detailedCafe || cafe;
  const photos = activeCafe?.photos || [];

  useEffect(() => {
    if (!activeCafe) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight' && photos.length > 1) {
        setPhotoIndex((prev) => (prev + 1) % photos.length);
      } else if (e.key === 'ArrowLeft' && photos.length > 1) {
        setPhotoIndex((prev) => (prev - 1 + photos.length) % photos.length);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeCafe, photos.length, onClose]);

  if (!activeCafe) return null;

  const currentPhoto = photos[photoIndex];
  const currentPhotoFailed = currentPhoto ? Boolean(failedPhotoNames[currentPhoto.name]) : false;
  const currentPhotoUrl = !currentPhotoFailed ? getPhotoDisplayUrl(currentPhoto, 'large') : null;
  const currentAttribution = currentPhoto?.authorAttributions?.[0];
  const currentAttributionUrl = normalizeExternalUrl(currentAttribution?.uri);

  const mapsUrl =
    normalizeExternalUrl(activeCafe.googleMapsUri) ||
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(activeCafe.name + ' ' + activeCafe.formattedAddress)}&query_place_id=${encodeURIComponent(activeCafe.id)}`;
  const websiteUrl = normalizeExternalUrl(activeCafe.websiteUri);
  const priceInfo = getPriceDisplayInfo(activeCafe.priceLevel, activeCafe.priceRange);

  const amenityItems: Array<{ label: string; enabled?: boolean }> = [
    { label: 'Outdoor seating', enabled: activeCafe.atmosphere.outdoorSeating },
    { label: 'Specialty coffee', enabled: activeCafe.atmosphere.servesCoffee },
    {
      label: 'Breakfast & brunch',
      enabled: activeCafe.atmosphere.servesBreakfast || activeCafe.atmosphere.servesBrunch,
    },
    { label: 'Pastries & dessert', enabled: activeCafe.atmosphere.servesDessert },
    { label: 'Dogs welcome', enabled: activeCafe.atmosphere.allowsDogs },
    { label: 'Good for groups', enabled: activeCafe.atmosphere.goodForGroups },
    { label: 'Dine-in seating', enabled: activeCafe.atmosphere.dineIn },
    { label: 'Takeout available', enabled: activeCafe.atmosphere.takeout },
  ].filter((item) => item.enabled === true);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cafe-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-2xl bg-[#FAF8F4] h-full overflow-y-auto editorial-scroll shadow-2xl border-l border-[#E6DFD3]">
        {/* Sticky Drawer Top Bar */}
        <div className="sticky top-0 z-20 bg-[#FAF8F4]/95 backdrop-blur-sm border-b border-[#E6DFD3] px-5 sm:px-7 py-4 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#6B655D] truncate">
              {activeCafe.primaryTypeLabel || 'Café'} · See the Vibe
            </p>
            <h2
              id="cafe-drawer-title"
              className="font-display text-lg sm:text-xl font-semibold text-[#1C1917] truncate"
            >
              {activeCafe.name}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close café details"
            className="w-10 h-10 rounded-lg border border-[#E2DACD] bg-white hover:bg-[#F1ECE3] flex items-center justify-center text-[#1C1917] transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 sm:p-7 space-y-7">
          {/* Photo Gallery / Carousel ("See the Vibe") */}
          <section aria-label="Café photo gallery" className="space-y-3">
            <div className="relative aspect-[16/10] w-full rounded-xl overflow-hidden bg-[#ECE5D9] border border-[#E6DFD3]">
              {currentPhoto && currentPhotoUrl ? (
                <img
                  src={currentPhotoUrl}
                  alt={`${activeCafe.name} interior and atmosphere (${photoIndex + 1} of ${photos.length})`}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setFailedPhotoNames((prev) => ({ ...prev, [currentPhoto.name]: true }))
                  }
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-[#787066] p-6 text-center">
                  <Coffee className="w-10 h-10 mb-2 opacity-60" aria-hidden="true" />
                  <p className="font-display text-base text-[#4A433C]">{activeCafe.name}</p>
                  <p className="text-xs text-[#787066] mt-1">No gallery photo available</p>
                </div>
              )}

              {photos.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => setPhotoIndex((prev) => (prev - 1 + photos.length) % photos.length)}
                    aria-label="Previous photo"
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-[#1C1917] shadow-md flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPhotoIndex((prev) => (prev + 1) % photos.length)}
                    aria-label="Next photo"
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-[#1C1917] shadow-md flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" aria-hidden="true" />
                  </button>
                  <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded-md bg-black/65 text-white text-xs font-medium tabular-nums">
                    {photoIndex + 1} / {photos.length}
                  </div>
                </>
              )}
            </div>

            {/* Mandatory Photo Attribution */}
            {currentPhoto && currentAttribution && (
              <p className="text-xs text-[#6B655D]">
                Photo by{' '}
                {currentAttributionUrl ? (
                  <a
                    href={currentAttributionUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline hover:text-[#1C1917]"
                  >
                    {currentAttribution.displayName}
                  </a>
                ) : (
                  <span>{currentAttribution.displayName}</span>
                )}
              </p>
            )}

            {/* Thumbnail Strip */}
            {photos.length > 1 && (
              <div className="flex items-center gap-2 overflow-x-auto pb-1 editorial-scroll">
                {photos.map((photo, idx) => {
                  const isCurrent = idx === photoIndex;
                  const thumbFailed = Boolean(failedPhotoNames[photo.name]);
                  const thumbUrl = !thumbFailed ? getPhotoDisplayUrl(photo, 'thumb') : null;
                  return (
                    <button
                      key={photo.name}
                      type="button"
                      onClick={() => setPhotoIndex(idx)}
                      aria-label={`View photo ${idx + 1}`}
                      className={`relative w-20 h-14 rounded-lg overflow-hidden shrink-0 border transition-all cursor-pointer ${
                        isCurrent
                          ? 'border-[#3E2723] ring-2 ring-[#3E2723]/30'
                          : 'border-[#E6DFD3] opacity-75 hover:opacity-100'
                      }`}
                    >
                      {thumbUrl ? (
                        <img
                          src={thumbUrl}
                          alt=""
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedPhotoNames((prev) => ({ ...prev, [photo.name]: true }))
                          }
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full bg-[#EDE7DD] flex items-center justify-center">
                          <Coffee className="w-4 h-4 text-[#787066]" aria-hidden="true" />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Summary Header & Key Stats */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-[#5C544D] tabular-nums">
              {typeof activeCafe.rating === 'number' && (
                <div className="inline-flex items-center gap-1.5 font-semibold text-[#1C1917]">
                  <Star className="w-4 h-4 fill-[#C28B37] text-[#C28B37]" aria-hidden="true" />
                  <span>{activeCafe.rating.toFixed(1)}</span>
                  {typeof activeCafe.userRatingCount === 'number' && (
                    <span className="font-normal text-[#6B655D]">
                      ({activeCafe.userRatingCount.toLocaleString()} reviews)
                    </span>
                  )}
                </div>
              )}
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-[#3E2723]">
                {priceInfo.symbol} ({priceInfo.label})
              </span>
              <span aria-hidden="true">·</span>
              {typeof activeCafe.openNow === 'boolean' && (
                <span className={`font-semibold ${activeCafe.openNow ? 'text-[#3F5E4D]' : 'text-[#8C3B2B]'}`}>
                  {activeCafe.openNow ? 'Open now' : 'Currently closed'}
                </span>
              )}
            </div>

            <p className="text-sm text-[#5C544D]">{priceInfo.typicalRange}</p>

            {activeCafe.editorialSummary && (
              <p className="text-[15px] leading-relaxed text-[#2F2A26]">
                {activeCafe.editorialSummary}
              </p>
            )}
          </section>

          {/* Address, Google Maps Link, Website & Phone */}
          <section className="bg-white rounded-xl border border-[#E6DFD3] p-5 space-y-4">
            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-[#3E2723] shrink-0 mt-1" aria-hidden="true" />
              <div className="space-y-1">
                <div className="text-xs font-medium text-[#6B655D]">Verified Munich Address</div>
                <p className="text-sm font-medium text-[#1C1917]">{activeCafe.formattedAddress}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-[#3E2723] text-[#FAF8F4] hover:bg-[#2C1B18] transition-colors"
              >
                <span>Open in Google Maps</span>
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
              </a>

              {websiteUrl && (
                <a
                  href={websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-[#FAF8F4] text-[#1C1917] border border-[#E2DACD] hover:bg-[#F1ECE3] transition-colors"
                >
                  <Globe className="w-4 h-4" aria-hidden="true" />
                  <span>Website</span>
                </a>
              )}

              {activeCafe.internationalPhoneNumber && (
                <a
                  href={`tel:${activeCafe.internationalPhoneNumber.replace(/\s+/g, '')}`}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-[#FAF8F4] text-[#1C1917] border border-[#E2DACD] hover:bg-[#F1ECE3] transition-colors tabular-nums"
                >
                  <Phone className="w-4 h-4" aria-hidden="true" />
                  <span>{activeCafe.internationalPhoneNumber}</span>
                </a>
              )}
            </div>
          </section>

          {/* Opening Hours */}
          {activeCafe.weekdayDescriptions && activeCafe.weekdayDescriptions.length > 0 && (
            <section className="bg-white rounded-xl border border-[#E6DFD3] p-5 space-y-3">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#3E2723]" aria-hidden="true" />
                  <h3 className="font-display text-base font-semibold text-[#1C1917]">
                    Opening Hours
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAllHours((v) => !v)}
                  className="text-xs font-medium text-[#3E2723] hover:underline cursor-pointer"
                >
                  {showAllHours ? 'Hide schedule' : 'Show all days'}
                </button>
              </div>

              <ul className="space-y-1.5 text-sm text-[#4B443E] tabular-nums">
                {(showAllHours
                  ? activeCafe.weekdayDescriptions
                  : activeCafe.weekdayDescriptions.slice(0, 2)
                ).map((line) => (
                  <li key={line} className="flex justify-between gap-4 py-0.5 border-b border-[#F5F1EA] last:border-b-0">
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Atmosphere & Amenities */}
          {amenityItems.length > 0 && (
            <section className="space-y-3">
              <h3 className="font-display text-base font-semibold text-[#1C1917]">
                Atmosphere &amp; Amenities
              </h3>
              <div className="grid grid-cols-2 gap-2.5">
                {amenityItems.map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center gap-2 text-sm text-[#3F3A35] bg-white border border-[#E6DFD3] rounded-lg px-3.5 py-2.5"
                  >
                    <Check className="w-4 h-4 text-[#3F5E4D] shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Recent Google Reviews */}
          <section className="space-y-3 pb-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-[#1C1917]">
                Google Reviews
              </h3>
              {isLoadingDetails && (
                <span className="text-xs text-[#787066]">Refreshing details...</span>
              )}
            </div>

            {activeCafe.reviews && activeCafe.reviews.length > 0 ? (
              <div className="space-y-3">
                {activeCafe.reviews.slice(0, 4).map((review, idx) => {
                  const reviewText =
                    typeof review.text === 'string' ? review.text : review.text?.text;
                  return (
                    <article
                      key={review.name || idx}
                      className="bg-white rounded-xl border border-[#E6DFD3] p-4 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-sm font-semibold text-[#1C1917]">
                          {review.authorAttribution?.displayName || 'Google Reviewer'}
                        </span>
                        <div className="flex items-center gap-2 text-xs text-[#6B655D] tabular-nums">
                          {typeof review.rating === 'number' && (
                            <span className="inline-flex items-center gap-0.5 font-semibold text-[#1C1917]">
                              <Star className="w-3 h-3 fill-[#C28B37] text-[#C28B37]" aria-hidden="true" />
                              {review.rating.toFixed(1)}
                            </span>
                          )}
                          {review.relativePublishTimeDescription && (
                            <span>{review.relativePublishTimeDescription}</span>
                          )}
                        </div>
                      </div>
                      {reviewText && (
                        <p className="text-sm text-[#4B443E] leading-relaxed">{reviewText}</p>
                      )}
                    </article>
                  );
                })}
              </div>
            ) : (
              !isLoadingDetails && (
                <p className="text-sm text-[#6B655D]">
                  Open this café on Google Maps to read visitor reviews.
                </p>
              )
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
