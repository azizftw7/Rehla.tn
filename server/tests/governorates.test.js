import { describe, expect, it } from 'vitest';
import * as client from '../../client/src/data/governorates.js';
import {
  findGovernorateBySlug,
  GOVERNORATE_NAMES,
  GOVERNORATE_SLUGS,
  GOVERNORATES,
} from '../src/data/governorates.js';
import { slugify } from '../src/utils/text.js';

// Rectangle qui contient la Tunisie (îles comprises) : longitude 7,5 → 11,6, latitude 30,2 → 37,6.
const TUNISIA = { minLng: 7.5, maxLng: 11.6, minLat: 30.2, maxLat: 37.6 };

describe('US2.4 — les 24 gouvernorats (src/data/governorates.js)', () => {
  it('compte exactement 24 gouvernorats, aux noms et slugs uniques', () => {
    expect(GOVERNORATES).toHaveLength(24);
    expect(new Set(GOVERNORATE_NAMES).size).toBe(24);
    expect(new Set(GOVERNORATE_SLUGS).size).toBe(24);
  });

  it('contient les noms officiels demandés', () => {
    expect(GOVERNORATE_NAMES).toEqual([
      'Ariana',
      'Béja',
      'Ben Arous',
      'Bizerte',
      'Gabès',
      'Gafsa',
      'Jendouba',
      'Kairouan',
      'Kasserine',
      'Kébili',
      'Le Kef',
      'Mahdia',
      'La Manouba',
      'Médenine',
      'Monastir',
      'Nabeul',
      'Sfax',
      'Sidi Bouzid',
      'Siliana',
      'Sousse',
      'Tataouine',
      'Tozeur',
      'Tunis',
      'Zaghouan',
    ]);
  });

  it('chaque slug est le nom sans accents ni espaces', () => {
    for (const { name, slug } of GOVERNORATES) {
      expect(slug).toBe(slugify(name));
    }
  });

  it('place chaque chef-lieu en Tunisie, au format [longitude, latitude]', () => {
    for (const { name, coordinates } of GOVERNORATES) {
      const [lng, lat] = coordinates;
      expect(lng, name).toBeGreaterThan(TUNISIA.minLng);
      expect(lng, name).toBeLessThan(TUNISIA.maxLng);
      expect(lat, name).toBeGreaterThan(TUNISIA.minLat);
      expect(lat, name).toBeLessThan(TUNISIA.maxLat);
    }
    // Quelques repères : Bizerte est le plus au nord, Tataouine le plus au sud, Mahdia le plus à l'est.
    const lats = GOVERNORATES.map((g) => g.coordinates[1]);
    const lngs = GOVERNORATES.map((g) => g.coordinates[0]);
    expect(findGovernorateBySlug('bizerte').coordinates[1]).toBe(Math.max(...lats));
    expect(findGovernorateBySlug('tataouine').coordinates[1]).toBe(Math.min(...lats));
    expect(findGovernorateBySlug('mahdia').coordinates[0]).toBe(Math.max(...lngs));
    expect(findGovernorateBySlug('tozeur').coordinates[0]).toBe(Math.min(...lngs));
  });

  it('retrouve un gouvernorat par son slug', () => {
    expect(findGovernorateBySlug('le-kef')).toMatchObject({ name: 'Le Kef', capital: 'Le Kef' });
    expect(findGovernorateBySlug('atlantide')).toBeUndefined();
  });

  it('la copie du front (client/src/data/governorates.js) est identique', () => {
    expect(client.GOVERNORATES).toEqual(GOVERNORATES);
  });
});
