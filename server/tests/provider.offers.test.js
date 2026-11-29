import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import app from '../src/app.js';
import { Destination, Offer, Service } from '../src/models/index.js';
import { authHeader, createUser } from './helpers.js';

const point = (lng, lat) => ({ type: 'Point', coordinates: [lng, lat] });
const UNKNOWN_ID = '64b7f0c2a1b2c3d4e5f60718';

const daysFromNow = (days) => {
  const date = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  return date.toISOString().slice(0, 10);
};

let provider;
let otherProvider;
let pendingProvider;
let traveler;
let dar;
let otherService;

beforeEach(async () => {
  const djerba = await Destination.create({
    name: 'Djerba',
    region: 'Médenine',
    location: point(10.8575, 33.8758),
  });

  provider = await createUser({ role: 'prestataire' });
  otherProvider = await createUser({ role: 'prestataire' });
  pendingProvider = await createUser({
    role: 'prestataire',
    provider: {
      businessName: 'En attente',
      activityType: 'hebergement',
      city: 'Sfax',
      phone: '+216 70 000 001',
      approval: 'en_attente',
    },
  });
  traveler = await createUser({ role: 'voyageur' });

  const base = {
    type: 'hebergement',
    destination: djerba._id,
    location: point(10.86, 33.88),
    price: { amount: 120, unit: 'nuit' },
  };
  [dar, otherService] = await Service.create([
    { ...base, name: 'Dar Yasmine', provider: provider._id },
    { ...base, name: 'Hôtel voisin', provider: otherProvider._id },
  ]);
});

describe('US6.3 — POST /api/provider/offers (publication)', () => {
  it('publie une offre avec pourcentage de réduction sur un de ses services', async () => {
    const res = await request(app)
      .post('/api/provider/offers')
      .set(authHeader(provider))
      .send({
        service: String(dar._id),
        title: "Séjour d'hiver : -15 %",
        discountPercent: 15,
        startDate: daysFromNow(-1),
        endDate: daysFromNow(14),
      });

    expect(res.status).toBe(201);
    expect(res.body.offer.title).toBe("Séjour d'hiver : -15 %");
    expect(res.body.offer.discountPercent).toBe(15);
    expect(res.body.offer.discountedPrice).toBeNull();
    expect(res.body.offer.status).toBe('active');
    expect(res.body.offer.service.name).toBe('Dar Yasmine');
  });

  it('publie une offre avec prix réduit fixe', async () => {
    const res = await request(app)
      .post('/api/provider/offers')
      .set(authHeader(provider))
      .send({
        service: String(dar._id),
        title: 'Tarif week-end',
        discountedPrice: 95,
        startDate: daysFromNow(3),
        endDate: daysFromNow(10),
      });

    expect(res.status).toBe(201);
    expect(res.body.offer.discountedPrice).toBe(95);
    expect(res.body.offer.discountPercent).toBeNull();
    expect(res.body.offer.status).toBe('upcoming');
  });

  it('rejette une offre si ni pourcentage ni prix réduit ne sont fournis, ou si les deux sont fournis', async () => {
    const neither = await request(app)
      .post('/api/provider/offers')
      .set(authHeader(provider))
      .send({
        service: String(dar._id),
        title: 'Sans réduction',
        startDate: daysFromNow(1),
        endDate: daysFromNow(5),
      });
    expect(neither.status).toBe(400);

    const both = await request(app)
      .post('/api/provider/offers')
      .set(authHeader(provider))
      .send({
        service: String(dar._id),
        title: 'Deux réductions',
        discountPercent: 10,
        discountedPrice: 90,
        startDate: daysFromNow(1),
        endDate: daysFromNow(5),
      });
    expect(both.status).toBe(400);
  });

  it('rejette une date de fin antérieure à la date de début', async () => {
    const res = await request(app)
      .post('/api/provider/offers')
      .set(authHeader(provider))
      .send({
        service: String(dar._id),
        title: 'Dates inversées',
        discountPercent: 20,
        startDate: daysFromNow(10),
        endDate: daysFromNow(2),
      });

    expect(res.status).toBe(400);
  });

  it("interdit d'associer une offre au service d'un autre prestataire (403) ou inexistant (404)", async () => {
    const forbidden = await request(app)
      .post('/api/provider/offers')
      .set(authHeader(provider))
      .send({
        service: String(otherService._id),
        title: 'Offre non autorisée',
        discountPercent: 10,
        startDate: daysFromNow(1),
        endDate: daysFromNow(5),
      });
    expect(forbidden.status).toBe(403);

    const notFound = await request(app)
      .post('/api/provider/offers')
      .set(authHeader(provider))
      .send({
        service: UNKNOWN_ID,
        title: 'Service inconnu',
        discountPercent: 10,
        startDate: daysFromNow(1),
        endDate: daysFromNow(5),
      });
    expect(notFound.status).toBe(404);
  });

  it('refuse les voyageurs et les prestataires en attente de validation', async () => {
    const payload = {
      service: String(dar._id),
      title: 'Promo',
      discountPercent: 10,
      startDate: daysFromNow(1),
      endDate: daysFromNow(5),
    };

    const asTraveler = await request(app)
      .post('/api/provider/offers')
      .set(authHeader(traveler))
      .send(payload);
    expect(asTraveler.status).toBe(403);

    const asPending = await request(app)
      .post('/api/provider/offers')
      .set(authHeader(pendingProvider))
      .send(payload);
    expect(asPending.status).toBe(403);
  });
});

