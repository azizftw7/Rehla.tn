import { Offer } from '../models/index.js';

/** Filtre des offres en cours : startDate ≤ maintenant ≤ endDate. */
export function activeOfferFilter(now = new Date()) {
  return { startDate: { $lte: now }, endDate: { $gte: now } };
}

/**
 * Offre active principale de chaque service (celle qui se termine le plus tôt), pour le badge
 * promo de ServiceCard (US5.2). → Map(id du service → { _id, title, discountPercent,
 * discountedPrice, endDate })
 */
export async function activeOffersByService(serviceIds, now = new Date()) {
  const byService = new Map();
  if (serviceIds.length === 0) return byService;

  const offers = await Offer.find({ service: { $in: serviceIds }, ...activeOfferFilter(now) })
    .select('service title discountPercent discountedPrice endDate')
    .sort({ endDate: 1 });

  for (const offer of offers) {
    const key = String(offer.service);
    if (!byService.has(key)) {
      byService.set(key, {
        _id: offer._id,
        title: offer.title,
        discountPercent: offer.discountPercent ?? null,
        discountedPrice: offer.discountedPrice ?? null,
        endDate: offer.endDate,
      });
    }
  }
  return byService;
}
