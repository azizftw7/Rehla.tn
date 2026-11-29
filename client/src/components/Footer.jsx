import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth.js'
import { canBecomeProvider } from '../lib/providerApproval.js'
import Logo from './Logo.jsx'
import './Footer.css'

/**
 * Colonnes du pied de page selon la session :
 * - « Devenir prestataire » : visiteur ou voyageur ;
 * - « Espace prestataire » : son espace pour un prestataire, l'inscription prestataire pour un
 *   visiteur, absent pour un voyageur ou un admin ;
 * - Connexion / Inscription : seulement si personne n'est connecté (« Mon compte » sinon).
 * Pendant la vérification de la session, les liens qui en dépendent sont masqués.
 */
function getColumns({ user, loading }) {
  const visitor = !loading && !user
  const providerLinks = [
    canBecomeProvider({ user, loading }) && {
      to: '/inscription?role=prestataire',
      label: 'Devenir prestataire',
    },
    user?.role === 'prestataire' && { to: '/prestataire/services', label: 'Espace prestataire' },
    visitor && { to: '/inscription?role=prestataire', label: 'Espace prestataire' },
  ]
  const accountLinks = user
    ? [
        { to: '/mon-compte', label: 'Mon profil' },
        { to: '/mon-compte/mot-de-passe', label: 'Mot de passe' },
      ]
    : [
        visitor && { to: '/connexion', label: 'Connexion' },
        visitor && { to: '/inscription', label: 'Inscription' },
      ]

  return [
    {
      title: 'Explorer',
      links: [
        { to: '/destinations', label: 'Destinations' },
        { to: '/offres', label: 'Offres' },
        { to: '/partage', label: 'Partage de voyage' },
      ],
    },
    { title: 'Prestataires', links: providerLinks.filter(Boolean) },
    { title: 'Mon compte', links: accountLinks.filter(Boolean) },
  ].filter((column) => column.links.length > 0)
}

export default function Footer() {
  const columns = getColumns(useAuth())

  return (
    <footer className="footer">
      <div className="container footer__inner">
        <div className="footer__brand">
          <Logo />
          <p className="texte-s">
            Préparez votre déplacement en Tunisie : tout ce qu’il faut autour de votre destination,
            sur une seule carte.
          </p>
        </div>

        {columns.map((column) => (
          <nav key={column.title} className="footer__col" aria-label={column.title}>
            <h2 className="footer__title">{column.title}</h2>
            <ul role="list">
              {column.links.map((link) => (
                <li key={link.label}>
                  <Link to={link.to}>{link.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className="container footer__bottom texte-s">
        <p>© {new Date().getFullYear()} Rehla.tn — projet étudiant.</p>
        <p>Pas de réservation ni de paiement sur le site : contactez directement les prestataires.</p>
      </div>
    </footer>
  )
}
