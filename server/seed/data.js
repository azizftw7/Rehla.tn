// Données de démonstration (développement uniquement).
// Tous les noms d'établissements, de prestataires et de guides sont FICTIFS.
// Les références entre objets passent par des clés (ex. destination: 'djerba') résolues par seed.js.

import { GOVERNORATES } from '../src/data/governorates.js';

const point = (lng, lat) => ({ type: 'Point', coordinates: [lng, lat] });

// Date relative au jour du seed (pour qu'une offre de démo soit toujours en cours).
const daysFromNow = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);

// Le mot de passe des comptes vient de SEED_DEMO_PASSWORD (voir .env.example).
export const users = [
  { key: 'admin', name: 'Admin Rehla', email: 'admin@demo.rehla.tn', role: 'admin' },
  {
    key: 'prestataire1',
    name: 'Nour Ben Salem',
    email: 'prestataire1@demo.rehla.tn',
    role: 'prestataire',
    provider: {
      businessName: 'Nour Évasions',
      activityType: 'hebergement',
      // US2.4 : la ville est choisie dans la liste des gouvernorats.
      city: 'Médenine',
      phone: '+216 00 000 101',
      approval: 'approuve',
    },
  },
  {
    key: 'prestataire2',
    name: 'Karim Jlassi',
    email: 'prestataire2@demo.rehla.tn',
    role: 'prestataire',
    provider: {
      businessName: 'Sahara Lumière Services',
      activityType: 'activite',
      city: 'Tozeur',
      phone: '+216 00 000 202',
      approval: 'approuve',
    },
  },
  // Demande prestataire à valider par l'administrateur (démo de l'US7.1).
  {
    key: 'prestataire3',
    name: 'Sami Gharbi',
    email: 'prestataire3@demo.rehla.tn',
    role: 'prestataire',
    provider: {
      businessName: 'Dar Yasmine Kerkennah',
      activityType: 'hebergement',
      city: 'Sfax',
      phone: '+216 00 000 303',
      approval: 'en_attente',
    },
  },
  {
    key: 'voyageur1',
    name: 'Amel Trabelsi',
    email: 'voyageur1@demo.rehla.tn',
    role: 'voyageur',
    profile: 'etudiant',
  },
  {
    key: 'voyageur2',
    name: 'Youssef Haddad',
    email: 'voyageur2@demo.rehla.tn',
    role: 'voyageur',
    profile: 'resident',
  },
  {
    key: 'voyageur3',
    name: 'Claire Martin',
    email: 'voyageur3@demo.rehla.tn',
    role: 'voyageur',
    profile: 'touriste',
  },
  // Sprint 3 : plus de voyageurs pour la pagination des avis (US3.5) et les co-voyageurs (US5.4).
  {
    key: 'voyageur4',
    name: 'Mehdi Jaziri',
    email: 'voyageur4@demo.rehla.tn',
    role: 'voyageur',
    profile: 'etudiant',
  },
  {
    key: 'voyageur5',
    name: 'Sofia Rossi',
    email: 'voyageur5@demo.rehla.tn',
    role: 'voyageur',
    profile: 'touriste',
  },
  {
    key: 'voyageur6',
    name: 'Nour Ayari',
    email: 'voyageur6@demo.rehla.tn',
    role: 'voyageur',
    profile: 'resident',
  },
];

