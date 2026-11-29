import { CircleCheck, Save } from 'lucide-react'
import { useState } from 'react'
import Button from '../../components/Button.jsx'
import Icon from '../../components/Icon.jsx'
import { CATEGORIES } from '../../data/categories.js'
import { TRAVELER_PROFILES } from '../../data/travelerProfiles.js'
import { useAuth } from '../../hooks/useAuth.js'
import { updateMe } from '../../lib/accountApi.js'
import { AuthField, FormAlert } from '../auth/AuthLayout.jsx'
import { fieldId, splitApiError } from '../auth/authForm.js'
import PasswordInput from '../auth/PasswordInput.jsx'

const ACTIVITY_TYPES = CATEGORIES.filter((cat) => cat.type !== 'transport')
const PROVIDER_FIELDS = ['businessName', 'activityType', 'city', 'phone']
const FIELDS = [
  'name',
  'email',
  'currentPassword',
  'profile',
  ...PROVIDER_FIELDS.map((field) => `provider.${field}`),
]
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_PATTERN = /^\+?[0-9][0-9 .-]{6,18}[0-9]$/
const id = (field) => fieldId('compte', field)

const normalizeEmail = (email) => email.trim().toLowerCase()

/** Valeurs du formulaire à partir du compte. */
function valuesFrom(user) {
  return {
    name: user.name || '',
    email: user.email || '',
    currentPassword: '',
    profile: user.profile || '',
    ...Object.fromEntries(
      PROVIDER_FIELDS.map((field) => [`provider.${field}`, user.provider?.[field] || '']),
    ),
  }
}

// Validation du compte prestataire par l'administrateur (affichée, non modifiable).
const APPROVAL = {
  approuve: { label: 'Compte validé', tone: 'succes' },
  en_attente: { label: 'En attente de validation', tone: 'attente' },
  refuse: { label: 'Demande refusée', tone: 'danger' },
}

/** Vérifications avant l'envoi (le serveur refait les siennes). */
function validate(values, role, emailChanged) {
  const errors = {}
  const name = values.name.trim()
  if (!name) errors.name = 'Le nom est obligatoire.'
  else if (name.length < 2) errors.name = 'Le nom doit contenir au moins 2 caractères.'

  if (!values.email.trim()) errors.email = 'L’adresse e-mail est obligatoire.'
  else if (!EMAIL_PATTERN.test(values.email.trim())) {
    errors.email = 'L’adresse e-mail n’est pas valide.'
  }
  if (emailChanged && !values.currentPassword) {
    errors.currentPassword = 'Saisissez votre mot de passe actuel pour changer d’adresse e-mail.'
  }

  if (role === 'prestataire') {
    const required = {
      businessName: 'Le nom commercial est obligatoire.',
      activityType: 'Le type d’activité est obligatoire.',
      city: 'La ville est obligatoire.',
      phone: 'Le numéro de téléphone est obligatoire.',
    }
    for (const [field, message] of Object.entries(required)) {
      if (!values[`provider.${field}`].trim()) errors[`provider.${field}`] = message
    }
    const phone = values['provider.phone'].trim()
    if (phone && !PHONE_PATTERN.test(phone)) {
      errors['provider.phone'] = 'Le numéro de téléphone n’est pas valide.'
    }
  }
  return errors
}

/** Corps de PUT /users/me : l'e-mail (et le mot de passe) seulement s'il change. */
function toPayload(values, role, emailChanged) {
  const payload = { name: values.name.trim() }
  if (emailChanged) {
    payload.email = values.email.trim()
    payload.currentPassword = values.currentPassword
  }
  // Le profil reste facultatif : il n'est envoyé que s'il est choisi.
  if (role === 'voyageur' && values.profile) payload.profile = values.profile
  if (role === 'prestataire') {
    payload.provider = Object.fromEntries(
      PROVIDER_FIELDS.map((field) => [field, values[`provider.${field}`].trim()]),
    )
  }
  return payload
}

/**
 * Bloc « Mes informations » : champs selon le rôle du compte (US1.6 : e-mail modifiable avec le
 * mot de passe, type d'activité) et statut de validation d'un prestataire, non modifiable.
 */
