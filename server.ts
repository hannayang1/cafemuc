import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { getDistrictById, MUNICH_DISTRICTS } from './src/data/districts.ts';
import type { CafePlace, CafePhoto, CafeReview, GooglePriceLevel, PlacePriceRange } from './src/types/cafe.ts';

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';
const PLACES_API_BASE = 'https://places.googleapis.com/v1';
const SOLUTION_ID = 'gmp_mcp_codeassist_v1_aistudio';

const PLACE_ID_REGEX = /^[A-Za-z0-9_-]{8,200}$/;
const PHOTO_NAME_REGEX = /^places\/[^/\s?#]+\/photos\/[^\s?#]+$/;

function getMapsApiKey(): string {
  return (process.env.VITE_GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_API_KEY || '').trim();
}

interface RawGooglePlace {
  id?: string;
  displayName?: { text?: string; languageCode?: string };
  primaryTypeDisplayName?: { text?: string };
  formattedAddress?: string;
  shortFormattedAddress?: string;
  location?: { latitude?: number; longitude?: number };
  rating?: number;
  userRatingCount?: number;
  priceLevel?: GooglePriceLevel;
  priceRange?: PlacePriceRange;
  currentOpeningHours?: {
    openNow?: boolean;
    weekdayDescriptions?: string[];
  };
  regularOpeningHours?: {
    openNow?: boolean;
    weekdayDescriptions?: string[];
  };
  photos?: Array<{
    name?: string;
    widthPx?: number;
    heightPx?: number;
    authorAttributions?: Array<{
      displayName?: string;
      uri?: string;
      photoUri?: string;
    }>;
  }>;
  googleMapsUri?: string;
  googleMapsLinks?: {
    placeUri?: string;
    directionsUri?: string;
  };
  websiteUri?: string;
  internationalPhoneNumber?: string;
  editorialSummary?: { text?: string };
  businessStatus?: string;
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
  reviews?: CafeReview[];
}

function normalizePlace(raw: RawGooglePlace): CafePlace | null {
  if (!raw.id || !raw.location || typeof raw.location.latitude !== 'number' || typeof raw.location.longitude !== 'number') {
    return null;
  }

  const photos: CafePhoto[] = (raw.photos || [])
    .filter((p): p is { name: string; widthPx?: number; heightPx?: number; authorAttributions?: Array<{ displayName?: string; uri?: string; photoUri?: string }> } =>
      Boolean(p.name && PHOTO_NAME_REGEX.test(p.name))
    )
    .slice(0, 10)
    .map((p) => ({
      name: p.name,
      widthPx: p.widthPx,
      heightPx: p.heightPx,
      authorAttributions: (p.authorAttributions || [])
        .filter((a) => Boolean(a.displayName))
        .map((a) => ({
          displayName: a.displayName || 'Google Maps Contributor',
          uri: a.uri,
          photoUri: a.photoUri,
        })),
    }));

  const openingHours = raw.currentOpeningHours || raw.regularOpeningHours;

  return {
    id: raw.id,
    name: raw.displayName?.text || 'Unnamed Café',
    primaryTypeLabel: raw.primaryTypeDisplayName?.text || 'Café',
    formattedAddress: raw.formattedAddress || raw.shortFormattedAddress || 'Munich, Germany',
    shortFormattedAddress: raw.shortFormattedAddress || raw.formattedAddress || 'Munich',
    location: {
      lat: raw.location.latitude,
      lng: raw.location.longitude,
    },
    rating: typeof raw.rating === 'number' ? raw.rating : undefined,
    userRatingCount: typeof raw.userRatingCount === 'number' ? raw.userRatingCount : undefined,
    priceLevel: raw.priceLevel,
    priceRange: raw.priceRange,
    openNow: typeof openingHours?.openNow === 'boolean' ? openingHours.openNow : undefined,
    weekdayDescriptions: openingHours?.weekdayDescriptions,
    photos,
    googleMapsUri: raw.googleMapsUri || raw.googleMapsLinks?.placeUri,
    websiteUri: raw.websiteUri,
    internationalPhoneNumber: raw.internationalPhoneNumber,
    editorialSummary: raw.editorialSummary?.text,
    businessStatus: raw.businessStatus,
    atmosphere: {
      outdoorSeating: raw.outdoorSeating,
      servesCoffee: raw.servesCoffee,
      servesBreakfast: raw.servesBreakfast,
      servesBrunch: raw.servesBrunch,
      servesDessert: raw.servesDessert,
      allowsDogs: raw.allowsDogs,
      goodForGroups: raw.goodForGroups,
      restroom: raw.restroom,
      takeout: raw.takeout,
      dineIn: raw.dineIn,
    },
    reviews: raw.reviews,
  };
}

function mapPriceLevelsParam(priceParam: string | undefined): GooglePriceLevel[] | undefined {
  if (!priceParam || priceParam === 'ALL') return undefined;
  switch (priceParam) {
    case '1':
      return ['PRICE_LEVEL_INEXPENSIVE'];
    case '2':
      return ['PRICE_LEVEL_MODERATE'];
    case '3':
      return ['PRICE_LEVEL_EXPENSIVE', 'PRICE_LEVEL_VERY_EXPENSIVE'];
    default:
      return undefined;
  }
}

function sanitizeSearchText(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, 80);
}

