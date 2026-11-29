import { normalizeText } from './text.js';

/**
 * Recommandations d'une destination (US3.6) : score simple et explicable.
 *
 * Score d'un service =
 *   2 × note pondérée (0 à 10)                        → « Bien noté (4,6/5) » si ≥ 4 et au moins 1 avis
 * + offre active                          (+2)        → « Promo en cours »
 * + profil du voyageur (voir PROFILE_RULES)            → « Gratuit », « Petit prix », « Adapté aux… »
 * + type mis en favori ou noté ≥ 4        (+1,5)      → « Vous aimez les restaurants »
 * + guide parlant une langue de son partage de voyage (+2) → « Parle anglais »
 *
 * La note pondérée tire les services ayant peu d'avis vers une note neutre (3/5) :
 * un 5/5 sur un seul avis ne passe pas devant un 4,6/5 sur vingt avis.
 * Sans personnalisation (visiteur, prestataire, admin), seuls la note et l'offre comptent.
 */
export const WEIGHTS = {
  rating: 2,
  offer: 2,
  free: 3,
  lowPrice: 2,
  studentOffer: 1,
  profileType: 2,
  likedType: 1.5,
  language: 2,
};

/** Note neutre et nombre d'avis « fictifs » de la moyenne bayésienne. */
export const PRIOR_RATING = 3;
export const PRIOR_COUNT = 3;

/** Note à partir de laquelle un service est « bien noté » (et un avis compte comme « aimé »). */
export const GOOD_RATING = 4;

const PROFILE_LABELS = {
  etudiant: 'Adapté aux étudiants',
  resident: 'Adapté aux résidents',
  touriste: 'Adapté aux touristes',
};

const TYPE_PLURALS = {
  hebergement: 'les hébergements',
  restaurant: 'les restaurants',
  activite: 'les activités',
  evenement: 'les événements',
  guide: 'les guides',
};

const formatRating = (value) =>
  value.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** Moyenne bayésienne : (3 × 3 + note × nombre) / (3 + nombre). */
export function weightedRating({ ratingAverage = 0, ratingCount = 0 } = {}) {
  return (PRIOR_RATING * PRIOR_COUNT + ratingAverage * ratingCount) / (PRIOR_COUNT + ratingCount);
}

/** Médiane des prix par type (services payants seulement), pour repérer les « petits prix ». */
export function medianPricesByType(services) {
  const byType = new Map();
  for (const service of services) {
    const amount = service.price?.amount;
    if (service.free || typeof amount !== 'number') continue;
    if (!byType.has(service.type)) byType.set(service.type, []);
    byType.get(service.type).push(amount);
  }
  const medians = new Map();
  for (const [type, amounts] of byType) {
    amounts.sort((a, b) => a - b);
    const middle = Math.floor(amounts.length / 2);
    medians.set(
      type,
      amounts.length % 2 ? amounts[middle] : (amounts[middle - 1] + amounts[middle]) / 2,
    );
  }
  return medians;
}

/**
 * Règles par profil. Chaque règle renvoie { points, reasons } (reasons : pastilles propres
 * à la règle, en plus de « Adapté aux … » ajouté une seule fois si points > 0).
 */
const PROFILE_RULES = {
  // Étudiant : gratuit, offres et prix bas.
  etudiant(service, { hasOffer, medianPrices }) {
    let points = 0;
    const reasons = [];
    if (service.free) {
      points += WEIGHTS.free;
      reasons.push('Gratuit');
    } else {
      const median = medianPrices.get(service.type);
      const amount = service.price?.amount;
      if (typeof amount === 'number' && median !== undefined && amount < median) {
        points += WEIGHTS.lowPrice;
        reasons.push('Petit prix');
      }
    }
    if (hasOffer) points += WEIGHTS.studentOffer;
    return { points, reasons };
  },
  // Touriste : guides, activités et hébergements bien notés.
  touriste(service) {
    const wellRatedStay =
      service.type === 'hebergement' &&
      service.ratingCount > 0 &&
      service.ratingAverage >= GOOD_RATING;
    const fits = service.type === 'guide' || service.type === 'activite' || wellRatedStay;
    return { points: fits ? WEIGHTS.profileType : 0, reasons: [] };
  },
  // Résident : événements et restaurants.
  resident(service) {
    const fits = service.type === 'evenement' || service.type === 'restaurant';
    return { points: fits ? WEIGHTS.profileType : 0, reasons: [] };
  },
};

/**
 * Score et raisons d'un service.
 * context : { profile, likedTypes: Set, languages: string[] (normalisées), medianPrices: Map }
 * (profile, likedTypes et languages absents = pas de personnalisation).
 */
export function scoreService(service, { activeOffer = null, context = {} } = {}) {
  const { profile, likedTypes, languages = [], medianPrices = new Map() } = context;
  const reasons = [];
  let score = WEIGHTS.rating * weightedRating(service);

  if (service.ratingCount > 0 && service.ratingAverage >= GOOD_RATING) {
    reasons.push(`Bien noté (${formatRating(service.ratingAverage)}/5)`);
  }

  const hasOffer = Boolean(activeOffer);
  if (hasOffer) {
    score += WEIGHTS.offer;
    reasons.push('Promo en cours');
  }

  const rule = PROFILE_RULES[profile];
  if (rule) {
    const { points, reasons: ruleReasons } = rule(service, { hasOffer, medianPrices });
    if (points > 0) {
      score += points;
      reasons.push(...ruleReasons, PROFILE_LABELS[profile]);
    }
  }

  if (likedTypes?.has(service.type)) {
    score += WEIGHTS.likedType;
    reasons.push(`Vous aimez ${TYPE_PLURALS[service.type] ?? service.type}`);
  }

  if (service.type === 'guide' && languages.length > 0) {
    const spoken = (service.languages ?? []).find((language) =>
      languages.includes(normalizeText(language)),
    );
    if (spoken) {
      score += WEIGHTS.language;
      reasons.push(`Parle ${spoken.trim().toLowerCase()}`);
    }
  }

  return { score, reasons };
}

/** Un événement déjà terminé n'est pas recommandé. */
export function isPastEvent(service, now = new Date()) {
  if (service.type !== 'evenement') return false;
  const end = service.event?.endDate ?? service.event?.startDate;
  return Boolean(end) && new Date(end) < now;
}

/**
 * Classe les services : score décroissant, puis nombre d'avis, puis nom.
 * services : objets simples ; offersByService : Map(id → offre active) ;
 * context : voir scoreService (sans medianPrices, calculé ici).
 * → [{ service, reasons, score }]
 */
export function rankRecommendations(
  services,
  { offersByService = new Map(), context = {}, limit = 6, now = new Date() } = {},
) {
  const candidates = services.filter((service) => !isPastEvent(service, now));
  const fullContext = { ...context, medianPrices: medianPricesByType(candidates) };

  return candidates
    .map((service) => {
      const activeOffer = offersByService.get(String(service._id)) ?? null;
      const { score, reasons } = scoreService(service, { activeOffer, context: fullContext });
      return { service: { ...service, activeOffer }, reasons, score };
    })
    .sort(
      (a, b) =>
        b.score - a.score ||
        (b.service.ratingCount ?? 0) - (a.service.ratingCount ?? 0) ||
        a.service.name.localeCompare(b.service.name, 'fr'),
    )
    .slice(0, limit);
}
