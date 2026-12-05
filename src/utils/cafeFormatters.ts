import type {
  CafePhoto,
  CafePlace,
  CafeReview,
  GooglePriceLevel,
  PlacePriceRange,
} from '../types/cafe.ts';

export interface PriceDisplayInfo {
  symbol: string;
  label: string;
  typicalRange: string;
  tierNumber: 1 | 2 | 3 | null;
}

export function formatPlacePriceRange(priceRange?: PlacePriceRange | null): string | null {
  if (!priceRange) return null;
  const start = priceRange.startPrice?.units;
  const end = priceRange.endPrice?.units;
  const currency = priceRange.startPrice?.currencyCode || priceRange.endPrice?.currencyCode || 'EUR';
  const symbol = currency === 'EUR' ? '€' : `${currency} `;

  if (start !== undefined && start !== null && end !== undefined && end !== null) {
    return `${symbol}${start}–${end} per person`;
  }
  if (start !== undefined && start !== null) {
    return `From ${symbol}${start}`;
  }
  if (end !== undefined && end !== null) {
    return `Up to ${symbol}${end}`;
  }
  return null;
}

export function getPriceDisplayInfo(
  priceLevel?: GooglePriceLevel | null,
  priceRange?: PlacePriceRange | null
): PriceDisplayInfo {
  const realRange = formatPlacePriceRange(priceRange);

  switch (priceLevel) {
    case 'PRICE_LEVEL_FREE':
    case 'FREE':
    case 'PRICE_LEVEL_INEXPENSIVE':
    case 'INEXPENSIVE':
      return {
        symbol: '€',
        label: 'Inexpensive',
        typicalRange: realRange || 'Typical coffee & pastry €4–€9',
        tierNumber: 1,
      };
    case 'PRICE_LEVEL_MODERATE':
    case 'MODERATE':
      return {
        symbol: '€€',
        label: 'Moderate',
        typicalRange: realRange || 'Typical coffee & pastry €9–€18',
        tierNumber: 2,
      };
    case 'PRICE_LEVEL_EXPENSIVE':
    case 'EXPENSIVE':
    case 'PRICE_LEVEL_VERY_EXPENSIVE':
    case 'VERY_EXPENSIVE':
      return {
        symbol: '€€€',
        label: 'Upscale',
        typicalRange: realRange || 'Typical coffee & brunch €18+',
        tierNumber: 3,
      };
    default:
      return {
        symbol: '€·?',
        label: 'Price unlisted',
        typicalRange: realRange || 'Price tier not listed on Google Maps',
        tierNumber: null,
      };
  }
}

export function buildPlacePhotoUrl(photoName: string, maxWidthPx = 800): string {
  const params = new URLSearchParams({
    name: photoName,
    maxWidthPx: String(maxWidthPx),
  });
  return `/api/place-photo?${params.toString()}`;
}

export function getPhotoDisplayUrl(
  photo: CafePhoto | undefined,
  variant: 'card' | 'large' | 'thumb'
): string | null {
  if (!photo) return null;
  if (variant === 'card' && photo.cardUrl) return photo.cardUrl;
  if (variant === 'large' && photo.largeUrl) return photo.largeUrl;
  if (variant === 'thumb' && photo.thumbUrl) return photo.thumbUrl;
  if (photo.cardUrl) return photo.cardUrl;
  if (photo.name && photo.name.startsWith('places/')) {
    const width = variant === 'large' ? 1200 : variant === 'thumb' ? 240 : 720;
    return buildPlacePhotoUrl(photo.name, width);
  }
  return null;
}

