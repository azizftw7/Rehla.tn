import { z } from 'zod';
import {
  emailField,
  nameField,
  passwordField,
  profileField,
  PROVIDER_NOT_OBJECT,
  providerShape,
} from './auth.validators.js';

const currentPasswordField = z
  .string({ error: 'Le mot de passe actuel doit être un texte.' })
  .max(128, 'Le mot de passe ne peut pas dépasser 128 caractères.');

const EDITABLE_FIELDS = ['name', 'email', 'profile', 'provider'];

// US1.6 — Tous les champs sont facultatifs. Les champs non prévus sont ignorés : le rôle, le statut,
// le mot de passe, la validation du prestataire (provider.approval) et la photo
// (PATCH /users/me/avatar) ne se modifient jamais ici.
// currentPassword n'est demandé que pour changer d'adresse e-mail.
export const updateMeSchema = z
  .object({
    name: nameField.optional(),
    email: emailField.optional(),
    currentPassword: currentPasswordField.optional(),
    profile: profileField.optional(),
    provider: z.object(providerShape, { error: PROVIDER_NOT_OBJECT }).partial().optional(),
  })
  .refine((data) => EDITABLE_FIELDS.some((field) => data[field] !== undefined), {
    error: 'Aucune modification à enregistrer.',
  });

export const changePasswordSchema = z
  .object({
    currentPassword: z
      .string({ error: 'Le mot de passe actuel est obligatoire.' })
      .min(1, 'Le mot de passe actuel est obligatoire.'),
    newPassword: passwordField,
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    error: "Le nouveau mot de passe doit être différent de l'ancien.",
    path: ['newPassword'],
  });