export default function AccountInfoForm() {
  const { user, updateUser } = useAuth()
  const [values, setValues] = useState(() => valuesFrom(user))
  const [errors, setErrors] = useState({})
  const [generalError, setGeneralError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState(null)
  const role = user.role
  const approval = role === 'prestataire' ? APPROVAL[user.provider?.approval] : null
  const emailChanged = normalizeEmail(values.email) !== normalizeEmail(user.email || '')

  const update = (field) => (event) => {
    const { value } = event.target
    setValues((prev) => ({ ...prev, [field]: value }))
    setErrors((prev) => ({ ...prev, [field]: undefined }))
    setSuccess(null)
  }

  const showErrors = (fieldErrors) => {
    setErrors(fieldErrors)
    const firstInvalid = FIELDS.find((field) => fieldErrors[field])
    if (firstInvalid) document.getElementById(id(firstInvalid))?.focus()
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setGeneralError(null)
    setSuccess(null)

    const localErrors = validate(values, role, emailChanged)
    if (Object.keys(localErrors).length > 0) {
      showErrors(localErrors)
      return
    }

    setSubmitting(true)
    try {
      const { user: updated } = await updateMe(toPayload(values, role, emailChanged))
      updateUser(updated)
      setValues(valuesFrom(updated))
      setErrors({})
      setSuccess('Vos informations ont été enregistrées.')
    } catch (err) {
      const { fieldErrors, general } = splitApiError(err, FIELDS)
      setGeneralError(general)
      showErrors(fieldErrors)
    } finally {
      setSubmitting(false)
    }
  }

  const field = (name, label, render, hint) => (
    <AuthField id={id(name)} label={label} hint={hint} error={errors[name]}>
      {(props) => render({ ...props, value: values[name], onChange: update(name) })}
    </AuthField>
  )

  return (
    <section className="compte-card compte-infos" aria-labelledby="compte-infos-titre">
      <h2 id="compte-infos-titre" className="titre-3 compte-card__title">
        Mes informations
      </h2>

      {approval && (
        <dl className="compte-infos__facts">
          <div className="compte-infos__fact">
            <dt className="label">Validation du compte</dt>
            <dd>
              <span className={`compte-infos__badge compte-infos__badge--${approval.tone} legende`}>
                {approval.label}
              </span>
            </dd>
            {user.provider?.approval === 'refuse' && user.provider?.rejectionReason && (
              <dd className="texte-s compte-infos__note">Motif : {user.provider.rejectionReason}</dd>
            )}
            <dd className="legende compte-infos__note">Décidée par l’administrateur.</dd>
          </div>
        </dl>
      )}

      <form className="auth-form" noValidate onSubmit={handleSubmit}>
        <FormAlert>{generalError}</FormAlert>

        {field(
          'name',
          role === 'prestataire' ? 'Nom et prénom du responsable' : 'Nom et prénom',
          (props) => <input {...props} type="text" autoComplete="name" required />,
        )}

        {field(
          'email',
          'Adresse e-mail',
          (props) => <input {...props} type="email" autoComplete="email" required />,
          emailChanged ? 'Pour changer d’adresse, confirmez votre mot de passe ci-dessous.' : null,
        )}

        {emailChanged &&
          field(
            'currentPassword',
            'Mot de passe actuel',
            (props) => <PasswordInput {...props} autoComplete="current-password" required />,
            'Demandé uniquement pour changer d’adresse e-mail.',
          )}

        {role === 'voyageur' &&
          field(
            'profile',
            'Vous êtes',
            (props) => (
              <select {...props}>
                {!user.profile && <option value="">Choisissez votre profil</option>}
                {TRAVELER_PROFILES.map((profile) => (
                  <option key={profile.value} value={profile.value}>
                    {profile.label}
                  </option>
                ))}
              </select>
            ),
            'Sert à adapter les recommandations de chaque destination.',
          )}

        {role === 'prestataire' && (
          <fieldset className="auth-form__group">
            <legend className="titre-4">Votre activité</legend>

            {field('provider.businessName', 'Nom commercial', (props) => (
              <input {...props} type="text" autoComplete="organization" required />
            ))}

            {field('provider.activityType', 'Type de service', (props) => (
              <select {...props} required>
                <option value="">Choisissez un type</option>
                {ACTIVITY_TYPES.map((cat) => (
                  <option key={cat.type} value={cat.type}>
                    {cat.label}
                  </option>
                ))}
              </select>
            ))}

            <div className="auth-form__row">
              {field('provider.city', 'Ville', (props) => (
                <input {...props} type="text" autoComplete="address-level2" required />
              ))}

              {field(
                'provider.phone',
                'Téléphone',
                (props) => <input {...props} type="tel" autoComplete="tel" required />,
                'Ex. +216 71 000 000',
              )}
            </div>
          </fieldset>
        )}

        <div role="status" className="compte-card__status">
          {success && (
            <p className="compte-card__success texte-s">
              <Icon icon={CircleCheck} size={18} />
              {success}
            </p>
          )}
        </div>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          icon={Save}
          className="auth-form__submit"
          disabled={submitting}
        >
          {submitting ? 'Enregistrement…' : 'Enregistrer mes informations'}
        </Button>
      </form>
    </section>
  )
}
