import { detectImageType } from '../middlewares/upload.js';
import { User } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import { EMAIL_TAKEN } from '../utils/messages.js';
import { deleteAvatarImage, uploadAvatarImage } from '../utils/upload.js';

const WRONG_PASSWORD = 'Le mot de passe actuel est incorrect.';
const PASSWORD_FOR_EMAIL = "Saisissez votre mot de passe actuel pour changer d'adresse e-mail.";

/** Vérifie le mot de passe de l'utilisateur connecté (400 sur le champ currentPassword sinon). */
async function assertCurrentPassword(userId, currentPassword) {
  const user = await User.findById(userId).select('+password');
  if (!(await user.comparePassword(currentPassword))) {
    throw ApiError.badRequest(WRONG_PASSWORD, [
      { field: 'currentPassword', message: WRONG_PASSWORD },
    ]);
  }
}

/** GET /api/users/me */
export function getMe(req, res) {
  res.json({ user: req.user });
}

/**
 * PUT /api/users/me — nom, e-mail (avec le mot de passe actuel), profil (voyageur)
 * ou activité (prestataire : nom commercial, type, ville, téléphone).
 */
export async function updateMe(req, res) {
  const user = req.user;
  const { name, email, currentPassword, profile, provider } = req.validated.body;

  if (profile !== undefined && user.role !== 'voyageur') {
    throw ApiError.badRequest('Données invalides.', [
      { field: 'profile', message: 'Le profil ne concerne que les comptes voyageur.' },
    ]);
  }
  if (provider !== undefined && user.role !== 'prestataire') {
    throw ApiError.badRequest('Données invalides.', [
      { field: 'provider', message: "L'activité ne concerne que les comptes prestataire." },
    ]);
  }

  if (email !== undefined && email !== user.email) {
    // Le mot de passe est vérifié avant de dire si l'adresse est prise.
    if (!currentPassword) {
      throw ApiError.badRequest(PASSWORD_FOR_EMAIL, [
        { field: 'currentPassword', message: PASSWORD_FOR_EMAIL },
      ]);
    }
    await assertCurrentPassword(user._id, currentPassword);
    if (await User.exists({ email, _id: { $ne: user._id } })) {
      throw ApiError.conflict(EMAIL_TAKEN, [{ field: 'email', message: EMAIL_TAKEN }]);
    }
    user.email = email;
  }
  if (name !== undefined) user.name = name;
  if (profile !== undefined) user.profile = profile;
  if (provider !== undefined) {
    user.provider = { ...user.provider?.toObject(), ...provider };
  }

  await user.save();
  res.json({ user });
}

/**
 * PATCH /api/users/me/avatar — multipart, champ « avatar » (JPEG, PNG ou WebP, 2 Mo max).
 * La photo est envoyée sur Cloudinary (rehla/avatars, carré 400×400), puis l'ancienne est supprimée.
 */
export async function updateAvatar(req, res) {
  const file = req.file;
  if (!file) {
    throw ApiError.badRequest('Choisissez une photo de profil à envoyer.', [
      { field: 'avatar', message: 'Choisissez une photo JPEG, PNG ou WebP (2 Mo maximum).' },
    ]);
  }
  // Le type annoncé par le navigateur ne suffit pas : on lit les premiers octets du fichier.
  if (!detectImageType(file.buffer)) {
    throw ApiError.badRequest('Format de photo non accepté.', [
      {
        field: 'avatar',
        message: `« ${file.originalname} » n'est pas une image JPEG, PNG ou WebP valide.`,
      },
    ]);
  }

  const user = req.user;
  const previous = user.avatarUrl;
  user.avatarUrl = await uploadAvatarImage(file.buffer);
  try {
    await user.save({ validateModifiedOnly: true });
  } catch (err) {
    await deleteAvatarImage(user.avatarUrl);
    throw err;
  }
  if (previous && previous !== user.avatarUrl) await deleteAvatarImage(previous);

  res.json({ user });
}

/** DELETE /api/users/me/avatar — retire la photo de profil (compte et Cloudinary). */
export async function deleteAvatar(req, res) {
  const user = req.user;
  const previous = user.avatarUrl;
  if (previous) {
    user.avatarUrl = undefined;
    await user.save({ validateModifiedOnly: true });
    await deleteAvatarImage(previous);
  }
  res.json({ user });
}

/** PUT /api/users/me/password — exige le mot de passe actuel. */
export async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.validated.body;

  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.comparePassword(currentPassword))) {
    throw ApiError.badRequest(WRONG_PASSWORD, [
      { field: 'currentPassword', message: WRONG_PASSWORD },
    ]);
  }

  user.password = newPassword;
  await user.save();
  res.json({ message: 'Votre mot de passe a été modifié.' });
}
