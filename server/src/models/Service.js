import mongoose, { Schema } from 'mongoose';
import { pointSchema } from './pointSchema.js';

export const SERVICE_TYPES = ['hebergement', 'restaurant', 'activite', 'evenement', 'guide'];
export const ACCOMMODATION_TYPES = ['hotel', 'maison-hotes', 'dar', 'appartement', 'camping'];

const serviceSchema = new Schema(
  {
    type: {
      type: String,
      required: [true, 'Le type de service est obligatoire.'],
      enum: { values: SERVICE_TYPES, message: 'Type de service invalide.' },
    },
    name: {
      type: String,
      required: [true, 'Le nom du service est obligatoire.'],
      trim: true,
      maxlength: 120,
    },
    description: { type: String, trim: true, maxlength: 5000 },
    destination: {
      type: Schema.Types.ObjectId,
      ref: 'Destination',
      required: [true, 'La destination est obligatoire.'],
    },
    provider: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Le prestataire est obligatoire.'],
    },
    location: { type: pointSchema, required: [true, 'La localisation est obligatoire.'] },
    address: { type: String, trim: true, maxlength: 250 },

    // Soit un prix, soit free = true.
    price: {
      amount: { type: Number, min: [0, 'Le prix ne peut pas être négatif.'] },
      // Ex. « nuit », « personne », « repas » (montant en dinars tunisiens).
      unit: { type: String, trim: true, maxlength: 30 },
    },
    free: { type: Boolean, default: false },

    photos: { type: [String], default: [] },
    videoUrl: { type: String, trim: true },
    contact: {
      phone: { type: String, trim: true, maxlength: 30 },
      website: { type: String, trim: true },
    },

    // Champs propres à chaque type.
    accommodationType: {
      // hebergement
      type: String,
      enum: { values: ACCOMMODATION_TYPES, message: "Type d'hébergement invalide." },
    },
    cuisine: { type: String, trim: true }, // restaurant
    activityCategory: { type: String, trim: true }, // activite
    event: {
      // evenement
      // Type d'événement : festival, concert, fête locale, salon…
      eventType: { type: String, trim: true, maxlength: 60 },
      startDate: Date,
      endDate: Date,
      hours: { type: String, trim: true }, // ex. « 20h – 23h »
    },
    languages: { type: [String], default: undefined }, // guide

    // Masqué par son prestataire (US6.2) : il peut le réafficher.
    hidden: { type: Boolean, default: false },
    // Masqué par l'administrateur (US7.2) : seul l'administrateur peut le réafficher.
    hiddenByAdmin: { type: Boolean, default: false },
    ratingAverage: { type: Number, default: 0, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true, toJSON: { versionKey: false } },
);

serviceSchema.index({ location: '2dsphere' });
serviceSchema.index({ destination: 1, type: 1 });
serviceSchema.index({ provider: 1 });
serviceSchema.index({ type: 1, 'event.startDate': 1 });
serviceSchema.index({ type: 1, accommodationType: 1 });

serviceSchema.pre('validate', function () {
  if (!this.free && this.price?.amount == null) {
    this.invalidate('price.amount', 'Indiquez un prix ou précisez que le service est gratuit.');
  }
  if (this.accommodationType && this.type !== 'hebergement') {
    this.invalidate('accommodationType', "Le type d'hébergement ne concerne que les hébergements.");
  }
  if (this.type === 'evenement') {
    if (!this.event?.startDate) {
      this.invalidate('event.startDate', "La date de début de l'événement est obligatoire.");
    } else if (this.event.endDate && this.event.endDate < this.event.startDate) {
      this.invalidate('event.endDate', 'La date de fin doit être postérieure à la date de début.');
    }
  }
});

/**
 * Un service est public seulement si hidden et hiddenByAdmin sont faux.
 * Les requêtes publiques filtrent sur « hidden: false » : ce hook y ajoute automatiquement
 * « hiddenByAdmin différent de true », pour qu'aucune d'elles (liste, fiche, avis, favoris,
 * destinations, langues des guides…) ne montre un service masqué par l'administrateur.
 * Une requête qui précise déjà hiddenByAdmin (ex. l'administration) n'est pas modifiée.
 */
function excludeHiddenByAdmin() {
  const filter = this.getFilter();
  if (filter.hidden === false && filter.hiddenByAdmin === undefined) {
    this.where({ hiddenByAdmin: { $ne: true } });
  }
}
serviceSchema.pre(['find', 'findOne', 'countDocuments', 'distinct'], excludeHiddenByAdmin);

/** Filtre des services non publics (masqués par le prestataire ou par l'administrateur). */
export const NOT_PUBLIC_FILTER = { $or: [{ hidden: true }, { hiddenByAdmin: true }] };

/** Champs d'un service affichés sur une carte (ServiceCard) : favoris, recommandations. */
export const SERVICE_CARD_FIELDS =
  'type name description destination photos price free cuisine activityCategory ' +
  'accommodationType event languages ratingAverage ratingCount';

export const Service = mongoose.model('Service', serviceSchema);
