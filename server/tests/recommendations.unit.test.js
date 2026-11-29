import { describe, expect, it } from 'vitest';
import {
  isPastEvent,
  medianPricesByType,
  rankRecommendations,
  scoreService,
  weightedRating,
  WEIGHTS,
} from '../src/utils/recommendations.js';

let counter = 0;
const service = (overrides = {}) => {
  counter += 1;
  return {
    _id: `s${counter}`,
    name: `Service ${counter}`,
    type: 'activite',
    price: { amount: 50 },
    free: false,
    ratingAverage: 0,
    ratingCount: 0,
    ...overrides,
  };
};

describe('US3.6 — weightedRating (moyenne bayésienne)', () => {
  it('vaut la note neutre (3) sans avis', () => {
    expect(weightedRating({ ratingAverage: 0, ratingCount: 0 })).toBe(3);
  });

  it('fait passer 4,6/5 sur 20 avis devant 5/5 sur un seul avis', () => {
    const many = weightedRating({ ratingAverage: 4.6, ratingCount: 20 });
    const single = weightedRating({ ratingAverage: 5, ratingCount: 1 });
    expect(many).toBeGreaterThan(single);
  });
});

describe('US3.6 — medianPricesByType', () => {
  it('calcule la médiane par type en ignorant les services gratuits', () => {
    const medians = medianPricesByType([
      service({ type: 'restaurant', price: { amount: 20 } }),
      service({ type: 'restaurant', price: { amount: 40 } }),
      service({ type: 'activite', price: { amount: 10 } }),
      service({ type: 'activite', price: { amount: 30 } }),
      service({ type: 'activite', price: { amount: 90 } }),
      service({ type: 'activite', free: true, price: undefined }),
    ]);
    expect(medians.get('restaurant')).toBe(30);
    expect(medians.get('activite')).toBe(30);
  });
});

describe('US3.6 — scoreService', () => {
  it('visiteur : note pondérée + offre, raisons « Bien noté » et « Promo en cours »', () => {
    const { score, reasons } = scoreService(service({ ratingAverage: 4.6, ratingCount: 5 }), {
      activeOffer: { title: '-10 %' },
    });
    expect(score).toBeCloseTo(WEIGHTS.rating * ((9 + 23) / 8) + WEIGHTS.offer);
    expect(reasons).toEqual(['Bien noté (4,6/5)', 'Promo en cours']);
  });

  it("n'affiche pas « Bien noté » sans avis ou sous 4/5", () => {
    expect(scoreService(service()).reasons).toEqual([]);
    expect(scoreService(service({ ratingAverage: 3.5, ratingCount: 4 })).reasons).toEqual([]);
  });

  it('étudiant : bonus pour le gratuit, le petit prix et les offres', () => {
    const medianPrices = new Map([['restaurant', 30]]);
    const context = { profile: 'etudiant', medianPrices };

    const free = scoreService(service({ free: true }), { context });
    expect(free.reasons).toEqual(['Gratuit', 'Adapté aux étudiants']);

    const cheap = scoreService(service({ type: 'restaurant', price: { amount: 20 } }), { context });
    expect(cheap.reasons).toEqual(['Petit prix', 'Adapté aux étudiants']);

    const expensive = scoreService(service({ type: 'restaurant', price: { amount: 60 } }), {
      context,
    });
    expect(expensive.reasons).toEqual([]);

    const promo = scoreService(service({ type: 'restaurant', price: { amount: 60 } }), {
      context,
      activeOffer: { title: 'Promo' },
    });
    expect(promo.reasons).toEqual(['Promo en cours', 'Adapté aux étudiants']);
    expect(promo.score).toBeCloseTo(expensive.score + WEIGHTS.offer + WEIGHTS.studentOffer);
  });

  it('touriste : guides, activités et hébergements bien notés', () => {
    const context = { profile: 'touriste' };
    const fits = (overrides) =>
      scoreService(service(overrides), { context }).reasons.includes('Adapté aux touristes');

    expect(fits({ type: 'guide' })).toBe(true);
    expect(fits({ type: 'activite' })).toBe(true);
    expect(fits({ type: 'hebergement', ratingAverage: 4.2, ratingCount: 3 })).toBe(true);
    expect(fits({ type: 'hebergement', ratingAverage: 3.2, ratingCount: 3 })).toBe(false);
    expect(fits({ type: 'restaurant' })).toBe(false);
  });

  it('résident : événements et restaurants', () => {
    const context = { profile: 'resident' };
    const fits = (type) =>
      scoreService(service({ type }), { context }).reasons.includes('Adapté aux résidents');
    expect(fits('evenement')).toBe(true);
    expect(fits('restaurant')).toBe(true);
    expect(fits('guide')).toBe(false);
  });

  it('bonus pour un type aimé (favori ou noté ≥ 4)', () => {
    const { score, reasons } = scoreService(service({ type: 'restaurant' }), {
      context: { likedTypes: new Set(['restaurant']) },
    });
    expect(reasons).toEqual(['Vous aimez les restaurants']);
    expect(score).toBeCloseTo(WEIGHTS.rating * 3 + WEIGHTS.likedType);
  });

  it('guide : bonus si une de ses langues est dans les langues du partage (sans accents)', () => {
    const guide = service({ type: 'guide', languages: ['Arabe', 'Français'] });
    const match = scoreService(guide, { context: { languages: ['francais'] } });
    expect(match.reasons).toEqual(['Parle français']);

    const noMatch = scoreService(guide, { context: { languages: ['allemand'] } });
    expect(noMatch.reasons).toEqual([]);
  });
});