/** Description courte du chef-lieu de chaque gouvernorat (sans nom de commerce). */
const CAPITAL_DESCRIPTIONS = {
  ariana:
    'Ville au nord de Tunis, connue pour ses roses et ses jardins, près de la lagune de Raoued.',
  beja: 'Ville du Nord-Ouest au cœur des plaines à blé, avec sa médina ; le site antique de Dougga est tout proche.',
  'ben-arous':
    'Au sud de Tunis, entre les vignobles de la plaine de Mornag et le parc national du Bou Kornine.',
  bizerte:
    'Ville portuaire du Nord avec son vieux port, sa kasbah et ses plages sur la Méditerranée.',
  gabes: 'Oasis au bord de la mer, entre palmeraie et golfe, réputée pour son marché au henné.',
  gafsa: 'Ville du Sud-Ouest aux bassins romains, point de départ vers les oasis de montagne.',
  jendouba:
    'Ville du Nord-Ouest proche du site antique de Bulla Regia et de ses maisons souterraines.',
  kairouan:
    "Ville sainte inscrite au patrimoine mondial de l'UNESCO : Grande Mosquée, médina et tapis.",
  kasserine:
    'Ville des hautes steppes au pied du djebel Chambi, plus haut sommet du pays, près de Sbeïtla.',
  kebili:
    'Oasis du Nefzaoua au bord du chott el-Jérid, réputée pour ses dattes, à deux pas de Douz.',
  'le-kef':
    'Ville perchée du Nord-Ouest avec sa kasbah, sa médina et de larges vues sur le Haut Tell.',
  mahdia:
    'Presqu’île du Sahel aux plages de sable blanc, avec la porte Skifa el-Kahla et sa médina.',
  'la-manouba':
    'À l’ouest de Tunis, entre plaines agricoles et anciens palais, près de la vallée de la Medjerda.',
  medenine:
    'Ville du Sud-Est connue pour ses ksour, anciens greniers fortifiés, sur la route de Djerba.',
  monastir: 'Ville côtière du Sahel avec son ribat face à la mer, sa marina et ses plages.',
  nabeul:
    'Capitale du cap Bon, réputée pour sa poterie, ses agrumes et ses plages, près de Hammamet.',
  sfax: 'Deuxième ville du pays : médina entourée de remparts et port d’embarquement pour Kerkennah.',
  'sidi-bouzid':
    'Ville du centre au cœur d’une grande région agricole : oliviers, amandiers et maraîchage.',
  siliana:
    'Ville du Haut Tell entourée de collines, proche du site antique de Makthar et de son barrage.',
  sousse: "Perle du Sahel : médina inscrite à l'UNESCO, ribat, port et longues plages de sable.",
  tataouine:
    'Porte du désert du Sud, entourée de ksour perchés comme Chenini et Ksar Ouled Soltane.',
  tunis:
    "La capitale : médina inscrite à l'UNESCO, souks, musée du Bardo et avenue Habib-Bourguiba.",
  zaghouan:
    'Au pied du djebel Zaghouan, avec le temple des Eaux, départ de l’aqueduc romain vers Carthage.',
};

/** Destinations des chefs-lieux (clé = slug du gouvernorat), sauf Tozeur déjà présente. */
function capitalDestinations() {
  return GOVERNORATES.filter((governorate) => governorate.slug !== 'tozeur').map(
    ({ name, slug, capital, coordinates }) => ({
      key: slug,
      name: capital,
      region: name,
      description: CAPITAL_DESCRIPTIONS[slug],
      location: point(...coordinates),
      coverImage: `https://placehold.co/1200x600?text=${encodeURIComponent(capital)}`,
    }),
  );
}

// Coordonnées réelles (centre-ville), au format GeoJSON [longitude, latitude].
export const destinations = [
  {
    key: 'djerba',
    name: 'Djerba',
    region: 'Médenine',
    description:
      'Île du golfe de Gabès connue pour ses plages, ses villages aux maisons blanches et le souk de Houmt Souk.',
    location: point(10.8575, 33.8758),
    coverImage: 'https://placehold.co/1200x600?text=Djerba',
  },
  {
    key: 'tozeur',
    name: 'Tozeur',
    region: 'Tozeur',
    description:
      'Porte du désert, au bord du chott el-Jérid : palmeraie, architecture de briques et excursions vers les oasis de montagne.',
    location: point(8.1335, 33.9197),
    coverImage: 'https://placehold.co/1200x600?text=Tozeur',
  },
  {
    key: 'sidi-bou-said',
    name: 'Sidi Bou Saïd',
    region: 'Tunis',
    description:
      'Village perché au-dessus du golfe de Tunis, célèbre pour ses maisons blanches aux portes bleues.',
    location: point(10.3417, 36.8687),
    coverImage: 'https://placehold.co/1200x600?text=Sidi+Bou+Said',
  },
  // US2.4 : le chef-lieu de chaque gouvernorat (Tozeur est déjà ci-dessus).
  ...capitalDestinations(),
];

