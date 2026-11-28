import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import app from '../src/app.js';
import { Destination, Favorite, Offer, Review, Service, TripShare } from '../src/models/index.js';
import { authHeader, createUser } from './helpers.js';

const point = (lng, lat) => ({ type: 'Point', coordinates: [lng, lat] });
const DAY = 24 * 60 * 60 * 1000;
const daysFromNow = (days) => new Date(Date.now() + days * DAY);

let djerba;
let provider;
let services;

const url = (slug = 'djerba', query = '') => `/api/destinations/${slug}/recommandations${query}`;
const names = (res) => res.body.items.map((item) => item.service.name);

beforeEach(async () => {
  djerba = await Destination.create({
    name: 'Djerba',
    region: 'Médenine',
    location: point(10.8575, 33.8758),
  });
  const tozeur = await Destination.create({
    name: 'Tozeur',
    region: 'Tozeur',
    location: point(8.1335, 33.9197),
  });
  provider = await createUser({ role: 'prestataire' });

  const base = {
    destination: djerba._id,
    provider: provider._id,
    location: point(10.86, 33.88),
    price: { amount: 50, unit: 'personne' },
  };
  const list = await Service.create([
    { ...base, type: 'guide', name: 'Guide Yasmine', languages: ['arabe', 'Anglais'] },
    {
      ...base,
      type: 'hebergement',
      name: 'Dar Bien Noté',
      ratingAverage: 4.7,
      ratingCount: 6,
      price: { amount: 120, unit: 'nuit' },
    },
    { ...base, type: 'activite', name: 'Visite gratuite', free: true, price: undefined },
    {
      ...base,
      type: 'restaurant',
      name: 'Petit resto',
      cuisine: 'Tunisienne',
      price: { amount: 15, unit: 'repas' },
    },
    {
      ...base,
      type: 'restaurant',
      name: 'Grand resto',
      cuisine: 'Poisson',
      price: { amount: 80, unit: 'repas' },
    },
    {
      ...base,
      type: 'activite',
      name: 'Masqué prestataire',
      hidden: true,
      ratingAverage: 5,
      ratingCount: 30,
    },
    {
      ...base,
      type: 'activite',
      name: 'Masqué admin',
      hiddenByAdmin: true,
      ratingAverage: 5,
      ratingCount: 30,
    },
    {
      ...base,
      type: 'evenement',
      name: 'Festival passé',
      event: { eventType: 'festival', startDate: daysFromNow(-10), endDate: daysFromNow(-8) },
    },
    {
      ...base,
      destination: tozeur._id,
      type: 'activite',
      name: 'À Tozeur',
      ratingAverage: 5,
      ratingCount: 20,
    },
  ]);
  services = Object.fromEntries(list.map((service) => [service.name, service]));

  await Offer.create({
    service: services['Grand resto']._id,
    title: 'Menu du soir -20 %',
    discountPercent: 20,
    startDate: daysFromNow(-1),
    endDate: daysFromNow(10),
  });
});

describe('US3.6 — GET /api/destinations/:slug/recommandations (visiteur)', () => {
  it('classe les services visibles de la destination par note et offres, avec les raisons', async () => {
    const res = await request(app).get(url());

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ personalized: false, profile: null });
    expect(names(res)[0]).toBe('Dar Bien Noté');
    expect(names(res)[1]).toBe('Grand resto');

    const [dar, promo] = res.body.items;
    expect(dar.reasons).toEqual(['Bien noté (4,7/5)']);
    expect(promo.reasons).toEqual(['Promo en cours']);
    expect(promo.service.activeOffer).toMatchObject({
      title: 'Menu du soir -20 %',
      discountPercent: 20,
    });
    expect(dar.service.destination).toMatchObject({ name: 'Djerba', slug: 'djerba' });
    // Pas de raison liée au profil pour un visiteur.
    expect(res.body.items.flatMap((item) => item.reasons)).not.toContain('Gratuit');
  });

  it('exclut les services masqués (prestataire ou admin), les autres destinations et les événements passés', async () => {
    const res = await request(app).get(url('djerba', '?limit=20'));

    expect(res.status).toBe(200);
    expect(names(res)).toHaveLength(5);
    for (const name of ['Masqué prestataire', 'Masqué admin', 'À Tozeur', 'Festival passé']) {
      expect(names(res)).not.toContain(name);
    }
  });

  it('respecte ?limit (6 par défaut)', async () => {
    const res = await request(app).get(url('djerba', '?limit=2'));
    expect(res.body.items).toHaveLength(2);
  });

  it('refuse une limite invalide (400, message en français)', async () => {
    const res = await request(app).get(url('djerba', '?limit=50'));
    expect(res.status).toBe(400);
    expect(res.body.details[0]).toMatchObject({ field: 'limit' });
    expect(res.body.details[0].message).toMatch(/entre 1 et 20/);
  });

  it('destination inconnue → 404', async () => {
    const res = await request(app).get(url('atlantide'));
    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Destination introuvable.');
  });

  it('un token invalide est traité comme un visiteur (route publique)', async () => {
    const res = await request(app).get(url()).set('Authorization', 'Bearer pas-un-token');
    expect(res.status).toBe(200);
    expect(res.body.personalized).toBe(false);
  });

  it('prestataire et admin : classement sans personnalisation', async () => {
    const admin = await createUser({ role: 'admin' });
    const visitor = await request(app).get(url());

    for (const user of [provider, admin]) {
      const res = await request(app).get(url()).set(authHeader(user));
      expect(res.body.personalized).toBe(false);
      expect(names(res)).toEqual(names(visitor));
    }
  });
});

