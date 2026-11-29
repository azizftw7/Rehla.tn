import { findGovernorateBySlug, GOVERNORATES } from '../data/governorates.js';
import {
  Destination,
  Favorite,
  Review,
  Service,
  SERVICE_CARD_FIELDS,
  Transport,
  TripShare,
} from '../models/index.js';
import { activeOffersByService } from '../utils/activeOffers.js';
import { ApiError } from '../utils/ApiError.js';
import { paginate } from '../utils/pagination.js';
import { GOOD_RATING, rankRecommendations } from '../utils/recommendations.js';
import { escapeRegex, normalizeText } from '../utils/text.js';

/**
 * Identifiants des destinations qui proposent au moins un des types demandés :
 * un service visible de ce type, ou un transport pour « transport ».
 */
async function destinationIdsOffering(types) {
  const serviceTypes = types.filter((type) => type !== 'transport');
  const [fromServices, fromTransports] = await Promise.all([
    serviceTypes.length > 0
      ? Service.distinct('destination', { hidden: false, type: { $in: serviceTypes } })
      : [],
    types.includes('transport')
      ? Transport.distinct('destination', { destination: { $ne: null } })
      : [],
  ]);
  return [...fromServices, ...fromTransports];
}

/**
 * GET /api/destinations?search=&types=&region=&page=&limit=
 * Recherche par nom partiel, insensible à la casse et aux accents (« ain » trouve « Aïn Draham »).
 * types (facultatif) : ne garde que les destinations qui proposent au moins un de ces types.
 * region (facultatif, US2.4) : slug d'un gouvernorat (« medenine »).
 */
export async function listDestinations(req, res) {
  const { search, types, region, page, limit } = req.validated.query;

  const filter = {};
  if (region) {
    filter.region = findGovernorateBySlug(region).name;
  }
  const term = normalizeText(search);
  if (term) {
    filter.nameNormalized = { $regex: escapeRegex(term) };
  }
  if (types?.length) {
    filter._id = { $in: await destinationIdsOffering(types) };
  }

  res.json(await paginate(Destination, filter, { page, limit, sort: { nameNormalized: 1 } }));
}

/**
 * GET /api/destinations/regions (US2.4) — les 24 gouvernorats, dans l'ordre alphabétique,
 * avec leur chef-lieu (Point GeoJSON) et leur nombre de destinations.
 */
export async function listRegions(_req, res) {
  const counts = await Destination.aggregate([{ $group: { _id: '$region', count: { $sum: 1 } } }]);
  const countByName = new Map(counts.map(({ _id, count }) => [_id, count]));
  const items = GOVERNORATES.map(({ name, slug, capital, coordinates }) => ({
    name,
    slug,
    capital,
    location: { type: 'Point', coordinates },
    destinationCount: countByName.get(name) ?? 0,
  }));
  res.json({ items, total: items.length });
}

async function findDestinationBySlug(slug) {
  const destination = await Destination.findOne({ slug });
  if (!destination) {
    throw ApiError.notFound('Destination introuvable.');
  }
  return destination;
}

/** GET /api/destinations/:slug */
export async function getDestination(req, res) {
  const destination = await findDestinationBySlug(req.validated.params.slug);
  res.json({ destination });
}

/**
 * Ce qui personnalise les recommandations d'un voyageur (US3.6) :
 * - services à exclure : ses favoris et ceux qu'il a déjà notés ;
 * - types aimés : types de ses favoris et des services notés ≥ 4 ;
 * - langues : celles de ses partages de voyage en cours (pour les guides).
 */
async function travelerContext(user, now) {
  const [favoriteIds, reviews, shares] = await Promise.all([
    Favorite.distinct('service', { user: user._id }),
    Review.find({ author: user._id }).select('service rating').lean(),
    TripShare.find({ user: user._id, endDate: { $gte: now } })
      .select('languages')
      .lean(),
  ]);
  const likedIds = [
    ...favoriteIds,
    ...reviews.filter((review) => review.rating >= GOOD_RATING).map((review) => review.service),
  ];
  const likedTypes =
    likedIds.length > 0 ? await Service.distinct('type', { _id: { $in: likedIds } }) : [];
  const languages = new Set(
    shares.flatMap((share) => share.languages ?? []).map((language) => normalizeText(language)),
  );

  return {
    excludedIds: [...favoriteIds, ...reviews.map((review) => review.service)],
    context: {
      profile: user.profile ?? null,
      likedTypes: new Set(likedTypes),
      languages: [...languages].filter(Boolean),
    },
  };
}

/**
 * GET /api/destinations/:slug/recommandations?limit=6 (public, US3.6)
 * Services visibles de la destination classés par score (voir utils/recommendations.js).
 * Voyageur connecté : score adapté à son profil, ses favoris, ses avis et ses langues ;
 * ce qu'il a déjà en favori ou déjà noté est exclu. Autres cas : note et offres seulement.
 * → { items: [{ service, reasons }], personalized, profile }
 */
export async function listRecommendations(req, res) {
  const destination = await findDestinationBySlug(req.validated.params.slug);
  const { limit } = req.validated.query;
  const now = new Date();

  const personalized = req.user?.role === 'voyageur';
  const { excludedIds = [], context = {} } = personalized
    ? await travelerContext(req.user, now)
    : {};

  // hidden: false → le hook du modèle exclut aussi les services masqués par l'administrateur.
  const services = await Service.find({
    destination: destination._id,
    hidden: false,
    ...(excludedIds.length > 0 && { _id: { $nin: excludedIds } }),
  })
    .select(SERVICE_CARD_FIELDS)
    .populate('destination', 'name slug region')
    .lean();

  const offersByService = await activeOffersByService(
    services.map((service) => service._id),
    now,
  );
  const ranked = rankRecommendations(services, { offersByService, context, limit, now });

  res.json({
    items: ranked.map(({ service, reasons }) => ({ service, reasons })),
    personalized,
    profile: personalized ? (req.user.profile ?? null) : null,
  });
}
