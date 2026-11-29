import { apiPut } from './api.js'

// Appels « Mon compte » (/api/users/me…), pour tout utilisateur connecté.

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
