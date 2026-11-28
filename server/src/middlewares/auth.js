import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import { ACCOUNT_SUSPENDED, PROVIDER_PENDING, PROVIDER_REJECTED } from '../utils/messages.js';

function readBearerToken(req) {
  const [scheme, token] = (req.headers.authorization ?? '').split(' ');
  return scheme === 'Bearer' && token ? token : null;
}

/**
 * Utilisateur correspondant au token (rôle et statut relus en base : un changement prend effet
 * immédiatement). Lève 401 (token invalide ou expiré, compte supprimé) ou 403 (compte suspendu).
 */
async function userFromToken(token) {
  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch (err) {
    throw ApiError.unauthorized(
      err instanceof jwt.TokenExpiredError
        ? 'Votre session a expiré. Reconnectez-vous.'
        : 'Session invalide. Reconnectez-vous.',
    );
  }

  const user = await User.findById(payload.id);
  if (!user) {
    throw ApiError.unauthorized("Ce compte n'existe plus. Reconnectez-vous.");
  }
  if (user.status === 'suspendu') {
    throw ApiError.forbidden(ACCOUNT_SUSPENDED);
  }
  return user;
}

/**
 * Exige un token valide (en-tête « Authorization: Bearer <token> »)
 * et place l'utilisateur courant dans req.user.
 */
export async function protect(req, _res, next) {
  const token = readBearerToken(req);
  if (!token) {
    throw ApiError.unauthorized('Authentification requise. Connectez-vous.');
  }
  req.user = await userFromToken(token);
  next();
}

/**
 * Pour une route publique qui s'adapte à l'utilisateur connecté : place req.user si le token
 * est valide, sinon continue comme pour un visiteur (pas d'erreur, même si le token a expiré).
 */
export async function optionalAuth(req, _res, next) {
  const token = readBearerToken(req);
  if (token) {
    try {
      req.user = await userFromToken(token);
    } catch (err) {
      if (!(err instanceof ApiError)) throw err;
    }
  }
  next();
}

const ROLE_LABELS = {
  voyageur: 'voyageurs',
  prestataire: 'prestataires',
  admin: 'administrateurs',
};

/**
 * Réserve une route aux rôles donnés (à placer après protect) : 403 sinon.
 * Exemple : router.post('/services', protect, authorize('prestataire'), createService)
 */
export function authorize(...roles) {
  const allowed = roles.map((role) => ROLE_LABELS[role] ?? role).join(' et ');
  return (req, _res, next) => {
    if (!req.user) {
      throw ApiError.unauthorized('Authentification requise. Connectez-vous.');
    }
    if (!roles.includes(req.user.role)) {
      throw ApiError.forbidden(`Accès réservé aux ${allowed}.`);
    }
    next();
  };
}

/**
 * Ferme l'espace prestataire tant que l'administrateur n'a pas approuvé le compte
 * (à placer après authorize('prestataire')) : 403 « en attente » ou « refusé ».
 */
export function requireApprovedProvider(req, _res, next) {
  const approval = req.user?.provider?.approval;
  if (approval === 'approuve') return next();
  throw ApiError.forbidden(approval === 'refuse' ? PROVIDER_REJECTED : PROVIDER_PENDING);
}
