import { CircleCheck, KeyRound, Save } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import Button from '../../components/Button.jsx'
import Icon from '../../components/Icon.jsx'
import { TRAVELER_PROFILES } from '../../data/travelerProfiles.js'
import { useAuth } from '../../hooks/useAuth.js'
import { updateMe } from '../../lib/accountApi.js'
import { AuthField, FormAlert } from '../auth/AuthLayout.jsx'
import { fieldId, splitApiError, withoutEmpty } from '../auth/authForm.js'
import '../services/ServicesPage.css'
import '../auth/AuthPages.css'
import './ProfilePage.css'

const PROVIDER_FIELDS = ['provider.businessName', 'provider.city', 'provider.phone']
const FIELDS_BY_ROLE = {
  voyageur: ['name', 'profile'],
  prestataire: ['name', ...PROVIDER_FIELDS],
  admin: ['name'],
}

const ROLE_LABELS = {
  voyageur: 'Compte voyageur',
  prestataire: 'Compte prestataire',
  admin: 'Compte administrateur',
}

// Validation du compte prestataire par l'administrateur (affichée, non modifiable).
const APPROVAL = {
  approuve: { label: 'Compte validé', tone: 'succes' },
  en_attente: { label: 'En attente de validation', tone: 'attente' },
  refuse: { label: 'Demande refusée', tone: 'danger' },
}

const id = (field) => fieldId('profil', field)

function initialValues(user) {
  return {
    name: user.name ?? '',
    profile: user.profile ?? '',
    'provider.businessName': user.provider?.businessName ?? '',
    'provider.city': user.provider?.city ?? '',
    'provider.phone': user.provider?.phone ?? '',
  }
}

/** Vérifications avant l'envoi (le serveur refait les siennes). */
function validate(values, fields) {
  const errors = {}
  if (values.name.trim().length < 2) {
    errors.name = values.name.trim()
      ? 'Le nom doit contenir au moins 2 caractères.'
      : 'Le nom est obligatoire.'
  }
  if (fields.includes('provider.businessName') && !values['provider.businessName'].trim()) {
    errors['provider.businessName'] = 'Le nom commercial est obligatoire.'
  }
  if (fields.includes('provider.city') && !values['provider.city'].trim()) {
    errors['provider.city'] = 'La ville est obligatoire.'
  }
  if (fields.includes('provider.phone') && !values['provider.phone'].trim()) {
    errors['provider.phone'] = 'Le numéro de téléphone est obligatoire.'
  }
  return errors
}

/** Corps de PUT /api/users/me : seulement les champs du rôle. */
function buildBody(role, values) {
  const body = { name: values.name }
  if (role === 'voyageur' && values.profile) body.profile = values.profile
  if (role === 'prestataire') {
    body.provider = withoutEmpty({
      businessName: values['provider.businessName'],
      city: values['provider.city'],
      phone: values['provider.phone'],
    })
  }
  return body
}

/** /mon-compte : tout utilisateur connecté consulte et modifie ses informations. */
export default function ProfilePage() {
  const { user, refreshUser } = useAuth()
  const fields = FIELDS_BY_ROLE[user.role] ?? ['name']
  const isTraveler = user.role === 'voyageur'
  const isProvider = user.role === 'prestataire'
  const approval = isProvider ? APPROVAL[user.provider?.approval] : null

  const [values, setValues] = useState(() => initialValues(user))
  const [errors, setErrors] = useState({})
  const [generalError, setGeneralError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState(null)

  const update = (field) => (event) => {
    setValues((prev) => ({ ...prev, [field]: event.target.value }))
    setErrors((prev) => ({ ...prev, [field]: undefined }))
    setSuccess(null)
  }

  const showErrors = (fieldErrors) => {
    setErrors(fieldErrors)
    const firstInvalid = fields.find((field) => fieldErrors[field])
    if (firstInvalid) document.getElementById(id(firstInvalid))?.focus()
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setGeneralError(null)
    setSuccess(null)

    const localErrors = validate(values, fields)
    if (Object.keys(localErrors).length > 0) {
      showErrors(localErrors)
      return
    }

    setSubmitting(true)
    try {
      await updateMe(buildBody(user.role, values))
      await refreshUser()
      setErrors({})
      setSuccess('Vos informations ont été enregistrées.')
    } catch (err) {
      const { fieldErrors, general } = splitApiError(err, fields)
      setGeneralError(general)
      showErrors(fieldErrors)
    } finally {
      setSubmitting(false)
    }
  }

  const field = (name, label, renderInput, hint) => (
    <AuthField id={id(name)} label={label} hint={hint} error={errors[name]}>
      {(props) => renderInput({ ...props, value: values[name], onChange: update(name) })}
    </AuthField>
  )

  return (
    <section className="services-page profil-page" aria-labelledby="profil-titre">
      <title>Mon compte — Rehla.tn</title>
      <div className="container">
        <header className="services-page__header">
          <p className="surtitre">Mon compte</p>
          <h1 id="profil-titre" className="titre-1">
            {user.name}
          </h1>
          <p className="texte-l" style={{ color: 'var(--encre-2)' }}>
            {ROLE_LABELS[user.role] ?? 'Mon compte'}
          </p>
        </header>

        {/* Zone toujours présente : le message est annoncé dès qu'il apparaît. */}
        <div role="status">
          {success && (
            <p className="profil-page__success texte-s">
              <Icon icon={CircleCheck} size={18} />
              {success}
            </p>
          )}
        </div>

        <div className="auth-page__card profil-page__card">
          <h2 className="titre-3">Mes informations</h2>

          <dl className="profil-page__facts">
            <div className="profil-page__fact">
              <dt className="label">Adresse e-mail</dt>
              <dd className="texte">{user.email}</dd>
              <dd className="legende profil-page__note">Non modifiable.</dd>
            </div>
            {approval && (
              <div className="profil-page__fact">
                <dt className="label">Validation du compte</dt>
                <dd>
                  <span
                    className={`profil-page__badge profil-page__badge--${approval.tone} legende`}
                  >
                    {approval.label}
                  </span>
                </dd>
                {user.provider?.approval === 'refuse' && user.provider?.rejectionReason && (
                  <dd className="texte-s profil-page__note">
                    Motif : {user.provider.rejectionReason}
                  </dd>
                )}
                <dd className="legende profil-page__note">Décidée par l’administrateur.</dd>
              </div>
            )}
          </dl>

          <form className="auth-form" noValidate onSubmit={handleSubmit}>
            <FormAlert>{generalError}</FormAlert>

            {field(
              'name',
              isProvider ? 'Nom et prénom du responsable' : 'Nom et prénom',
              (props) => <input {...props} type="text" autoComplete="name" required />,
            )}

            {isTraveler &&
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

            {isProvider && (
              <fieldset className="auth-form__group">
                <legend className="titre-4">Votre activité</legend>

                {field('provider.businessName', 'Nom commercial', (props) => (
                  <input {...props} type="text" autoComplete="organization" required />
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

            <Button
              type="submit"
              variant="primary"
              size="lg"
              icon={Save}
              className="auth-form__submit"
              disabled={submitting}
            >
              {submitting ? 'Enregistrement…' : 'Enregistrer'}
            </Button>
          </form>

          <p className="texte-s profil-page__password">
            <Icon icon={KeyRound} size={16} />
            <Link to="/mon-compte/mot-de-passe">Modifier mon mot de passe</Link>
          </p>
        </div>
      </div>
    </section>
  )
}
