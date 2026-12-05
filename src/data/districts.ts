export interface LatLngLiteral {
  lat: number;
  lng: number;
}

export interface MunichDistrict {
  id: string;
  name: string;
  shortLabel: string;
  center: LatLngLiteral;
  zoom: number;
  radiusMeters: number;
  searchQuery: string;
  description: string;
}

export const MUNICH_DISTRICTS: MunichDistrict[] = [
  {
    id: 'all',
    name: 'All Districts',
    shortLabel: 'All Munich',
    center: { lat: 48.137154, lng: 11.576124 },
    zoom: 13,
    radiusMeters: 6500,
    searchQuery: 'specialty coffee cafe in Munich',
    description: 'Across Munich’s historic core, university lanes, and Isar neighborhoods.',
  },
  {
    id: 'maxvorstadt',
    name: 'Maxvorstadt',
    shortLabel: 'Maxvorstadt',
    center: { lat: 48.1518, lng: 11.5686 },
    zoom: 15,
    radiusMeters: 1600,
    searchQuery: 'cafe coffee shop in Maxvorstadt Munich',
    description: 'Museum quarter, university streets, and third-wave espresso bars.',
  },
  {
    id: 'schwabing',
    name: 'Schwabing',
    shortLabel: 'Schwabing',
    center: { lat: 48.1636, lng: 11.5861 },
    zoom: 15,
    radiusMeters: 1800,
    searchQuery: 'cafe coffee shop in Schwabing Munich',
    description: 'Leafy boulevards, literary salons, and sunlit corner terraces.',
  },
  {
    id: 'glockenbachviertel',
    name: 'Glockenbachviertel',
    shortLabel: 'Glockenbach',
    center: { lat: 48.1292, lng: 11.5718 },
    zoom: 15,
    radiusMeters: 1400,
    searchQuery: 'cafe coffee shop in Glockenbachviertel Munich',
    description: 'Isar-side creative quarter with indie roasteries and courtyard cafés.',
  },
  {
    id: 'haidhausen',
    name: 'Haidhausen',
    shortLabel: 'Haidhausen',
    center: { lat: 48.1332, lng: 11.5988 },
    zoom: 15,
    radiusMeters: 1600,
    searchQuery: 'cafe coffee shop in Haidhausen Munich',
    description: 'French Quarter squares, cobblestone lanes, and artisanal bakeries.',
  },
  {
    id: 'neuhausen-nymphenburg',
    name: 'Neuhausen-Nymphenburg',
    shortLabel: 'Neuhausen',
    center: { lat: 48.1538, lng: 11.5312 },
    zoom: 14,
    radiusMeters: 2200,
    searchQuery: 'cafe coffee shop in Neuhausen Nymphenburg Munich',
    description: 'Relaxed neighborhood patisseries around Rotkreuzplatz and palace avenues.',
  },
  {
    id: 'sendling',
    name: 'Sendling',
    shortLabel: 'Sendling',
    center: { lat: 48.1185, lng: 11.5472 },
    zoom: 14,
    radiusMeters: 2000,
    searchQuery: 'cafe coffee shop in Sendling Munich',
    description: 'Neighborhood micro-roasters and laid-back morning brunch spots.',
  },
  {
    id: 'altstadt-lehel',
    name: 'Altstadt-Lehel',
    shortLabel: 'Altstadt-Lehel',
    center: { lat: 48.1386, lng: 11.5782 },
    zoom: 15,
    radiusMeters: 1500,
    searchQuery: 'cafe coffeehouse in Altstadt Lehel Munich',
    description: 'Grand historic coffeehouses, old-town alleys, and Eisbach-side tables.',
  },
  {
    id: 'bogenhausen',
    name: 'Bogenhausen',
    shortLabel: 'Bogenhausen',
    center: { lat: 48.1489, lng: 11.6132 },
    zoom: 14,
    radiusMeters: 2200,
    searchQuery: 'cafe bakery in Bogenhausen Munich',
    description: 'Leafy villa avenues, Prinzregentenstraße Konditoreien, and quiet mornings.',
  },
];

export function getDistrictById(id: string | undefined): MunichDistrict {
  return MUNICH_DISTRICTS.find((d) => d.id === id) || MUNICH_DISTRICTS[0];
}