describe('US3.6 — isPastEvent', () => {
  const now = new Date('2026-12-01T12:00:00Z');

  it('repère un événement terminé, pas un événement à venir ni un autre type', () => {
    expect(isPastEvent(service({ type: 'evenement', event: { endDate: '2026-11-20' } }), now)).toBe(
      true,
    );
    expect(
      isPastEvent(service({ type: 'evenement', event: { startDate: '2026-12-10' } }), now),
    ).toBe(false);
    expect(isPastEvent(service({ type: 'activite' }), now)).toBe(false);
  });
});

describe('US3.6 — rankRecommendations', () => {
  it("classe selon le profil : l'ordre diffère entre étudiant et touriste", () => {
    const freeVisit = service({ name: 'Visite gratuite', type: 'activite', free: true });
    const guide = service({ name: 'Guide', type: 'guide', ratingAverage: 4.8, ratingCount: 6 });
    const cheapMeal = service({ name: 'Petit resto', type: 'restaurant', price: { amount: 10 } });
    const dearMeal = service({ name: 'Grand resto', type: 'restaurant', price: { amount: 90 } });
    const services = [guide, cheapMeal, dearMeal, freeVisit];

    const student = rankRecommendations(services, { context: { profile: 'etudiant' } });
    const tourist = rankRecommendations(services, { context: { profile: 'touriste' } });

    expect(student[0].service.name).toBe('Visite gratuite');
    expect(tourist[0].service.name).toBe('Guide');
    expect(student.map((item) => item.service.name)).not.toEqual(
      tourist.map((item) => item.service.name),
    );
  });

  it("ajoute l'offre active au service, respecte la limite et écarte les événements passés", () => {
    const now = new Date('2026-12-01T12:00:00Z');
    const promo = service({ name: 'Promo' });
    const past = service({ type: 'evenement', name: 'Passé', event: { endDate: '2026-11-01' } });
    const others = [service(), service(), service()];

    const ranked = rankRecommendations([...others, promo, past], {
      offersByService: new Map([[promo._id, { title: '-20 %' }]]),
      limit: 3,
      now,
    });

    expect(ranked).toHaveLength(3);
    expect(ranked[0].service).toMatchObject({ name: 'Promo', activeOffer: { title: '-20 %' } });
    expect(ranked[1].service.activeOffer).toBeNull();
    expect(ranked.some((item) => item.service.name === 'Passé')).toBe(false);
  });

  it('départage les égalités par nombre d’avis puis par nom', () => {
    const ranked = rankRecommendations([
      service({ name: 'Bêta' }),
      service({ name: 'Alpha' }),
      service({ name: 'Gamma', ratingAverage: 3, ratingCount: 4 }),
    ]);
    expect(ranked.map((item) => item.service.name)).toEqual(['Gamma', 'Alpha', 'Bêta']);
  });
});