export const services = [
  // --- Djerba ---
  {
    key: 'djerba-hebergement',
    type: 'hebergement',
    accommodationType: 'maison-hotes',
    name: 'Menzel des Palmes Bleues',
    description: "Maison d'hôtes de six chambres autour d'un patio, à dix minutes de la plage.",
    destination: 'djerba',
    provider: 'prestataire1',
    location: point(10.872, 33.861),
    address: 'Route de la plage, Djerba',
    price: { amount: 180, unit: 'nuit' },
    photos: ['https://placehold.co/800x500?text=Menzel+des+Palmes+Bleues'],
    contact: { phone: '+216 00 000 111', website: 'https://example.com/menzel-palmes-bleues' },
  },
  {
    key: 'djerba-restaurant',
    type: 'restaurant',
    name: 'Le Filet du Pêcheur Rêveur',
    description: 'Poissons du jour grillés et couscous au poisson, en terrasse.',
    destination: 'djerba',
    provider: 'prestataire1',
    location: point(10.859, 33.878),
    address: 'Port de Houmt Souk, Djerba',
    price: { amount: 45, unit: 'repas' },
    cuisine: 'Poissons et fruits de mer',
  },
  {
    key: 'djerba-activite',
    type: 'activite',
    name: 'Balade en kayak sur la lagune',
    description: 'Sortie de deux heures accompagnée, matériel fourni, débutants bienvenus.',
    destination: 'djerba',
    provider: 'prestataire1',
    location: point(10.98, 33.79),
    address: 'Lagune de Djerba',
    price: { amount: 60, unit: 'personne' },
    activityCategory: 'Sports nautiques',
  },
  {
    key: 'djerba-plage',
    type: 'activite',
    name: 'Plage de Sidi Mahrez',
    description:
      'Grande plage de sable fin aux eaux turquoise, idéale pour la baignade et la promenade.',
    destination: 'djerba',
    provider: 'prestataire1',
    location: point(11.005, 33.854),
    address: 'Zone touristique Midoun, Djerba',
    free: true,
    activityCategory: 'Plage',
  },
  {
    key: 'djerba-evenement',
    type: 'evenement',
    name: 'Nuit des conteurs de Houmt Souk',
    description: 'Contes traditionnels et musique sur la place du souk.',
    destination: 'djerba',
    provider: 'prestataire1',
    location: point(10.8578, 33.8762),
    address: 'Place du souk, Houmt Souk',
    free: true,
    event: {
      eventType: 'Fête locale',
      startDate: '2026-12-12',
      endDate: '2026-12-14',
      hours: '19h – 22h',
    },
  },
  {
    key: 'djerba-guide',
    type: 'guide',
    name: "Slim, guide de l'île",
    description:
      "Visite des villages de l'île, de la synagogue de la Ghriba et des ateliers de potiers.",
    destination: 'djerba',
    provider: 'prestataire1',
    location: point(10.8575, 33.8758),
    price: { amount: 80, unit: 'demi-journée' },
    languages: ['français', 'arabe', 'anglais'],
  },

  // --- Tozeur ---
  {
    key: 'tozeur-hebergement',
    type: 'hebergement',
    accommodationType: 'hotel',
    name: "Lodge Sable d'Or",
    description:
      'Chambres en briques ocre au cœur de la palmeraie, piscine et petit-déjeuner inclus.',
    destination: 'tozeur',
    provider: 'prestataire2',
    location: point(8.128, 33.911),
    address: 'Zone touristique, Tozeur',
    price: { amount: 220, unit: 'nuit' },
  },
  {
    key: 'tozeur-restaurant',
    type: 'restaurant',
    name: 'La Table des Dattiers',
    description: 'Cuisine du Sud tunisien : chorba, mloukhia et desserts aux dattes.',
    destination: 'tozeur',
    provider: 'prestataire2',
    location: point(8.135, 33.92),
    address: 'Avenue principale, Tozeur',
    price: { amount: 35, unit: 'repas' },
    cuisine: 'Tunisienne du Sud',
  },
  {
    key: 'tozeur-activite',
    type: 'activite',
    name: 'Randonnée chamelière dans les dunes',
    description: 'Départ en fin de journée pour admirer le coucher du soleil sur le désert.',
    destination: 'tozeur',
    provider: 'prestataire2',
    location: point(8.05, 33.95),
    price: { amount: 90, unit: 'personne' },
    activityCategory: 'Désert',
  },
  {
    key: 'tozeur-evenement',
    type: 'evenement',
    name: 'Soirée étoilée dans la palmeraie',
    description: "Observation des étoiles commentée et thé à la menthe autour d'un feu.",
    destination: 'tozeur',
    provider: 'prestataire2',
    location: point(8.14, 33.915),
    price: { amount: 25, unit: 'personne' },
    event: {
      eventType: 'Spectacle',
      startDate: '2026-11-20',
      endDate: '2026-11-20',
      hours: '20h – 23h',
    },
  },
  {
    // Événement passé : visible avec un filtre de période antérieur à aujourd'hui.
    key: 'tozeur-festival',
    type: 'evenement',
    name: 'Festival des palmeraies',
    description: 'Musiques du Sud, marché des artisans et courses de dromadaires.',
    destination: 'tozeur',
    provider: 'prestataire2',
    location: point(8.1345, 33.9178),
    address: 'Place Ibn Chabbat, Tozeur',
    price: { amount: 10, unit: 'entrée' },
    event: {
      eventType: 'Festival',
      startDate: '2026-10-16',
      endDate: '2026-10-18',
      hours: '10h – 23h',
    },
  },
  {
    key: 'tozeur-guide',
    type: 'guide',
    name: 'Hédi, guide du Djérid',
    description: 'Excursions vers Chebika, Tamerza et le chott el-Jérid.',
    destination: 'tozeur',
    provider: 'prestataire2',
    location: point(8.1335, 33.9197),
    price: { amount: 120, unit: 'journée' },
    languages: ['français', 'arabe', 'allemand'],
  },

  // --- Sidi Bou Saïd ---
  {
    key: 'sbs-hebergement',
    type: 'hebergement',
    accommodationType: 'dar',
    name: 'La Maison aux Volets Bleus',
    description: 'Quatre chambres avec vue sur le golfe, terrasse sur le toit.',
    destination: 'sidi-bou-said',
    provider: 'prestataire1',
    location: point(10.3425, 36.8694),
    address: 'Rue principale, Sidi Bou Saïd',
    price: { amount: 250, unit: 'nuit' },
  },
  {
    key: 'sbs-restaurant',
    type: 'restaurant',
    name: 'Terrasse du Jasmin Blanc',
    description: 'Cuisine méditerranéenne et pâtisseries tunisiennes face à la mer.',
    destination: 'sidi-bou-said',
    provider: 'prestataire1',
    location: point(10.3438, 36.8679),
    price: { amount: 60, unit: 'repas' },
    cuisine: 'Méditerranéenne',
  },
  {
    key: 'sbs-activite',
    type: 'activite',
    name: 'Atelier de peinture bleu et blanc',
    description: 'Initiation à la peinture des portes et moucharabiehs du village (2 h).',
    destination: 'sidi-bou-said',
    provider: 'prestataire2',
    location: point(10.3412, 36.8691),
    price: { amount: 50, unit: 'personne' },
    activityCategory: 'Culture et artisanat',
  },
  {
    key: 'sbs-evenement',
    type: 'evenement',
    name: 'Concert de malouf au coucher du soleil',
    description: 'Musique arabo-andalouse en plein air.',
    destination: 'sidi-bou-said',
    provider: 'prestataire2',
    location: point(10.3409, 36.8701),
    free: true,
    event: {
      eventType: 'Concert',
      startDate: '2027-01-09',
      endDate: '2027-01-09',
      hours: '17h – 19h',
    },
  },
  {
    key: 'sbs-guide',
    type: 'guide',
    name: 'Leïla, guide de Carthage et Sidi Bou Saïd',
    description: 'Visite du village puis des sites archéologiques de Carthage.',
    destination: 'sidi-bou-said',
    provider: 'prestataire2',
    location: point(10.3417, 36.8687),
    price: { amount: 100, unit: 'demi-journée' },
    languages: ['français', 'arabe', 'anglais', 'italien'],
  },
  // US4.2 : deux guides de plus, pour montrer le filtre par langue (espagnol, allemand…).
  {
    key: 'djerba-guide-villages',
    type: 'guide',
    name: 'Yasmine, guide des villages de l’île',
    description:
      'Erriadh, Guellala et ses potiers, la synagogue de la Ghriba : une journée à pied.',
    destination: 'djerba',
    provider: 'prestataire1',
    location: point(10.8622, 33.8156),
    price: { amount: 140, unit: 'journée' },
    languages: ['arabe', 'anglais', 'espagnol'],
  },
  {
    key: 'tozeur-guide-oasis',
    type: 'guide',
    name: 'Moncef, guide des oasis de montagne',
    description: 'Chebika, Tamerza et Midès en 4x4, avec arrêts photo au-dessus des canyons.',
    destination: 'tozeur',
    provider: 'prestataire2',
    location: point(8.1371, 33.9214),
    price: { amount: 180, unit: 'journée' },
    languages: ['arabe', 'français', 'allemand', 'italien'],
  },

  // --- US2.4 : nouveaux gouvernorats (noms fictifs) ---
  {
    key: 'sousse-hebergement',
    type: 'hebergement',
    accommodationType: 'dar',
    name: 'Dar Néroli du Sahel',
    description: 'Maison traditionnelle de cinq chambres dans la médina, terrasse sur les toits.',
    destination: 'sousse',
    provider: 'prestataire1',
    location: point(10.6375, 35.8272),
    address: 'Médina, Sousse',
    price: { amount: 150, unit: 'nuit' },
  },
  {
    key: 'sousse-activite',
    type: 'activite',
    name: 'Atelier de mosaïque du Sahel',
    description:
      'Initiation de deux heures à la mosaïque romaine, chaque participant repart avec sa pièce.',
    destination: 'sousse',
    provider: 'prestataire1',
    location: point(10.6389, 35.8245),
    address: 'Près du musée archéologique, Sousse',
    price: { amount: 50, unit: 'personne' },
    activityCategory: 'Artisanat',
  },
  {
    key: 'kairouan-restaurant',
    type: 'restaurant',
    name: 'Le Makroudh Rêveur',
    description: 'Cuisine kairouanaise et pâtisseries maison, à deux pas des remparts.',
    destination: 'kairouan',
    provider: 'prestataire2',
    location: point(10.1009, 35.6772),
    address: 'Avenue de la Médina, Kairouan',
    price: { amount: 30, unit: 'repas' },
    cuisine: 'Tunisienne',
  },
  {
    key: 'kairouan-activite',
    type: 'activite',
    name: 'Promenade des tapissiers',
    description: 'Visite à pied des ateliers de tissage de la médina, avec un artisan.',
    destination: 'kairouan',
    provider: 'prestataire2',
    location: point(10.0985, 35.6795),
    address: 'Médina, Kairouan',
    free: true,
    activityCategory: 'Culture',
  },
  {
    key: 'bizerte-hebergement',
    type: 'hebergement',
    accommodationType: 'appartement',
    name: 'Studios des Mouettes Rieuses',
    description: 'Studios lumineux avec vue sur le vieux port et les barques de pêcheurs.',
    destination: 'bizerte',
    provider: 'prestataire1',
    location: point(9.8705, 37.2741),
    address: 'Quai du vieux port, Bizerte',
    price: { amount: 120, unit: 'nuit' },
  },
  {
    key: 'nabeul-activite',
    type: 'activite',
    name: 'Atelier poterie du cap Bon',
    description: 'Tour de potier et décoration à la main, pour adultes et enfants.',
    destination: 'nabeul',
    provider: 'prestataire1',
    location: point(10.7318, 36.4561),
    address: 'Quartier des potiers, Nabeul',
    price: { amount: 40, unit: 'personne' },
    activityCategory: 'Artisanat',
  },
  {
    key: 'nabeul-evenement',
    type: 'evenement',
    name: 'Fête des agrumes du cap Bon',
    description: 'Marché de producteurs, dégustations et musique en plein air.',
    destination: 'nabeul',
    provider: 'prestataire1',
    location: point(10.7376, 36.4519),
    address: 'Place centrale, Nabeul',
    free: true,
    event: {
      eventType: 'Fête locale',
      startDate: '2027-03-20',
      endDate: '2027-03-22',
      hours: '10h – 19h',
    },
  },
  {
    key: 'le-kef-hebergement',
    type: 'hebergement',
    accommodationType: 'maison-hotes',
    name: 'Maison des Hauteurs du Tell',
    description: "Maison d'hôtes en pierre sous la kasbah, vue sur la plaine au lever du soleil.",
    destination: 'le-kef',
    provider: 'prestataire2',
    location: point(8.7121, 36.1834),
    address: 'Haut de la médina, Le Kef',
    price: { amount: 110, unit: 'nuit' },
  },
  {
    key: 'tataouine-activite',
    type: 'activite',
    name: 'Randonnée des ksour perchés',
    description: 'Journée accompagnée entre ksour et villages berbères, déjeuner inclus.',
    destination: 'tataouine',
    provider: 'prestataire2',
    location: point(10.4512, 32.9301),
    address: 'Départ du centre de Tataouine',
    price: { amount: 90, unit: 'personne' },
    activityCategory: 'Randonnée',
  },
  {
    key: 'tataouine-restaurant',
    type: 'restaurant',
    name: 'Le Four des Ksour Endormis',
    description: 'Couscous à l’agneau et pain cuit au feu de bois, dans une cour voûtée.',
    destination: 'tataouine',
    provider: 'prestataire2',
    location: point(10.4535, 32.9286),
    address: 'Route des ksour, Tataouine',
    price: { amount: 28, unit: 'repas' },
    cuisine: 'Tunisienne du Sud',
  },
];

