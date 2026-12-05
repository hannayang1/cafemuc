export type PriceTier = 'ALL' | '1' | '2' | '3';

export type GooglePriceLevel =
  | 'PRICE_LEVEL_UNSPECIFIED'
  | 'PRICE_LEVEL_FREE'
  | 'PRICE_LEVEL_INEXPENSIVE'
  | 'PRICE_LEVEL_MODERATE'
  | 'PRICE_LEVEL_EXPENSIVE'
  | 'PRICE_LEVEL_VERY_EXPENSIVE'
  | 'FREE'
  | 'INEXPENSIVE'
  | 'MODERATE'
  | 'EXPENSIVE'
  | 'VERY_EXPENSIVE';

export interface PhotoAttribution {
  displayName: string;
  uri?: string;
  photoUri?: string;
}

export interface CafePhoto {
  name: string;
  cardUrl?: string;
  largeUrl?: string;
  thumbUrl?: string;
  widthPx?: number;
  heightPx?: number;
  authorAttributions: PhotoAttribution[];
}

export interface PlaceMoney {
  currencyCode?: string | null;
  units?: string | number | null;
  nanos?: number | null;
}

export interface PlacePriceRange {
  startPrice?: PlaceMoney | null;
  endPrice?: PlaceMoney | null;
}

export interface CafeReview {
  name?: string;
  relativePublishTimeDescription?: string;
  rating?: number;
  text?: string | {
    text: string;
    languageCode?: string;
  };
  authorAttribution?: {
    displayName?: string;
    uri?: string;
    photoUri?: string;
  };
}

export interface CafeAtmosphere {
  outdoorSeating?: boolean;
  servesCoffee?: boolean;
  servesBreakfast?: boolean;
  servesBrunch?: boolean;
  servesDessert?: boolean;
  allowsDogs?: boolean;
  goodForGroups?: boolean;
  restroom?: boolean;
  takeout?: boolean;
  dineIn?: boolean;
}

export interface CafePlace {
  id: string;
  name: string;
  primaryTypeLabel?: string;
  formattedAddress: string;
  shortFormattedAddress: string;
  location: {
    lat: number;
    lng: number;
  };
  rating?: number;
  userRatingCount?: number;
  priceLevel?: GooglePriceLevel;
  priceRange?: PlacePriceRange;
  openNow?: boolean;
  weekdayDescriptions?: string[];
  photos: CafePhoto[];
  googleMapsUri?: string;
  websiteUri?: string;
  internationalPhoneNumber?: string;
  editorialSummary?: string;
  businessStatus?: string;
  atmosphere: CafeAtmosphere;
  reviews?: CafeReview[];
}

export interface CafesApiResponse {
  places: CafePlace[];
  nextPageToken?: string;
  districtId: string;
}

export interface VibeFilters {
  outdoorSeating: boolean;
  servesBreakfast: boolean;
  allowsDogs: boolean;
}
