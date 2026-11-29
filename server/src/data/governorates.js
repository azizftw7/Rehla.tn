// Les 24 gouvernorats de Tunisie (US2.4), dans l'ordre alphabétique.
// Copie identique côté front : client/src/data/governorates.js (vérifié par tests/governorates.test.js).
// - name : nom officiel, valeur de Destination.region
// - slug : identifiant d'URL (GET /api/destinations?region=<slug>)
// - capital : chef-lieu
// - coordinates : centre du chef-lieu, au format GeoJSON [longitude, latitude]

export const GOVERNORATES = [
  { name: 'Ariana', slug: 'ariana', capital: 'Ariana', coordinates: [10.1956, 36.8625] },
  { name: 'Béja', slug: 'beja', capital: 'Béja', coordinates: [9.1817, 36.7256] },
  { name: 'Ben Arous', slug: 'ben-arous', capital: 'Ben Arous', coordinates: [10.2189, 36.7531] },
  { name: 'Bizerte', slug: 'bizerte', capital: 'Bizerte', coordinates: [9.8739, 37.2744] },
  { name: 'Gabès', slug: 'gabes', capital: 'Gabès', coordinates: [10.0982, 33.8815] },
  { name: 'Gafsa', slug: 'gafsa', capital: 'Gafsa', coordinates: [8.7842, 34.425] },
  { name: 'Jendouba', slug: 'jendouba', capital: 'Jendouba', coordinates: [8.7803, 36.5011] },
  { name: 'Kairouan', slug: 'kairouan', capital: 'Kairouan', coordinates: [10.0963, 35.6781] },
  { name: 'Kasserine', slug: 'kasserine', capital: 'Kasserine', coordinates: [8.8365, 35.1676] },
  { name: 'Kébili', slug: 'kebili', capital: 'Kébili', coordinates: [8.969, 33.7044] },
  { name: 'Le Kef', slug: 'le-kef', capital: 'Le Kef', coordinates: [8.7147, 36.1822] },
  { name: 'Mahdia', slug: 'mahdia', capital: 'Mahdia', coordinates: [11.0622, 35.5047] },
  {
    name: 'La Manouba',
    slug: 'la-manouba',
    capital: 'La Manouba',
    coordinates: [10.0956, 36.8101],
  },
  { name: 'Médenine', slug: 'medenine', capital: 'Médenine', coordinates: [10.5055, 33.3549] },
  { name: 'Monastir', slug: 'monastir', capital: 'Monastir', coordinates: [10.8113, 35.7643] },
  { name: 'Nabeul', slug: 'nabeul', capital: 'Nabeul', coordinates: [10.7357, 36.4513] },
  { name: 'Sfax', slug: 'sfax', capital: 'Sfax', coordinates: [10.7603, 34.7406] },
  {
    name: 'Sidi Bouzid',
    slug: 'sidi-bouzid',
    capital: 'Sidi Bouzid',
    coordinates: [9.4849, 35.0382],
  },
  { name: 'Siliana', slug: 'siliana', capital: 'Siliana', coordinates: [9.3708, 36.0849] },
  { name: 'Sousse', slug: 'sousse', capital: 'Sousse', coordinates: [10.6411, 35.8256] },
  { name: 'Tataouine', slug: 'tataouine', capital: 'Tataouine', coordinates: [10.4518, 32.9297] },
  { name: 'Tozeur', slug: 'tozeur', capital: 'Tozeur', coordinates: [8.1335, 33.9197] },
  { name: 'Tunis', slug: 'tunis', capital: 'Tunis', coordinates: [10.1815, 36.8065] },
  { name: 'Zaghouan', slug: 'zaghouan', capital: 'Zaghouan', coordinates: [10.1429, 36.4029] },
];

export const GOVERNORATE_NAMES = GOVERNORATES.map((governorate) => governorate.name);
export const GOVERNORATE_SLUGS = GOVERNORATES.map((governorate) => governorate.slug);

const BY_SLUG = new Map(GOVERNORATES.map((governorate) => [governorate.slug, governorate]));

/** Gouvernorat d'après son slug (« medenine »), ou undefined. */
export function findGovernorateBySlug(slug) {
  return BY_SLUG.get(slug);
}