export const offers = [
  {
    service: 'djerba-hebergement',
    title: "Séjour d'hiver : -15 %",
    discountPercent: 15,
    startDate: daysFromNow(-7),
    endDate: daysFromNow(90),
  },
  {
    service: 'tozeur-restaurant',
    title: 'Menu découverte à prix réduit',
    discountedPrice: 28,
    startDate: daysFromNow(-28),
    endDate: daysFromNow(32),
  },
  {
    service: 'sbs-activite',
    title: 'Atelier en famille : -10 %',
    discountPercent: 10,
    startDate: daysFromNow(-14),
    endDate: daysFromNow(47),
  },
];

// US5.1 : favoris des voyageurs de démo (page « Mes favoris »).
export const favorites = [
  { user: 'voyageur1', service: 'djerba-hebergement' },
  { user: 'voyageur1', service: 'djerba-activite' },
  { user: 'voyageur1', service: 'tozeur-activite' },
  { user: 'voyageur1', service: 'sbs-guide' },
  { user: 'voyageur2', service: 'sbs-restaurant' },
];

export const reviews = [
  {
    service: 'djerba-hebergement',
    author: 'voyageur1',
    rating: 5,
    comment: 'Accueil chaleureux et patio magnifique.',
    providerReply: { text: 'Merci, au plaisir de vous revoir !' },
  },
  {
    service: 'djerba-hebergement',
    author: 'voyageur3',
    rating: 4,
    comment: 'Très calme, un peu loin du centre.',
  },
  // US6.4 : quelques avis ont déjà une réponse du prestataire, les autres attendent la sienne.
  {
    service: 'djerba-restaurant',
    author: 'voyageur2',
    rating: 4,
    comment: 'Poisson très frais.',
    providerReply: {
      text: 'Merci Youssef ! Le poisson arrive chaque matin du port de Houmt Souk.',
    },
  },
  {
    service: 'tozeur-activite',
    author: 'voyageur3',
    rating: 5,
    comment: 'Coucher de soleil inoubliable.',
    providerReply: { text: 'Merci Claire, revenez pour la balade de pleine lune !' },
  },
  {
    service: 'tozeur-hebergement',
    author: 'voyageur1',
    rating: 3,
    comment: 'Bien situé, chambres un peu sombres.',
  },
  { service: 'sbs-restaurant', author: 'voyageur2', rating: 5, comment: 'La vue vaut le détour.' },
  {
    service: 'sbs-guide',
    author: 'voyageur3',
    rating: 5,
    comment: 'Leïla connaît chaque pierre de Carthage.',
  },
  // Sprint 3 (US3.5) : 6 avis sur le même hébergement pour montrer la pagination (5 par page).
  {
    service: 'djerba-hebergement',
    author: 'voyageur2',
    rating: 5,
    comment: 'Petit-déjeuner copieux sur la terrasse, on reviendra.',
  },
  {
    service: 'djerba-hebergement',
    author: 'voyageur4',
    rating: 3,
    comment: 'Chambre propre, mais le wifi coupait souvent.',
  },
  { service: 'djerba-hebergement', author: 'voyageur5', rating: 4 },
  {
    service: 'djerba-hebergement',
    author: 'voyageur6',
    rating: 2,
    comment: 'Accueil un peu froid à l’arrivée, chambre correcte sans plus.',
  },
  {
    service: 'djerba-restaurant',
    author: 'voyageur5',
    rating: 5,
    comment: 'Le meilleur couscous au poisson de l’île.',
  },
  { service: 'tozeur-activite', author: 'voyageur4', rating: 4, comment: 'Guide très patient.' },
  // US7.2 : avis publicitaire à supprimer par l'administrateur pendant la démo.
  {
    service: 'sbs-hebergement',
    author: 'voyageur6',
    rating: 1,
    comment: 'PROMO !!! Réservez moins cher ailleurs, écrivez-moi en privé pour le lien.',
  },
];