function parseGoogleApiError(status: number, bodyText: string): {
  httpStatus: number;
  message: string;
  code: string;
  quotaExceeded: boolean;
} {
  let parsedStatus = '';
  let parsedMessage = '';
  try {
    const json = JSON.parse(bodyText) as { error?: { status?: string; message?: string } };
    parsedStatus = json.error?.status || '';
    parsedMessage = json.error?.message || '';
  } catch {
    // Ignore non-JSON error body
  }

  const lower = `${parsedStatus} ${parsedMessage}`.toLowerCase();
  const isQuota =
    status === 429 ||
    parsedStatus === 'RESOURCE_EXHAUSTED' ||
    lower.includes('quota') ||
    lower.includes('over_query_limit') ||
    lower.includes('rate limit');

  if (isQuota) {
    return {
      httpStatus: 429,
      message: 'Google Maps Platform request quota has been reached.',
      code: 'RESOURCE_EXHAUSTED',
      quotaExceeded: true,
    };
  }

  if (status === 403 || parsedStatus === 'PERMISSION_DENIED') {
    return {
      httpStatus: 403,
      message: parsedMessage || 'Places API access denied. Check API key permissions and Places API (New) enablement.',
      code: 'PERMISSION_DENIED',
      quotaExceeded: false,
    };
  }

  return {
    httpStatus: status >= 400 && status < 600 ? status : 502,
    message: parsedMessage || 'Unable to fetch places from Google Maps Platform.',
    code: parsedStatus || 'PLACES_API_ERROR',
    quotaExceeded: false,
  };
}

const SEARCH_FIELD_MASK = [
  'places.id',
  'places.displayName',
  'places.primaryTypeDisplayName',
  'places.formattedAddress',
  'places.shortFormattedAddress',
  'places.location',
  'places.rating',
  'places.userRatingCount',
  'places.priceLevel',
  'places.priceRange',
  'places.currentOpeningHours',
  'places.regularOpeningHours',
  'places.photos',
  'places.googleMapsUri',
  'places.websiteUri',
  'places.editorialSummary',
  'places.businessStatus',
  'places.outdoorSeating',
  'places.servesCoffee',
  'places.servesBreakfast',
  'places.servesBrunch',
  'places.servesDessert',
  'places.allowsDogs',
  'places.goodForGroups',
  'places.restroom',
  'places.takeout',
  'places.dineIn',
  'nextPageToken',
].join(',');

