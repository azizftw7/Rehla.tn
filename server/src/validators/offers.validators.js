import { z } from 'zod';
import { SERVICE_TYPES } from '../models/Service.js';
import { paginationQuery } from '../utils/pagination.js';
import { isoDate, OBJECT_ID_REGEX } from './services.validators.js';

const emptyToUndefined = (value) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value;

const optionalNumber = (schema) => z.preprocess(emptyToUndefined, schema.optional());

export const offerIdSchema = z.object({
  id: z.string().trim().regex(OBJECT_ID_REGEX, "Identifiant d'offre invalide."),
});

const offerFields = {
  service: z.preprocess(
    emptyToUndefined,
    z
      .string({ error: 'Choisissez un service.' })
      .trim()
      .regex(OBJECT_ID_REGEX, 'Identifiant de service invalide.'),
  ),
  title: z.preprocess(
    emptyToUndefined,
    z
      .string({ error: "Le titre de l'offre est obligatoire." })
      .trim()
      .min(1, "Le titre de l'offre est obligatoire.")
      .max(120, 'Le titre ne peut pas dépasser 120 caractères.'),
  ),
  discountPercent: optionalNumber(
    z.coerce
      .number({ error: 'La réduction doit être un nombre.' })
      .refine(Number.isFinite, { error: 'La réduction doit être un nombre.' })
      .min(1, 'La réduction doit être comprise entre 1 et 100 %.')
      .max(100, 'La réduction doit être comprise entre 1 et 100 %.'),
  ),
  discountedPrice: optionalNumber(
    z.coerce
      .number({ error: 'Le prix réduit doit être un nombre.' })
      .refine(Number.isFinite, { error: 'Le prix réduit doit être un nombre.' })
      .min(0, 'Le prix réduit ne peut pas être négatif.')
      .max(1000000, 'Le prix réduit est trop élevé.'),
  ),
  startDate: z.preprocess(emptyToUndefined, isoDate('La date de début', false)),
  endDate: z.preprocess(emptyToUndefined, isoDate('La date de fin', true)),
};

function refineOffer(data, ctx) {
  const hasPercent = data.discountPercent !== undefined;
  const hasPrice = data.discountedPrice !== undefined;
  if (hasPercent === hasPrice) {
    ctx.addIssue({
      code: 'custom',
      path: ['discountPercent'],
      message: 'Indiquez soit un pourcentage de réduction, soit un prix réduit (pas les deux).',
    });
  }
  if (
    data.startDate instanceof Date &&
    data.endDate instanceof Date &&
    data.endDate < data.startDate
  ) {
    ctx.addIssue({
      code: 'custom',
      path: ['endDate'],
      message: 'La date de fin doit être postérieure ou égale à la date de début.',
    });
  }
}

const ALWAYS = { when: () => true };

export const createOfferSchema = z.object(offerFields).superRefine(refineOffer, ALWAYS);
export const updateOfferSchema = z.object(offerFields).superRefine(refineOffer, ALWAYS);

export const providerOffersQuerySchema = z.object({
  ...paginationQuery,
  status: z.enum(['active', 'upcoming', 'expired']).optional(),
});
export const publicOffersQuerySchema = z.object({
  ...paginationQuery,
  destination: z.preprocess(
    emptyToUndefined,
    z.string().trim().regex(OBJECT_ID_REGEX, 'Identifiant de destination invalide.').optional(),
  ),
  type: z.preprocess(
    emptyToUndefined,
    z.enum(SERVICE_TYPES, { error: 'Type de service invalide.' }).optional(),
  ),
});
