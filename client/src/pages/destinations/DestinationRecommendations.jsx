import { Sparkles } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Button from '../../components/Button.jsx'
import Icon from '../../components/Icon.jsx'
import ServiceCard, { ServiceCardSkeleton } from '../../components/ServiceCard.jsx'
import { getProfileLabel, TRAVELER_PROFILES } from '../../data/travelerProfiles.js'
import { useAuth } from '../../hooks/useAuth.js'
import { updateMyProfile } from '../../lib/accountApi.js'
import { fetchRecommendations } from '../../lib/destinationsApi.js'
import './DestinationRecommendations.css'

export const RECOMMENDATIONS_LIMIT = 6
const SKELETONS = 3

/**
 * Voyageur sans profil : choix rapide du profil (PUT /api/users/me), puis la session est relue
 * et les recommandations se recalculent (la clé de requête contient le profil). Lien vers
 * « Mon compte » pour le modifier plus tard.
 */
function ProfilePrompt() {
  const { refreshUser } = useAuth()
  const [busy, setBusy] = useState(null)
  const [error, setError] = useState(null)

  const chooseProfile = async (profile) => {
    setBusy(profile)
    setError(null)
    try {
      await updateMyProfile(profile)
      await refreshUser()
    } catch (err) {
      setError(err.message)
      setBusy(null)
    }
  }

  return (
    <div className="reco__prompt">
      <p className="texte-s" id="reco-profil">
        Indiquez votre profil pour des suggestions plus adaptées à votre voyage.
      </p>
      <div className="reco__prompt-actions" role="group" aria-labelledby="reco-profil">
        {TRAVELER_PROFILES.map((profile) => (
          <Button
            key={profile.value}
            type="button"
            variant="secondary"
            size="sm"
            disabled={busy !== null}
            aria-busy={busy === profile.value || undefined}
            onClick={() => chooseProfile(profile.value)}
          >
            {profile.label}
          </Button>
        ))}
      </div>
      <p className="legende reco__prompt-link">
        Vous pouvez aussi le modifier à tout moment dans <Link to="/mon-compte">Mon compte</Link>.
      </p>
      {error && (
        <p className="reco__prompt-error legende" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

/**
 * Section « Recommandé pour vous » (voyageur) ou « Les incontournables » (visiteur) d'une
 * destination (US3.6) : rangée de ServiceCard avec, sur chaque carte, les raisons du choix.
 * Masquée s'il n'y a rien à recommander.
 */
export default function DestinationRecommendations({ slug, destinationName }) {
  const { user, loading: sessionLoading } = useAuth()
  const isTraveler = user?.role === 'voyageur'
  const [reload, setReload] = useState(0)
  const [state, setState] = useState({ key: null, data: null, error: null })

  // La session fait partie de la clé : connexion, déconnexion ou nouveau profil
  // → nouveau calcul.
  const requestKey = `${slug}|${user?._id ?? ''}|${user?.profile ?? ''}|${reload}`

  useEffect(() => {
    // Attendre la session : sinon un voyageur recevrait d'abord la version « visiteur ».
    if (sessionLoading) return undefined
    const controller = new AbortController()
    fetchRecommendations(slug, { limit: RECOMMENDATIONS_LIMIT }, { signal: controller.signal })
      .then((res) => setState({ key: requestKey, data: res, error: null }))
      .catch((err) => {
        if (err.name === 'AbortError') return
        setState({ key: requestKey, data: null, error: err.message })
      })
    return () => controller.abort()
  }, [slug, sessionLoading, requestKey])

  const loading = sessionLoading || state.key !== requestKey
  const items = loading ? [] : (state.data?.items ?? [])
  const personalized = loading ? isTraveler : Boolean(state.data?.personalized)
  const profileLabel = getProfileLabel(state.data?.profile)

  if (!loading && !state.error && items.length === 0) return null

  const title = personalized ? 'Recommandé pour vous' : 'Les incontournables'
  const intro = personalized
    ? `Une sélection à ${destinationName} selon ${
        profileLabel ? `votre profil (${profileLabel.toLowerCase()}), ` : ''
      }vos favoris et vos avis.`
    : `Les adresses les mieux notées et les promotions en cours à ${destinationName}.`

  return (
    <section className="reco" aria-labelledby="reco-titre" aria-busy={loading || undefined}>
      <div className="reco__head">
        <p className="surtitre reco__surtitre">
          <Icon icon={Sparkles} size={16} />
          Suggestions
        </p>
        <h2 id="reco-titre" className="titre-3">
          {title}
        </h2>
        <p className="texte-s reco__intro">{intro}</p>
      </div>

      {!loading && personalized && !state.data?.profile && <ProfilePrompt />}

      {loading ? (
        <>
          <p className="visually-hidden" role="status">
            Chargement des recommandations…
          </p>
          <div className="reco__list" aria-hidden="true">
            {Array.from({ length: SKELETONS }, (_, index) => (
              <div key={index} className="reco__item">
                <ServiceCardSkeleton />
              </div>
            ))}
          </div>
        </>
      ) : state.error ? (
        <div className="reco__state" role="alert">
          <h3 className="titre-4">Impossible de charger les recommandations</h3>
          <p className="texte-s reco__intro">{state.error}</p>
          <Button type="button" variant="primary" onClick={() => setReload((n) => n + 1)}>
            Réessayer
          </Button>
        </div>
      ) : (
        <ul className="reco__list" aria-label={title}>
          {items.map(({ service, reasons }) => (
            <li key={service._id} className="reco__item">
              <ServiceCard service={service}>
                {reasons?.length > 0 && (
                  <ul className="reco__reasons" aria-label="Pourquoi cette suggestion">
                    {reasons.map((reason) => (
                      <li key={reason} className="reco__reason legende">
                        {reason}
                      </li>
                    ))}
                  </ul>
                )}
              </ServiceCard>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
