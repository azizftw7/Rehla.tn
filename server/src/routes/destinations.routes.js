import { Router } from 'express';
import {
  getDestination,
  listDestinations,
  listRecommendations,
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
router.get('/:slug', validate({ params: destinationSlugSchema }), getDestination);
// US3.6 : public, personnalisé si un voyageur est connecté.
router.get(
  '/:slug/recommandations',
  optionalAuth,
  validate({ params: destinationSlugSchema, query: recommendationsQuerySchema }),
  listRecommendations,
);

export default router;