// Horaires et tarifs indicatifs pour la démo : ils ne proviennent pas des opérateurs.
const DEMO_SOURCE = 'Données de démonstration (à vérifier auprès des opérateurs)';
// Date à laquelle ces données indicatives ont été relevées (et non la date d'exécution du seed).
export const DEMO_SOURCE_UPDATED_AT = new Date('2026-10-01T00:00:00.000Z');

export const transports = [
  {
    type: 'avion',
    from: 'Tunis',
    to: 'Djerba',
    destination: 'djerba',
    price: 150,
    duration: 60,
    schedule: 'Plusieurs vols par jour',
    operator: 'Compagnie aérienne (démo)',
  },
  {
    type: 'louage',
    from: 'Tunis',
    to: 'Djerba',
    destination: 'djerba',
    price: 45,
    duration: 480,
    schedule: 'Départ dès que le louage est complet, de 5h à 18h',
    operator: 'Station de louages de Tunis (démo)',
  },
  {
    type: 'ferry',
    from: 'Jorf',
    to: 'Ajim (Djerba)',
    destination: 'djerba',
    price: 1,
    duration: 20,
    schedule: 'Toutes les 30 minutes, jour et nuit',
    operator: 'Bac de Djerba (démo)',
  },
  {
    type: 'bus',
    from: 'Tunis',
    to: 'Tozeur',
    destination: 'tozeur',
    price: 40,
    duration: 420,
    schedule: 'Départs à 7h et 21h',
    operator: 'Transporteur interurbain (démo)',
  },
  {
    type: 'avion',
    from: 'Tunis',
    to: 'Tozeur',
    destination: 'tozeur',
    price: 140,
    duration: 70,
    schedule: 'Deux vols par semaine',
    operator: 'Compagnie aérienne (démo)',
  },
  {
    type: 'train',
    from: 'Tunis Marine',
    to: 'Sidi Bou Saïd',
    destination: 'sidi-bou-said',
    price: 1,
    duration: 35,
    schedule: 'Toutes les 15 à 20 minutes, de 4h à minuit',
    operator: 'Train de banlieue nord (démo)',
  },
  // US2.4 : nouveaux gouvernorats.
  {
    type: 'train',
    from: 'Tunis',
    to: 'Sousse',
    destination: 'sousse',
    price: 12,
    duration: 140,
    schedule: 'Plusieurs départs par jour',
    operator: 'Réseau ferroviaire national (démo)',
  },
  {
    type: 'louage',
    from: 'Tunis',
    to: 'Kairouan',
    destination: 'kairouan',
    price: 15,
    duration: 150,
    schedule: 'Départ dès que le louage est complet, de 6h à 19h',
    operator: 'Station de louages de Tunis (démo)',
  },
  {
    type: 'bus',
    from: 'Tunis',
    to: 'Bizerte',
    destination: 'bizerte',
    price: 6,
    duration: 75,
    schedule: 'Toutes les heures, de 6h à 20h',
    operator: 'Transporteur régional (démo)',
  },
  {
    type: 'train',
    from: 'Tunis',
    to: 'Nabeul',
    destination: 'nabeul',
    price: 7,
    duration: 90,
    schedule: 'Quatre départs par jour',
    operator: 'Réseau ferroviaire national (démo)',
  },
  {
    type: 'louage',
    from: 'Tunis',
    to: 'Le Kef',
    destination: 'le-kef',
    price: 18,
    duration: 180,
    schedule: 'Départ dès que le louage est complet, de 6h à 17h',
    operator: 'Station de louages de Tunis (démo)',
  },
  {
    type: 'bus',
    from: 'Tunis',
    to: 'Tataouine',
    destination: 'tataouine',
    price: 45,
    duration: 540,
    schedule: 'Départ à 20h, arrivée le matin',
    operator: 'Transporteur interurbain (démo)',
  },
].map((transport) => ({
  ...transport,
  source: DEMO_SOURCE,
  sourceUpdatedAt: DEMO_SOURCE_UPDATED_AT,
}));