export function isSafeExternalUrl(rawUrl?: string | null): rawUrl is string {
  if (!rawUrl) return false;
  try {
    const normalized = rawUrl.startsWith('//') ? `https:${rawUrl}` : rawUrl;
    const parsed = new URL(normalized);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function normalizeExternalUrl(rawUrl?: string | null): string | undefined {
  if (!rawUrl) return undefined;
  const candidate = rawUrl.startsWith('//') ? `https:${rawUrl}` : rawUrl;
  return isSafeExternalUrl(candidate) ? candidate : undefined;
}

export function getAtmosphereHighlights(cafe: CafePlace): string[] {
  const items: string[] = [];
  if (cafe.atmosphere.outdoorSeating) items.push('Outdoor seating');
  if (cafe.atmosphere.servesBreakfast || cafe.atmosphere.servesBrunch) {
    items.push(cafe.atmosphere.servesBrunch ? 'Brunch & breakfast' : 'Breakfast');
  }
  if (cafe.atmosphere.servesDessert) items.push('Pastries & cake');
  if (cafe.atmosphere.allowsDogs) items.push('Dogs welcome');
  if (cafe.atmosphere.goodForGroups) items.push('Group tables');
  return items;
}

export function computeIsOpenNowInMunich(
  openingHours?: google.maps.places.OpeningHours | null
): boolean | undefined {
  if (!openingHours || !openingHours.periods || openingHours.periods.length === 0) {
    return undefined;
  }

  const periods = openingHours.periods;
  // 24/7 check: single period opening Sunday 00:00 with no close
  if (
    periods.length === 1 &&
    periods[0].open.day === 0 &&
    periods[0].open.hour === 0 &&
    periods[0].open.minute === 0 &&
    !periods[0].close
  ) {
    return true;
  }

  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Europe/Berlin',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(now);

  const weekdayMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };

  const weekdayPart = parts.find((p) => p.type === 'weekday')?.value || 'Mon';
  const hourPart = Number(parts.find((p) => p.type === 'hour')?.value || '0') % 24;
  const minutePart = Number(parts.find((p) => p.type === 'minute')?.value || '0');
  const currentDay = weekdayMap[weekdayPart] ?? 1;
  const currentWeekMinutes = currentDay * 1440 + hourPart * 60 + minutePart;

  for (const period of periods) {
    const openMin = period.open.day * 1440 + period.open.hour * 60 + period.open.minute;
    if (!period.close) {
      if (currentWeekMinutes >= openMin) return true;
      continue;
    }
    const closeMin = period.close.day * 1440 + period.close.hour * 60 + period.close.minute;
    if (closeMin > openMin) {
      if (currentWeekMinutes >= openMin && currentWeekMinutes < closeMin) {
        return true;
      }
    } else {
      // Wraps past Saturday midnight into Sunday
      if (currentWeekMinutes >= openMin || currentWeekMinutes < closeMin) {
        return true;
      }
    }
  }

  return false;
}

export function shortenMunichAddress(formattedAddress: string): string {
  return formattedAddress
    .replace(/,\s*Germany$/i, '')
    .replace(/,\s*Deutschland$/i, '')
    .replace(/\b8\d{4}\s+München\b/i, 'München')
    .trim();
}

export function normalizeJsPlace(place: google.maps.places.Place): CafePlace | null {
  const loc = place.location;
  if (!place.id || !loc) return null;

  const lat = typeof loc.lat === 'function' ? loc.lat() : Number(loc.lat);
  const lng = typeof loc.lng === 'function' ? loc.lng() : Number(loc.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

  const photos: CafePhoto[] = (place.photos || []).slice(0, 10).map((photo, index) => ({
    name: `${place.id}-photo-${index}`,
    cardUrl: photo.getURI({ maxWidth: 720 }),
    largeUrl: photo.getURI({ maxWidth: 1200 }),
    thumbUrl: photo.getURI({ maxWidth: 240 }),
    widthPx: photo.widthPx,
    heightPx: photo.heightPx,
    authorAttributions: (photo.authorAttributions || []).map((attr) => ({
      displayName: attr.displayName || 'Google Maps Contributor',
      uri: attr.uri || undefined,
      photoUri: attr.photoURI || undefined,
    })),
  }));

  const openingHours = place.currentOpeningHours || place.regularOpeningHours;
  const formattedAddress = place.formattedAddress || 'Munich, Germany';

  const reviews: CafeReview[] | undefined = place.reviews?.map((rev, idx) => ({
    name: `${place.id}-review-${idx}`,
    relativePublishTimeDescription: rev.relativePublishTimeDescription || undefined,
    rating: typeof rev.rating === 'number' ? rev.rating : undefined,
    text: rev.text || undefined,
    authorAttribution: rev.authorAttribution
      ? {
          displayName: rev.authorAttribution.displayName,
          uri: rev.authorAttribution.uri || undefined,
          photoUri: rev.authorAttribution.photoURI || undefined,
        }
      : undefined,
  }));

  return {
    id: place.id,
    name: place.displayName || 'Unnamed Café',
    primaryTypeLabel: place.primaryTypeDisplayName || 'Café',
    formattedAddress,
    shortFormattedAddress: shortenMunichAddress(formattedAddress),
    location: { lat, lng },
    rating: typeof place.rating === 'number' ? place.rating : undefined,
    userRatingCount: typeof place.userRatingCount === 'number' ? place.userRatingCount : undefined,
    priceLevel: (place.priceLevel as GooglePriceLevel | undefined) || undefined,
    priceRange: place.priceRange
      ? {
          startPrice: place.priceRange.startPrice
            ? {
                currencyCode: place.priceRange.startPrice.currencyCode,
                units: place.priceRange.startPrice.units,
                nanos: place.priceRange.startPrice.nanos,
              }
            : null,
          endPrice: place.priceRange.endPrice
            ? {
                currencyCode: place.priceRange.endPrice.currencyCode,
                units: place.priceRange.endPrice.units,
                nanos: place.priceRange.endPrice.nanos,
              }
            : null,
        }
      : undefined,
    openNow: computeIsOpenNowInMunich(openingHours),
    weekdayDescriptions: openingHours?.weekdayDescriptions,
    photos,
    googleMapsUri: place.googleMapsURI || undefined,
    websiteUri: place.websiteURI || undefined,
    internationalPhoneNumber: place.internationalPhoneNumber || undefined,
    editorialSummary: place.editorialSummary || undefined,
    businessStatus: place.businessStatus || undefined,
    atmosphere: {
      outdoorSeating: place.hasOutdoorSeating ?? undefined,
      servesCoffee: place.servesCoffee ?? undefined,
      servesBreakfast: place.servesBreakfast ?? undefined,
      servesBrunch: place.servesBrunch ?? undefined,
      servesDessert: place.servesDessert ?? undefined,
      allowsDogs: place.allowsDogs ?? undefined,
      goodForGroups: place.isGoodForGroups ?? undefined,
      restroom: place.hasRestroom ?? undefined,
      takeout: place.hasTakeout ?? undefined,
      dineIn: place.hasDineIn ?? undefined,
    },
    reviews,
  };
}
