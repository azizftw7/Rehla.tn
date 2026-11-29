import { KeyRound } from 'lucide-react'
import Button from '../../components/Button.jsx'
import { useAuth } from '../../hooks/useAuth.js'
import AccountInfoForm from './AccountInfoForm.jsx'
import AvatarCard from './AvatarCard.jsx'
import '../services/ServicesPage.css'
import '../auth/AuthPages.css'
import './AccountPage.css'

const ROLE_LABELS = {
  voyageur: 'Compte voyageur',
  prestataire: 'Compte prestataire',
  admin: 'Compte administrateur',
}

/**
 * /mon-compte, pour tout utilisateur connecté : photo de profil (US1.6), informations du compte
 * (et statut de validation d'un prestataire) et lien vers le mot de passe.
 */
export default function AccountPage() {
  const { user } = useAuth()

  return (
    <section className="services-page compte-page" aria-labelledby="compte-titre">
      <title>Mon compte — Rehla.tn</title>
      <div className="container">
        <header className="services-page__header">
          <p className="surtitre">Mon compte</p>
          <h1 id="compte-titre" className="titre-1">
            {user.name}
          </h1>
          <p className="texte-l compte-page__intro">{ROLE_LABELS[user.role] ?? 'Mon compte'}</p>
        </header>

        <div className="compte-page__grid">
          <div className="compte-page__aside">
            <AvatarCard />

            <section className="compte-card" aria-labelledby="compte-mdp-titre">
              <h2 id="compte-mdp-titre" className="titre-3 compte-card__title">
                Mot de passe
              </h2>
              <p className="texte-s compte-card__hint">
                Pour votre sécurité, le mot de passe se modifie sur une page à part.
              </p>
              <div className="compte-card__actions">
                <Button to="/mon-compte/mot-de-passe" variant="secondary" icon={KeyRound}>
                  Modifier mon mot de passe
                </Button>
              </div>
            </section>
          </div>

          <AccountInfoForm />
        </div>
      </div>
    </section>
  )
}
