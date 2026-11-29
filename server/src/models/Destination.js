import mongoose, { Schema } from 'mongoose';
import { GOVERNORATE_NAMES } from '../data/governorates.js';
import { normalizeText, slugify } from '../utils/text.js';
import { pointSchema } from './pointSchema.js';

const destinationSchema = new Schema(
  {
    name: {
      type: String,
      required: [true, 'Le nom de la destination est obligatoire.'],
      trim: true,
      maxlength: 100,
    },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // US2.4 : un des 24 gouvernorats (nom officiel, voir src/data/governorates.js).
    region: {
      type: String,
      required: [true, 'Le gouvernorat est obligatoire.'],
      trim: true,
      enum: {
        values: GOVERNORATE_NAMES,
        message:
          '« {VALUE} » n’est pas un gouvernorat de Tunisie : choisissez un des 24 gouvernorats.',
      },
    },
    description: { type: String, trim: true, maxlength: 5000 },
    location: { type: pointSchema, required: [true, 'La localisation est obligatoire.'] },
    coverImage: { type: String, trim: true },
    // Nom en minuscules et sans accents, pour la recherche (« ain » trouve « Aïn Draham »).
    nameNormalized: { type: String, index: true },
  },
  {
    timestamps: true,
    toJSON: {
      versionKey: false,
      // Champ technique de recherche : inutile pour le front.
      transform(_doc, ret) {
        delete ret.nameNormalized;
        return ret;
      },
    },
  },
);

destinationSchema.index({ location: '2dsphere' });
destinationSchema.index({ region: 1 });

destinationSchema.pre('validate', function () {
  if (this.isModified('name') || !this.nameNormalized) {
    this.nameNormalized = normalizeText(this.name);
  }
  if (!this.slug && this.name) {
    this.slug = slugify(this.name);
  }
});

export const Destination = mongoose.model('Destination', destinationSchema);
