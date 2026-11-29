import { Router } from 'express';
import {
  getDestination,
  listDestinations,
  listRegions,
} from '../controllers/destinations.controller.js';
import { validate } from '../middlewares/validate.js';
import {
  destinationSlugSchema,
  listDestinationsSchema,
} from '../validators/destinations.validators.js';

// Routes publiques : accessibles aux visiteurs non connectés.
const router = Router();

router.get('/', validate({ query: listDestinationsSchema }), listDestinations);
// Avant « /:slug » : « regions » n'est pas un slug de destination.
router.get('/regions', listRegions);
router.get('/:slug', validate({ params: destinationSlugSchema }), getDestination);

export default router;
