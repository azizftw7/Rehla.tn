import { Offer, Service } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import { paginate } from '../utils/pagination.js';

function getOfferStatus(offer, now = new Date()) {
  if (offer.endDate < now) return 'expired';
  if (offer.startDate > now) return 'upcoming';
  return 'active';
}

function toProviderOffer(offer, service, now = new Date()) {
  const doc = offer.toObject ? offer.toObject() : offer;
  return {
    _id: doc._id,
    title: doc.title,
    discountPercent: doc.discountPercent ?? null,
    discountedPrice: doc.discountedPrice ?? null,
    startDate: doc.startDate,
    endDate: doc.endDate,
    status: getOfferStatus(doc, now),
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
    service: service
      ? {
          _id: service._id,
          name: service.name,
          type: service.type,
          free: Boolean(service.free),
          price: service.price ?? null,
          hidden: Boolean(service.hidden || service.hiddenByAdmin),
        }
      : null,
  };
}

async function assertOwnService(serviceId, providerId) {
  const service = await Service.findById(serviceId).select(
    'provider name type free price hidden hiddenByAdmin',
  );
  if (!service) {
    throw ApiError.notFound('Service introuvable.');
  }
  if (!service.provider.equals(providerId)) {
    throw ApiError.forbidden('Vous ne pouvez associer une offre qu’à vos propres services.');
  }
  return service;
}

async function findOwnOffer(offerId, providerId) {
  const offer = await Offer.findById(offerId);
  if (!offer) {
    throw ApiError.notFound('Offre introuvable.');
  }
  const service = await Service.findById(offer.service).select(
    'provider name type free price hidden hiddenByAdmin',
  );
  if (!service?.provider.equals(providerId)) {
    throw ApiError.forbidden('Vous ne pouvez gérer que les offres associées à vos services.');
  }
  return { offer, service };
}

export async function listOwnOffers(req, res) {
  const { page, limit, status } = req.validated.query;
  const ownServices = await Service.find({ provider: req.user._id }).select(
    'name type free price hidden hiddenByAdmin',
  );
  const serviceMap = new Map(ownServices.map((s) => [String(s._id), s]));
  const serviceIds = ownServices.map((s) => s._id);

  if (serviceIds.length === 0) {
    return res.json({ items: [], total: 0, page, pages: 0 });
  }

  const now = new Date();
  const filter = { service: { $in: serviceIds } };
  if (status === 'active') {
    filter.startDate = { $lte: now };
    filter.endDate = { $gte: now };
  } else if (status === 'upcoming') {
    filter.startDate = { $gt: now };
  } else if (status === 'expired') {
    filter.endDate = { $lt: now };
  }

  const result = await paginate(Offer, filter, {
    page,
    limit,
    sort: { endDate: 1, createdAt: -1, _id: -1 },
  });

  res.json({
    ...result,
    items: result.items.map((offer) =>
      toProviderOffer(offer, serviceMap.get(String(offer.service)), now),
    ),
  });
}

export async function createOffer(req, res) {
  const data = req.validated.body;
  const service = await assertOwnService(data.service, req.user._id);

  const offer = await Offer.create({
    service: service._id,
    title: data.title,
    discountPercent: data.discountPercent,
    discountedPrice: data.discountedPrice,
    startDate: data.startDate,
    endDate: data.endDate,
  });

  res.status(201).json({ offer: toProviderOffer(offer, service) });
}

export async function updateOffer(req, res) {
  const data = req.validated.body;
  const { offer } = await findOwnOffer(req.validated.params.id, req.user._id);
  const service = await assertOwnService(data.service, req.user._id);

  offer.service = service._id;
  offer.title = data.title;
  offer.discountPercent = data.discountPercent;
  offer.discountedPrice = data.discountedPrice;
  offer.startDate = data.startDate;
  offer.endDate = data.endDate;
  await offer.save();

  res.json({ offer: toProviderOffer(offer, service) });
}

export async function deleteOffer(req, res) {
  const { offer } = await findOwnOffer(req.validated.params.id, req.user._id);
  await offer.deleteOne();
  res.status(204).end();
}
export async function listPublicOffers(req, res) {
  const { page, limit, destination, type } = req.validated.query;

  const serviceFilter = {
    hidden: false,
    hiddenByAdmin: { $ne: true },
  };
  if (destination) serviceFilter.destination = destination;
  if (type) serviceFilter.type = type;

  const visibleServices = await Service.find(serviceFilter)
    .select('name type free price photos destination ratingAverage ratingCount')
    .populate('destination', 'name slug region');

  if (visibleServices.length === 0) {
    return res.json({ items: [], total: 0, page, pages: 0 });
  }

  const serviceMap = new Map(visibleServices.map((s) => [String(s._id), s]));
  const now = new Date();

  const result = await paginate(
    Offer,
    {
      service: { $in: visibleServices.map((s) => s._id) },
      startDate: { $lte: now },
      endDate: { $gte: now },
    },
    {
      page,
      limit,
      sort: { endDate: 1, createdAt: -1, _id: -1 },
    },
  );

  res.json({
    ...result,
    items: result.items.map((offer) => {
      const doc = offer.toObject ? offer.toObject() : offer;
      return {
        _id: doc._id,
        title: doc.title,
        discountPercent: doc.discountPercent ?? null,
        discountedPrice: doc.discountedPrice ?? null,
        startDate: doc.startDate,
        endDate: doc.endDate,
        service: serviceMap.get(String(doc.service)) ?? null,
      };
    }),
  });
}
