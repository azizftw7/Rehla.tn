import { apiDelete, apiPatch, apiPut } from './api.js'

// Appels « Mon compte » (/api/users/me…), pour tout utilisateur connecté.

/** Photo de profil : JPEG, PNG ou WebP, 2 Mo maximum (vérifié aussi par le serveur). */
export const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp']
export const AVATAR_MAX_SIZE = 2 * 1024 * 1024

/** Message d'erreur pour un fichier refusé avant l'envoi, ou null s'il convient. */
export function checkAvatarFile(file) {
  if (!file) return 'Choisissez une photo.'
  if (!AVATAR_TYPES.includes(file.type)) {
    return 'Format non accepté : choisissez une image JPEG, PNG ou WebP.'
  }
  if (file.size > AVATAR_MAX_SIZE) return 'La photo de profil doit peser au plus 2 Mo.'
  return null
}

/**
 * Modifie le compte : name, email (+ currentPassword si l'e-mail change),
 * profile (voyageur) ou provider (prestataire). Renvoie { user }.
 */
export function updateMe(data) {
  return apiPut('/users/me', data)
}

/** Envoie une nouvelle photo de profil (multipart, champ « avatar »). Renvoie { user }. */
export function uploadAvatar(file) {
  const form = new FormData()
  form.append('avatar', file)
  return apiPatch('/users/me/avatar', form)
}

/** Retire la photo de profil. Renvoie { user }. */
export function deleteAvatar() {
  return apiDelete('/users/me/avatar')
}

/** Change le mot de passe : le mot de passe actuel est vérifié par le serveur. */
export function changePassword({ currentPassword, newPassword }) {
  return apiPut('/users/me/password', { currentPassword, newPassword })
}

/**
 * Met à jour ses informations : PUT /api/users/me (nom ; profil pour un voyageur ;
 * provider { businessName, city, phone } pour un prestataire). → { user }
 */
export function updateMe(data) {
  return apiPut('/users/me', data)
}

/** Renseigne le profil du voyageur (etudiant, resident ou touriste). */
export function updateMyProfile(profile) {
  return updateMe({ profile })
}
