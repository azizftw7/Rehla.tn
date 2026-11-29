import { Router } from 'express';
import {
  changePassword,
  deleteAvatar,
  getMe,
  updateAvatar,
  updateMe,
} from '../controllers/users.controller.js';
import { protect } from '../middlewares/auth.js';
import { uploadAvatar } from '../middlewares/upload.js';
import { validate } from '../middlewares/validate.js';
import { changePasswordSchema, updateMeSchema } from '../validators/users.validators.js';

const router = Router();

router.use(protect);

router.get('/me', getMe);
router.put('/me', validate({ body: updateMeSchema }), updateMe);
router.put('/me/password', validate({ body: changePasswordSchema }), changePassword);
// US1.6 : photo de profil.
router.patch('/me/avatar', uploadAvatar, updateAvatar);
router.delete('/me/avatar', deleteAvatar);

export default router;