describe('US6.3 — GET, PUT, DELETE /api/provider/offers', () => {
  it('liste uniquement les offres du prestataire connecté et filtre par statut', async () => {
    await Offer.create([
      {
        service: dar._id,
        title: 'Offre active',
        discountPercent: 15,
        startDate: new Date(Date.now() - 86400000),
        endDate: new Date(Date.now() + 86400000 * 5),
      },
      {
        service: dar._id,
        title: 'Offre expirée',
        discountedPrice: 80,
        startDate: new Date(Date.now() - 86400000 * 10),
        endDate: new Date(Date.now() - 86400000 * 2),
      },
      {
        service: otherService._id,
        title: 'Offre concurrente',
        discountPercent: 25,
        startDate: new Date(Date.now() - 86400000),
        endDate: new Date(Date.now() + 86400000 * 5),
      },
    ]);

    const all = await request(app).get('/api/provider/offers').set(authHeader(provider));
    expect(all.status).toBe(200);
    expect(all.body.total).toBe(2);

    const activeOnly = await request(app)
      .get('/api/provider/offers?status=active')
      .set(authHeader(provider));
    expect(activeOnly.status).toBe(200);
    expect(activeOnly.body.items).toHaveLength(1);
    expect(activeOnly.body.items[0].title).toBe('Offre active');
  });

  it('modifie et supprime une offre propre, et bloque la modification d’une offre tierce', async () => {
    const ownOffer = await Offer.create({
      service: dar._id,
      title: 'Ancien titre',
      discountPercent: 10,
      startDate: new Date(Date.now() - 86400000),
      endDate: new Date(Date.now() + 86400000 * 5),
    });
    const otherOffer = await Offer.create({
      service: otherService._id,
      title: 'Offre tierce',
      discountPercent: 10,
      startDate: new Date(Date.now() - 86400000),
      endDate: new Date(Date.now() + 86400000 * 5),
    });

    const forbiddenUpdate = await request(app)
      .put(`/api/provider/offers/${otherOffer._id}`)
      .set(authHeader(provider))
      .send({
        service: String(otherService._id),
        title: 'Piratage',
        discountPercent: 50,
        startDate: daysFromNow(1),
        endDate: daysFromNow(3),
      });
    expect(forbiddenUpdate.status).toBe(403);

    const updated = await request(app)
      .put(`/api/provider/offers/${ownOffer._id}`)
      .set(authHeader(provider))
      .send({
        service: String(dar._id),
        title: 'Nouveau titre',
        discountedPrice: 85,
        startDate: daysFromNow(1),
        endDate: daysFromNow(7),
      });
    expect(updated.status).toBe(200);
    expect(updated.body.offer.title).toBe('Nouveau titre');
    expect(updated.body.offer.discountedPrice).toBe(85);
    expect(updated.body.offer.discountPercent).toBeNull();

    const deleted = await request(app)
      .delete(`/api/provider/offers/${ownOffer._id}`)
      .set(authHeader(provider));
    expect(deleted.status).toBe(204);
    expect(await Offer.findById(ownOffer._id)).toBeNull();
  });
});
