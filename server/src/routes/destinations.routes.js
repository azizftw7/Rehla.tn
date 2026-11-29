import { Router } from 'express';
import {
  getDestination,
  listDestinations,
  listRecommendations,
  listRegions,
} from '../controllers/destinations.controller.js';
import { optionalAuth } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import {
  destinationSlugSchema,
  listDestinationsSchema,
  recommendationsQuerySchema,
} from '../validators/destinations.validators.js';

// Routes publiques : accessibles aux visiteurs non connectés.
const router = Router();

router.get('/', validate({ query: listDestinationsSchema }), listDestinations);
// Avant « /:slug » : « regions » n'est pas un slug de destination.
router.get('/regions', listRegions);
router.get('/:slug', validate({ params: destinationSlugSchema }), getDestination);
// US3.6 : public, personnalisé si un voyageur est connecté.
router.get(
  '/:slug/recommandations',
  optionalAuth,
  validate({ params: destinationSlugSchema, query: recommendationsQuerySchema }),
  listRecommendations,
);

export default router;