describe('US3.6 — recommandations personnalisées (voyageur)', () => {
  it("étudiant et touriste n'obtiennent pas le même ordre", async () => {
    const student = await createUser({ profile: 'etudiant' });
    const tourist = await createUser({ profile: 'touriste' });

    const studentRes = await request(app).get(url()).set(authHeader(student));
    const touristRes = await request(app).get(url()).set(authHeader(tourist));

    expect(studentRes.body).toMatchObject({ personalized: true, profile: 'etudiant' });
    expect(touristRes.body).toMatchObject({ personalized: true, profile: 'touriste' });
    expect(names(studentRes)).not.toEqual(names(touristRes));

    // Étudiant : le gratuit et la promo passent devant l'hébergement cher mais bien noté.
    const studentNames = names(studentRes);
    expect(studentNames.slice(0, 2).sort()).toEqual(['Grand resto', 'Visite gratuite']);
    expect(studentNames.indexOf('Visite gratuite')).toBeLessThan(
      studentNames.indexOf('Dar Bien Noté'),
    );
    const freeVisit = studentRes.body.items.find((item) => item.service.name === 'Visite gratuite');
    expect(freeVisit.reasons).toEqual(['Gratuit', 'Adapté aux étudiants']);
    const cheap = studentRes.body.items.find((item) => item.service.name === 'Petit resto');
    expect(cheap.reasons).toEqual(['Petit prix', 'Adapté aux étudiants']);

    // Touriste : l'hébergement bien noté passe en tête.
    expect(names(touristRes)[0]).toBe('Dar Bien Noté');
    const touristDar = touristRes.body.items[0];
    expect(touristDar.reasons).toEqual(['Bien noté (4,7/5)', 'Adapté aux touristes']);
  });

  it('exclut ses favoris et les services déjà notés, et favorise les types aimés', async () => {
    const traveler = await createUser({ profile: 'resident' });
    await Favorite.create({ user: traveler._id, service: services['Dar Bien Noté']._id });
    await Review.create({ service: services['Petit resto']._id, author: traveler._id, rating: 5 });

    const res = await request(app).get(url('djerba', '?limit=20')).set(authHeader(traveler));

    expect(res.status).toBe(200);
    expect(names(res)).not.toContain('Dar Bien Noté');
    expect(names(res)).not.toContain('Petit resto');
    // Restaurant noté 5/5 → « Vous aimez les restaurants » sur l'autre restaurant.
    const grandResto = res.body.items.find((item) => item.service.name === 'Grand resto');
    expect(grandResto.reasons).toEqual([
      'Promo en cours',
      'Adapté aux résidents',
      'Vous aimez les restaurants',
    ]);
    expect(names(res)[0]).toBe('Grand resto');
  });

  it('guide : bonus si une de ses langues figure dans le partage de voyage en cours', async () => {
    const traveler = await createUser({ profile: 'etudiant' });
    const before = await request(app).get(url('djerba', '?limit=20')).set(authHeader(traveler));
    const guideBefore = before.body.items.find((item) => item.service.name === 'Guide Yasmine');
    expect(guideBefore.reasons).toEqual([]);

    await TripShare.create({
      user: traveler._id,
      destination: djerba._id,
      startDate: daysFromNow(2),
      endDate: daysFromNow(6),
      languages: ['anglais'],
    });
    const after = await request(app).get(url('djerba', '?limit=20')).set(authHeader(traveler));
    const guideAfter = after.body.items.find((item) => item.service.name === 'Guide Yasmine');
    expect(guideAfter.reasons).toEqual(['Parle anglais']);
    expect(names(after).indexOf('Guide Yasmine')).toBeLessThan(
      names(before).indexOf('Guide Yasmine'),
    );
  });

  it('voyageur sans profil : personnalisé (favoris, avis) mais profile null', async () => {
    const traveler = await createUser({ profile: undefined });
    const res = await request(app).get(url()).set(authHeader(traveler));

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ personalized: true, profile: null });
    expect(res.body.items.flatMap((item) => item.reasons)).not.toContain('Gratuit');
  });

  it("ne renvoie jamais l'e-mail ni les champs internes du prestataire", async () => {
    const res = await request(app).get(url());
    const [first] = res.body.items;
    expect(first.service).not.toHaveProperty('provider');
    expect(JSON.stringify(res.body)).not.toContain('@example.com');
  });
});
