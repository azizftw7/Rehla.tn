import multer from 'multer';
import { ApiError } from '../utils/ApiError.js';

export const MAX_PHOTOS = 5;
export const MAX_PHOTO_SIZE = 5 * 1024 * 1024; // 5 Mo
export const MAX_AVATAR_SIZE = 2 * 1024 * 1024; // 2 Mo
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const COMMON_MESSAGES = {
  LIMIT_FIELD_COUNT: 'Le formulaire contient trop de champs.',
  LIMIT_FIELD_VALUE: 'Un des champs du formulaire est trop long.',
  LIMIT_PART_COUNT: 'Le formulaire contient trop de champs.',
};

const PHOTOS_MESSAGES = {
  ...COMMON_MESSAGES,
  LIMIT_FILE_SIZE: 'Chaque photo doit peser au plus 5 Mo.',
  LIMIT_FILE_COUNT: `Vous pouvez envoyer au plus ${MAX_PHOTOS} photos.`,
  LIMIT_UNEXPECTED_FILE: `Vous pouvez envoyer au plus ${MAX_PHOTOS} photos (champ « photos »).`,
};

const AVATAR_MESSAGES = {
  ...COMMON_MESSAGES,
  LIMIT_FILE_SIZE: 'La photo de profil doit peser au plus 2 Mo.',
  LIMIT_FILE_COUNT: 'Envoyez une seule photo de profil.',
  LIMIT_UNEXPECTED_FILE: 'Envoyez une seule photo de profil, dans le champ « avatar ».',
};

/** Refuse tout fichier qui n'est pas annoncé comme JPEG, PNG ou WebP. */
const imageFilter = (field) => (_req, file, cb) => {
  if (ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(
      ApiError.badRequest('Format de photo non accepté.', [
        { field, message: `« ${file.originalname} » n'est pas une image JPEG, PNG ou WebP.` },
      ]),
    );
  }
};

/** Enveloppe un middleware multer pour traduire ses erreurs en ApiError 400. */
function withFrenchErrors(upload, field, messages) {
  return (req, res, next) => {
    upload(req, res, (err) => {
      if (!err) return next();
      if (err instanceof multer.MulterError) {
        const message = messages[err.code] ?? 'Le formulaire envoyé est invalide.';
        return next(ApiError.badRequest(message, [{ field, message }]));
      }
      next(err);
    });
  };
}

// Les fichiers restent en mémoire : ils sont envoyés directement à Cloudinary.
const photosUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_PHOTO_SIZE, files: MAX_PHOTOS, fields: 40, fieldSize: 10 * 1024 },
  fileFilter: imageFilter('photos'),
}).array('photos', MAX_PHOTOS);

const avatarUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_AVATAR_SIZE, files: 1, fields: 5, fieldSize: 1024 },
  fileFilter: imageFilter('avatar'),
}).single('avatar');

/** Lit un formulaire multipart (champ « photos », 5 images de 5 Mo max) et traduit les erreurs. */
export const uploadPhotos = withFrenchErrors(photosUpload, 'photos', PHOTOS_MESSAGES);

/** Lit un formulaire multipart (champ « avatar », 1 image de 2 Mo max) et traduit les erreurs. */
export const uploadAvatar = withFrenchErrors(avatarUpload, 'avatar', AVATAR_MESSAGES);

/**
 * Type réel d'une image d'après ses premiers octets (le type annoncé par le navigateur peut
 * être faux) : 'image/jpeg', 'image/png', 'image/webp' ou null.
 */
export function detectImageType(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'image/jpeg';
  if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return 'image/png';
  }
  if (
    buffer.subarray(0, 4).toString('latin1') === 'RIFF' &&
    buffer.subarray(8, 12).toString('latin1') === 'WEBP'
  ) {
    return 'image/webp';
  }
  return null;
}
