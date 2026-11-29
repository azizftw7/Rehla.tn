import { Router } from 'express';
import { listPublicOffers } from '../controllers/offers.controller.js';
import { validate } from '../middlewares/validate.js';
import { publicOffersQuerySchema } from '../validators/offers.validators.js';

const router = Router();

router.get('/', validate({ query: publicOffersQuerySchema }), listPublicOffers);

export default router;
