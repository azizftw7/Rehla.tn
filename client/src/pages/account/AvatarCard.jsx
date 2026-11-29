import { CircleCheck, ImageUp, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import Avatar from '../../components/Avatar.jsx'
import Button from '../../components/Button.jsx'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import Icon from '../../components/Icon.jsx'
import { useAuth } from '../../hooks/useAuth.js'
import { AVATAR_TYPES, checkAvatarFile, deleteAvatar, uploadAvatar } from '../../lib/accountApi.js'
import { FormAlert } from '../auth/AuthLayout.jsx'

// Où la photo apparaît, selon le rôle.
const WHERE = {
  voyageur: 'dans la barre de navigation, sur vos avis et, si vous le choisissez, sur vos partages de voyage',
  prestataire: 'dans la barre de navigation et dans votre espace « Mes services »',
  admin: 'dans la barre de navigation',
}

/** Bloc « Photo de profil » (US1.6) : aperçu en arche, Changer / Ajouter, Retirer (avec confirmation). */
export default function AvatarCard() {
  const { user, updateUser } = useAuth()
  const inputRef = useRef(null)
  const changeRef = useRef(null)
  const focusChangeRef = useRef(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(null)
  const [confirming, setConfirming] = useState(false)
  const [removeState, setRemoveState] = useState({ busy: false, error: null })
  const hasPhoto = Boolean(user.avatarUrl)

  // Après le retrait, « Retirer » disparaît : le focus va sur « Ajouter une photo »
  // (une fois la boîte de dialogue fermée, qui rend sinon le focus au bouton d'ouverture).
  useEffect(() => {
    if (!confirming && focusChangeRef.current) {
      focusChangeRef.current = false
      changeRef.current?.focus()
    }
  }, [confirming])

  const handleFile = async (event) => {
    const file = event.target.files?.[0]
    // Vider le champ permet de choisir de nouveau le même fichier.
    event.target.value = ''
    if (!file) return
    setSuccess(null)
    const problem = checkAvatarFile(file)
    if (problem) {
      setError(problem)
      return
    }
    setError(null)
    setBusy(true)
    try {
      const { user: updated } = await uploadAvatar(file)
      updateUser(updated)
      setSuccess('Votre photo de profil a été mise à jour.')
    } catch (err) {
      setError(err.details?.[0]?.message || err.message)
    } finally {
      setBusy(false)
    }
  }

  const confirmRemove = async () => {
    setRemoveState({ busy: true, error: null })
    try {
      const { user: updated } = await deleteAvatar()
      updateUser(updated)
      setSuccess('Votre photo de profil a été retirée.')
      setError(null)
      focusChangeRef.current = true
      setConfirming(false)
    } catch (err) {
      setRemoveState({ busy: false, error: err.message })
    }
  }

  return (
    <section className="compte-card compte-photo" aria-labelledby="compte-photo-titre">
      <h2 id="compte-photo-titre" className="titre-3 compte-card__title">
        Photo de profil
      </h2>

      <div className="compte-photo__preview" aria-busy={busy || undefined}>
        <Avatar
          name={user.name}
          src={user.avatarUrl}
          size="xl"
          alt={hasPhoto ? 'Votre photo de profil' : ''}
        />
        {busy && (
          <span className="compte-photo__loading legende" aria-hidden="true">
            Envoi…
          </span>
        )}
      </div>
      {!hasPhoto && (
        <p className="texte-s compte-photo__empty">
          Pas encore de photo : l’initiale de votre nom est affichée à la place.
        </p>
      )}

      <p id="compte-photo-aide" className="legende compte-card__hint">
        JPEG, PNG ou WebP, 2 Mo maximum. La photo est recadrée en carré. Elle apparaît{' '}
        {WHERE[user.role] || WHERE.admin}.
      </p>

      <input
        ref={inputRef}
        type="file"
        accept={AVATAR_TYPES.join(',')}
        className="visually-hidden"
        tabIndex={-1}
        aria-label="Choisir une photo de profil"
        aria-describedby="compte-photo-aide"
        onChange={handleFile}
      />

      <div className="compte-card__actions">
        <Button
          ref={changeRef}
          type="button"
          variant="primary"
          icon={ImageUp}
          disabled={busy}
          aria-describedby="compte-photo-aide"
          onClick={() => inputRef.current?.click()}
        >
          {busy ? 'Envoi de la photo…' : hasPhoto ? 'Changer la photo' : 'Ajouter une photo'}
        </Button>
        {hasPhoto && (
          <Button
            type="button"
            variant="ghost"
            icon={Trash2}
            className="compte-card__danger"
            disabled={busy}
            onClick={() => {
              setRemoveState({ busy: false, error: null })
              setConfirming(true)
            }}
          >
            Retirer
          </Button>
        )}
      </div>

      {/* Zone toujours présente : les lecteurs d'écran annoncent le message dès qu'il apparaît. */}
      <div role="status" className="compte-card__status">
        {success && (
          <p className="compte-card__success texte-s">
            <Icon icon={CircleCheck} size={18} />
            {success}
          </p>
        )}
      </div>
      <FormAlert>{error}</FormAlert>

      {confirming && (
        <ConfirmDialog
          title="Retirer votre photo de profil ?"
          confirmLabel="Retirer la photo"
          busyLabel="Retrait…"
          confirmIcon={Trash2}
          busy={removeState.busy}
          error={removeState.error}
          onConfirm={confirmRemove}
          onCancel={() => setConfirming(false)}
        >
          <p>La photo sera supprimée. L’initiale de votre nom sera affichée à la place.</p>
        </ConfirmDialog>
      )}
    </section>
  )
}
