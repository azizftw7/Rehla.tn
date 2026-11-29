import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import app from '../src/app.js';
import { Destination, Offer, Service } from '../src/models/index.js';
import { createUser } from './helpers.js';

const point = (lng, lat) => ({ type: 'Point', coordinates: [lng, lat] });
const dayOffset = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);

describe('Consultation publique des offres et promotions (US5.2)', () => {
  let destMahdia;
  let destDjerba;
  let serviceMahdia;
  let serviceDjerba;
  let hiddenService;

  beforeEach(async () => {
    const provider = await createUser({
      name: 'Prestataire Promo',
      email: 'promo.public@rehla.tn',
      role: 'prestataire',
      providerApproved: true,
    });

    destMahdia = await Destination.create({
      name: 'Mahdia',
      region: 'Mahdia',
      description: 'Ville côtière tunisienne.',
      location: point(11.0622, 35.5047),
    });

    destDjerba = await Destination.create({
      name: 'Djerba',
      region: 'Médenine',
      description: 'Île tunisienne.',
      location: point(10.8575, 33.8076),
    });

    serviceMahdia = await Service.create({
      provider: provider._id,
      destination: destMahdia._id,
      type: 'hebergement',
      name: 'Dar Mahdia',
      description: 'Maison traditionnelle en bord de mer.',
      address: 'Zone touristique, Mahdia',
      location: point(11.0622, 35.5047),
      price: { amount: 140, unit: 'nuit' },
    });

    serviceDjerba = await Service.create({
      provider: provider._id,
      destination: destDjerba._id,
      type: 'activite',
      name: 'Balade Djerba',
      description: 'Sortie en mer autour de Djerba.',
      address: 'Houmt Souk, Djerba',
      location: point(10.8575, 33.8076),
      price: { amount: 60, unit: 'personne' },
    });

    hiddenService = await Service.create({
      provider: provider._id,
      destination: destMahdia._id,
      type: 'restaurant',
      name: 'Service Masqué',
      description: 'Restaurant masqué.',
      address: 'Médina, Mahdia',
      location: point(11.0622, 35.5047),
      price: { amount: 40, unit: 'repas' },
      hidden: true,
    });
  });

  it('liste uniquement les offres actives de services visibles et filtre par destination ou type', async () => {
    await Offer.create([
      {
        service: serviceMahdia._id,
        title: 'Promo Mahdia -20%',
        discountPercent: 20,
        startDate: dayOffset(-2),
        endDate: dayOffset(5),
      },
      {
        service: serviceDjerba._id,
        title: 'Tarif Djerba réduit',
        discountedPrice: 45,
        startDate: dayOffset(-1),
        endDate: dayOffset(10),
      },
      {
        service: serviceMahdia._id,
        title: 'Offre expirée',
        discountPercent: 10,
        startDate: dayOffset(-10),
        endDate: dayOffset(-2),
      },
      {
        service: serviceMahdia._id,
        title: 'Offre future',
        discountPercent: 15,
        startDate: dayOffset(3),
        endDate: dayOffset(8),
      },
      {
        service: hiddenService._id,
        title: 'Offre service masqué',
        discountPercent: 30,
        startDate: dayOffset(-1),
        endDate: dayOffset(4),
      },
    ]);

    const res = await request(app).get('/api/offers');
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(2);
    expect(res.body.items.map((o) => o.title)).toEqual([
      'Promo Mahdia -20%',
      'Tarif Djerba réduit',
    ]);
    expect(res.body.items[0].service.name).toBe('Dar Mahdia');
    expect(res.body.items[0].service.destination.name).toBe('Mahdia');

    const byDest = await request(app).get(`/api/offers?destination=${destDjerba._id}`);
    expect(byDest.status).toBe(200);
    expect(byDest.body.total).toBe(1);
    expect(byDest.body.items[0].title).toBe('Tarif Djerba réduit');

    const byType = await request(app).get('/api/offers?type=hebergement');
    expect(byType.status).toBe(200);
    expect(byType.body.total).toBe(1);
    expect(byType.body.items[0].title).toBe('Promo Mahdia -20%');
  });

  it('associe activeOffer aux services sur GET /api/services et filtre avec ?hasOffer=true', async () => {
    await Offer.create({
      service: serviceMahdia._id,
      title: 'Offre automne',
      discountPercent: 25,
      startDate: dayOffset(-1),
      endDate: dayOffset(6),
    });

    const allRes = await request(app).get('/api/services');
    expect(allRes.status).toBe(200);
    const mahdiaItem = allRes.body.items.find((s) => s.name === 'Dar Mahdia');
    const djerbaItem = allRes.body.items.find((s) => s.name === 'Balade Djerba');
    expect(mahdiaItem.activeOffer).toMatchObject({
      title: 'Offre automne',
      discountPercent: 25,
    });
    expect(djerbaItem.activeOffer).toBeNull();

    const promoOnly = await request(app).get('/api/services?hasOffer=true');
    expect(promoOnly.status).toBe(200);
    expect(promoOnly.body.total).toBe(1);
    expect(promoOnly.body.items[0].name).toBe('Dar Mahdia');
  });
});
