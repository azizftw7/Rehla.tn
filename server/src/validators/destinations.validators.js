import { z } from 'zod';
import { GOVERNORATE_SLUGS } from '../data/governorates.js';
import { SERVICE_TYPES } from '../models/Service.js';
import { paginationQuery } from '../utils/pagination.js';
import { csvEnum } from './services.validators.js';

export const UNKNOWN_REGION =
  'Gouvernorat inconnu : choisissez un des 24 gouvernorats (ex. medenine, tunis, le-kef).';

/** Slug d'un des 24 gouvernorats (insensible à la casse et aux espaces autour). */
export const regionSlugField = z
  .string({ error: UNKNOWN_REGION })
  .trim()
  .toLowerCase()
  .pipe(z.enum(GOVERNORATE_SLUGS, { error: UNKNOWN_REGION }));

/** Types acceptés par la recherche de l'accueil : types de service + « transport ». */
export const DESTINATION_FILTER_TYPES = [...SERVICE_TYPES, 'transport'];

export const listDestinationsSchema = z.object({
  search: z
    .string({ error: 'La recherche doit être un texte.' })
    .trim()
    .max(100, 'La recherche ne peut pas dépasser 100 caractères.')
    .optional(),
  // Recherche de l'accueil : « types=hebergement,guide » ne garde que les destinations
  // qui proposent au moins un de ces types (US2.3).
  types: csvEnum(DESTINATION_FILTER_TYPES, {
    label: 'Les types',
    error: `Type invalide (valeurs possibles : ${DESTINATION_FILTER_TYPES.join(', ')}).`,
  }).optional(),
  // US2.4 : « region=medenine » ne garde que les destinations de ce gouvernorat
  // (« region= » vide : pas de filtre).
  region: z.preprocess(
    (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
    regionSlugField.optional(),
  ),
  ...paginationQuery,
});

// Un slug inconnu donne simplement 404.
export const destinationSlugSchema = z.object({
  slug: z.string().trim().toLowerCase(),
});

/** Recommandations d'une destination (US3.6) : ?limit=6 par défaut, 20 au plus. */
export const RECOMMENDATIONS_DEFAULT_LIMIT = 6;
export const RECOMMENDATIONS_MAX_LIMIT = 20;

export const recommendationsQuerySchema = z.object({
  limit: z.coerce
    .number({ error: 'La limite doit être un nombre.' })
    .int('La limite doit être un nombre entier.')
    .min(1, `La limite doit être comprise entre 1 et ${RECOMMENDATIONS_MAX_LIMIT}.`)
    .max(
      RECOMMENDATIONS_MAX_LIMIT,
      `La limite doit être comprise entre 1 et ${RECOMMENDATIONS_MAX_LIMIT}.`,
    )
    .default(RECOMMENDATIONS_DEFAULT_LIMIT),
});
