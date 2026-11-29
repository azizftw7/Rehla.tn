import { cloudinary, isCloudinaryConfigured } from '../config/cloudinary.js';
import { ApiError } from './ApiError.js';

export const SERVICES_FOLDER = 'rehla/services';
export const AVATARS_FOLDER = 'rehla/avatars';

// Photo de profil : carré 400×400 centré sur le visage, appliqué par Cloudinary à l'envoi.
export const AVATAR_TRANSFORMATION = [{ width: 400, height: 400, crop: 'fill', gravity: 'face' }];

const UPLOAD_UNAVAILABLE =
  "L'envoi des photos est momentanément indisponible. Réessayez dans quelques instants.";

/**
 * Envoie un fichier en mémoire (buffer) vers Cloudinary et renvoie son URL https.
 * options : options d'envoi Cloudinary en plus (ex. { transformation }).
 */
export function uploadImage(buffer, folder = SERVICES_FOLDER, options = {}) {
  if (!isCloudinaryConfigured()) {
    return Promise.reject(new ApiError(503, UPLOAD_UNAVAILABLE));
  }
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { ...options, folder, resource_type: 'image' },
      (error, result) => {
        if (error || !result) {
          if (error) console.error('[Cloudinary]', error.message ?? error);
          reject(new ApiError(503, UPLOAD_UNAVAILABLE));
          return;
        }
        resolve(result.secure_url);
      },
    );
    stream.end(buffer);
  });
}

/** Envoie plusieurs fichiers multer (memoryStorage) et renvoie leurs URL, dans l'ordre. */
export function uploadImages(files = [], folder = SERVICES_FOLDER) {
  return Promise.all(files.map((file) => uploadImage(file.buffer, folder)));
}

/** Envoie une photo de profil (dossier rehla/avatars, recadrée en carré 400×400). */
export function uploadAvatarImage(buffer) {
  return uploadImage(buffer, AVATARS_FOLDER, {
    transformation: AVATAR_TRANSFORMATION,
    allowed_formats: ['jpg', 'png', 'webp'],
  });
}

const CLOUDINARY_URL =
  /^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/(?:v\d+\/)?(.+)\.[a-z0-9]+$/i;

/**
 * Identifiant Cloudinary (public_id) d'une photo envoyée par Rehla.tn, ou null pour une autre URL
 * (ex. photo du seed hébergée ailleurs) : on ne supprime que nos propres fichiers.
 * https://res.cloudinary.com/<cloud>/image/upload/v123/rehla/services/abc.png → rehla/services/abc
 */
export function publicIdFromUrl(url, folder = SERVICES_FOLDER) {
  if (typeof url !== 'string') return null;
  const publicId = CLOUDINARY_URL.exec(url)?.[1];
  return publicId?.startsWith(`${folder}/`) ? publicId : null;
}

/**
 * Supprime des photos sur Cloudinary sans jamais faire échouer la requête :
 * la fiche est déjà à jour, une photo restée sur Cloudinary est seulement journalisée.
 * Seules les photos du dossier donné (par défaut celui des services) sont supprimées.
 */
export async function deleteImages(urls = [], folder = SERVICES_FOLDER) {
  const publicIds = urls.map((url) => publicIdFromUrl(url, folder)).filter(Boolean);
  if (publicIds.length === 0 || !isCloudinaryConfigured()) return;
  const results = await Promise.allSettled(
    publicIds.map((publicId) => cloudinary.uploader.destroy(publicId, { resource_type: 'image' })),
  );
  results.forEach((result, index) => {
    if (result.status === 'rejected') {
      console.error(
        `[Cloudinary] Suppression impossible de ${publicIds[index]} :`,
        result.reason?.message ?? result.reason,
      );
    }
  });
}

/** Supprime une photo de profil de Cloudinary (sans effet pour une URL extérieure ou vide). */
export function deleteAvatarImage(url) {
  return deleteImages(url ? [url] : [], AVATARS_FOLDER);
}