const DETAILS_FIELD_MASK = [
  'id',
  'displayName',
  'primaryTypeDisplayName',
  'formattedAddress',
  'shortFormattedAddress',
  'location',
  'rating',
  'userRatingCount',
  'priceLevel',
  'priceRange',
  'currentOpeningHours',
  'regularOpeningHours',
  'photos',
  'googleMapsUri',
  'googleMapsLinks',
  'websiteUri',
  'internationalPhoneNumber',
  'editorialSummary',
  'businessStatus',
  'outdoorSeating',
  'servesCoffee',
  'servesBreakfast',
  'servesBrunch',
  'servesDessert',
  'allowsDogs',
  'goodForGroups',
  'restroom',
  'takeout',
  'dineIn',
  'reviews',
].join(',');

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json());

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      hasApiKey: Boolean(getMapsApiKey()),
    });
  });

  app.get('/api/cafes', async (req: Request, res: Response) => {
    const apiKey = getMapsApiKey();
    if (!apiKey) {
      res.status(503).json({
        error: 'Google Maps API key is not configured.',
        code: 'MISSING_API_KEY',
        quotaExceeded: false,
      });
      return;
    }

    const districtIdParam = typeof req.query.district === 'string' ? req.query.district : 'all';
    const isKnownDistrict = MUNICH_DISTRICTS.some((d) => d.id === districtIdParam);
    const district = getDistrictById(isKnownDistrict ? districtIdParam : 'all');

    const queryText = sanitizeSearchText(req.query.q);
    const priceParam = typeof req.query.price === 'string' ? req.query.price : 'ALL';
    const openNowParam = req.query.openNow === 'true';
    const pageToken = typeof req.query.pageToken === 'string' ? req.query.pageToken.trim() : undefined;

    const textQuery = queryText
      ? district.id === 'all'
        ? `${queryText} cafe Munich`
        : `${queryText} cafe ${district.name} Munich`
      : district.searchQuery;

    const requestBody: Record<string, unknown> = {
      textQuery,
      includedType: 'cafe',
      strictTypeFiltering: false,
      languageCode: 'en',
      regionCode: 'DE',
      pageSize: 20,
      locationBias: {
        circle: {
          center: {
            latitude: district.center.lat,
            longitude: district.center.lng,
          },
          radius: district.radiusMeters,
        },
      },
    };

    if (openNowParam) {
      requestBody.openNow = true;
    }

    const priceLevels = mapPriceLevelsParam(priceParam);
    if (priceLevels) {
      requestBody.priceLevels = priceLevels;
    }

    if (pageToken) {
      requestBody.pageToken = pageToken;
    }

    try {
      const upstream = await fetch(`${PLACES_API_BASE}/places:searchText`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask': SEARCH_FIELD_MASK,
          'X-Goog-Maps-Solution-ID': SOLUTION_ID,
        },
        body: JSON.stringify(requestBody),
      });

      const bodyText = await upstream.text();
      if (!upstream.ok) {
        const mapped = parseGoogleApiError(upstream.status, bodyText);
        res.status(mapped.httpStatus).json({
          error: mapped.message,
          code: mapped.code,
          quotaExceeded: mapped.quotaExceeded,
        });
        return;
      }

      const data = JSON.parse(bodyText) as {
        places?: RawGooglePlace[];
        nextPageToken?: string;
      };

      const places = (data.places || [])
        .map(normalizePlace)
        .filter((p): p is CafePlace => p !== null && p.businessStatus !== 'CLOSED_PERMANENTLY');

      res.json({
        places,
        nextPageToken: data.nextPageToken,
        districtId: district.id,
      });
    } catch (err) {
      console.error('Error fetching Munich cafés:', err instanceof Error ? err.message : 'Unknown error');
      res.status(502).json({
        error: 'Network error communicating with Google Places API.',
        code: 'UPSTREAM_NETWORK_ERROR',
        quotaExceeded: false,
      });
    }
  });

  app.get('/api/places/:placeId', async (req: Request, res: Response) => {
    const apiKey = getMapsApiKey();
    if (!apiKey) {
      res.status(503).json({
        error: 'Google Maps API key is not configured.',
        code: 'MISSING_API_KEY',
        quotaExceeded: false,
      });
      return;
    }

    const placeId = req.params.placeId;
    if (!placeId || !PLACE_ID_REGEX.test(placeId)) {
      res.status(400).json({ error: 'Invalid Place ID format.', code: 'INVALID_ARGUMENT' });
      return;
    }

    try {
      const url = new URL(`${PLACES_API_BASE}/places/${encodeURIComponent(placeId)}`);
      url.searchParams.set('languageCode', 'en');
      url.searchParams.set('regionCode', 'DE');

      const upstream = await fetch(url.toString(), {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask': DETAILS_FIELD_MASK,
          'X-Goog-Maps-Solution-ID': SOLUTION_ID,
        },
      });

      const bodyText = await upstream.text();
      if (!upstream.ok) {
        const mapped = parseGoogleApiError(upstream.status, bodyText);
        res.status(mapped.httpStatus).json({
          error: mapped.message,
          code: mapped.code,
          quotaExceeded: mapped.quotaExceeded,
        });
        return;
      }

      const raw = JSON.parse(bodyText) as RawGooglePlace;
      const place = normalizePlace(raw);
      if (!place) {
        res.status(404).json({ error: 'Place details not found.', code: 'NOT_FOUND' });
        return;
      }

      res.json({ place });
    } catch (err) {
      console.error('Error fetching place details:', err instanceof Error ? err.message : 'Unknown error');
      res.status(502).json({
        error: 'Network error communicating with Google Places API.',
        code: 'UPSTREAM_NETWORK_ERROR',
        quotaExceeded: false,
      });
    }
  });

  app.get('/api/place-photo', async (req: Request, res: Response) => {
    const apiKey = getMapsApiKey();
    if (!apiKey) {
      res.status(503).json({ error: 'Google Maps API key is not configured.' });
      return;
    }

    const nameParam = typeof req.query.name === 'string' ? req.query.name.trim() : '';
    if (!PHOTO_NAME_REGEX.test(nameParam)) {
      res.status(400).json({ error: 'Invalid photo resource name.' });
      return;
    }

    const rawWidth = Number(req.query.maxWidthPx);
    const maxWidthPx = Number.isFinite(rawWidth) ? Math.min(1600, Math.max(120, Math.round(rawWidth))) : 800;

    try {
      const metaUrl = `${PLACES_API_BASE}/${nameParam}/media?maxWidthPx=${maxWidthPx}&skipHttpRedirect=true`;
      const metaRes = await fetch(metaUrl, {
        method: 'GET',
        headers: {
          'X-Goog-Api-Key': apiKey,
          'X-Goog-Maps-Solution-ID': SOLUTION_ID,
        },
      });

      if (!metaRes.ok) {
        const errBody = await metaRes.text();
        console.error('Place photo metadata error:', metaRes.status, errBody.slice(0, 300));
        res.status(metaRes.status === 429 ? 429 : 404).json({
          error: 'Unable to retrieve place photo.',
          quotaExceeded: metaRes.status === 429,
        });
        return;
      }

      const metaJson = (await metaRes.json()) as { photoUri?: string };
      if (!metaJson.photoUri || !metaJson.photoUri.startsWith('https://')) {
        res.status(404).json({ error: 'Photo URI unavailable.' });
        return;
      }

      const imageRes = await fetch(metaJson.photoUri);
      if (!imageRes.ok) {
        res.status(502).json({ error: 'Failed to fetch image from Google photo host.' });
        return;
      }

      const contentType = imageRes.headers.get('content-type') || 'image/jpeg';
      if (!contentType.startsWith('image/')) {
        res.status(502).json({ error: 'Unexpected media content type.' });
        return;
      }

      const arrayBuffer = await imageRes.arrayBuffer();
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'private, max-age=300');
      res.send(Buffer.from(arrayBuffer));
    } catch (err) {
      console.error('Error proxying place photo:', err instanceof Error ? err.message : 'Unknown error');
      res.status(502).json({ error: 'Failed to load place photo.' });
    }
  });

  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Munich Café Guide server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
