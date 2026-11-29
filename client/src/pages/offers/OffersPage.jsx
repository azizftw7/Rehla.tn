import { CalendarClock, MapPin, RotateCcw, Tag } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Button from '../../components/Button.jsx'
import Icon from '../../components/Icon.jsx'
import { CATEGORIES } from '../../data/categories.js'
import {
  fetchPublicOffers,
  formatOfferDiscount,
  formatOfferEnd,
} from '../../lib/offersApi.js'
import { fetchDestinationsList, formatServicePrice } from '../../lib/servicesApi.js'
import './OffersPage.css'

const SERVICE_CATEGORIES = CATEGORIES.filter((cat) => cat.type !== 'transport')
const CATEGORY_MAP = Object.fromEntries(CATEGORIES.map((cat) => [cat.type, cat]))
const PAGE_LIMIT = 12

export default function OffersPage() {
  const [searchParams, setSearchParams] = useSearchParams()

  const destination = searchParams.get('destination') || ''
  const type = searchParams.get('type') || ''
  const page = Math.max(1, Number(searchParams.get('page')) || 1)

  const [destinations, setDestinations] = useState([])
  const [reload, setReload] = useState(0)
  const [requestState, setRequestState] = useState({
    fetchedKey: null,
    data: { items: [], total: 0, page: 1, pages: 0 },
    error: null,
  })

  const requestKey = JSON.stringify({ destination, type, page, reload })

  useEffect(() => {
    const controller = new AbortController()
    fetchDestinationsList({ signal: controller.signal })
      .then((res) => setDestinations(res.items || []))
      .catch((err) => {
        if (err.name !== 'AbortError') setDestinations([])
      })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    fetchPublicOffers({ page, limit: PAGE_LIMIT, destination, type }, { signal: controller.signal })
      .then((res) => {
        setRequestState({ fetchedKey: requestKey, data: res, error: null })
      })
      .catch((err) => {
        if (err.name === 'AbortError') return
        setRequestState({
          fetchedKey: requestKey,
          data: { items: [], total: 0, page: 1, pages: 0 },
          error: err.message,
        })
      })
    return () => controller.abort()
  }, [requestKey, page, destination, type])

  const loading = requestState.fetchedKey !== requestKey
  const { data, error } = requestState
  const hasFilters = Boolean(destination || type)

  const updateParams = (updates, resetPage = true) => {
    const next = new URLSearchParams(searchParams)
    Object.entries(updates).forEach(([key, value]) => {
      if (!value) next.delete(key)
      else next.set(key, String(value))
    })
    if (resetPage) next.delete('page')
    setSearchParams(next)
  }

  return (
    <section className="offers-page" aria-labelledby="offers-titre">
      <div className="container">
        <header className="offers-page__header">
          <p className="surtitre">Bons plans en Tunisie</p>
          <h1 id="offers-titre" className="titre-1">
            Offres et promotions en cours
          </h1>
          <p className="texte-l" style={{ color: 'var(--encre-2)' }}>
            Réductions et tarifs préférentiels proposés par nos prestataires vérifiés.
          </p>
        </header>

        <div className="offers-page__filters">
          <div className="offers-page__field">
            <label htmlFor="offre-destination" className="legende">
              Destination
            </label>
            <select
              id="offre-destination"
              className="offers-page__input texte-s"
              value={destination}
              onChange={(e) => updateParams({ destination: e.target.value })}
            >
              <option value="">Toutes les destinations</option>
              {destinations.map((dest) => (
                <option key={dest._id} value={dest._id}>
                  {dest.name} ({dest.region})
                </option>
              ))}
            </select>
          </div>

          <div className="offers-page__field">
            <label htmlFor="offre-type" className="legende">
              Catégorie
            </label>
            <select
              id="offre-type"
              className="offers-page__input texte-s"
              value={type}
              onChange={(e) => updateParams({ type: e.target.value })}
            >
              <option value="">Toutes les catégories</option>
              {SERVICE_CATEGORIES.map((cat) => (
                <option key={cat.type} value={cat.type}>
                  {cat.title}
                </option>
              ))}
            </select>
          </div>

          {hasFilters && (
            <Button
              type="button"
              variant="ghost"
              onClick={() => setSearchParams({})}
            >
              <Icon icon={RotateCcw} size={15} />
              Réinitialiser
            </Button>
          )}
        </div>

        <div className="offers-page__toolbar texte-s">
          <p>
            {loading
              ? 'Chargement des offres…'
              : `${data.total} offre${data.total > 1 ? 's' : ''} active${data.total > 1 ? 's' : ''}`}
          </p>
        </div>

        {error ? (
          <div className="offers-page__state" role="alert">
            <h2 className="titre-4">Impossible de charger les offres</h2>
            <p className="texte-s" style={{ color: 'var(--encre-2)' }}>
              {error}
            </p>
            <Button type="button" variant="primary" onClick={() => setReload((n) => n + 1)}>
              Réessayer
            </Button>
          </div>
        ) : loading ? (
          <div className="offers-page__grid">
            {Array.from({ length: 6 }, (_, index) => (
              <div key={index} className="offer-public-card skeleton" style={{ height: 280 }} />
            ))}
          </div>
        ) : data.items.length === 0 ? (
          <div className="offers-page__state">
            <h2 className="titre-4">Aucune offre active pour ces critères</h2>
            <p className="texte-s" style={{ color: 'var(--encre-2)' }}>
              Consultez l’ensemble des services ou modifiez vos filtres.
            </p>
            <Link to="/services" className="btn btn--secondary">
              Voir tous les services
            </Link>
          </div>
        ) : (
          <>
            <div className="offers-page__grid">
              {data.items.map((offer) => {
                const service = offer.service
                if (!service) return null
                const category = CATEGORY_MAP[service.type]
                const discountLabel = formatOfferDiscount(offer)
                const endLabel = formatOfferEnd(offer)
                const basePrice = formatServicePrice(service)

                return (
                  <article key={offer._id} className="offer-public-card">
                    <div className="offer-public-card__media">
                      {service.photos?.[0] ? (
                        <img
                          src={service.photos[0]}
                          alt={service.name}
                          loading="lazy"
                        />
                      ) : (
                        <div className="offer-public-card__placeholder" aria-hidden="true">
                          <Icon icon={Tag} size={32} />
                        </div>
                      )}
                      {discountLabel && (
                        <span className="offer-public-card__badge legende">
                          <Icon icon={Tag} size={13} />
                          {discountLabel}
                        </span>
                      )}
                    </div>

                    <div className="offer-public-card__body">
                      <div className="offer-public-card__meta legende">
                        {category && <span>{category.label}</span>}
                        {service.destination?.name && (
                          <span className="offer-public-card__dest">
                            <Icon icon={MapPin} size={13} />
                            {service.destination.name}
                          </span>
                        )}
                      </div>

                      <h2 className="titre-4">
                        <Link
                          to={`/services/${service._id}`}
                          className="offer-public-card__link"
                        >
                          {offer.title}
                        </Link>
                      </h2>

                      <p className="texte-s" style={{ color: 'var(--encre-2)' }}>
                        {service.name}
                      </p>

                      {endLabel && (
                        <p className="offer-public-card__end legende">
                          <Icon icon={CalendarClock} size={14} />
                          Valable {endLabel}
                        </p>
                      )}

                      <div className="offer-public-card__footer">
                        <span className="prix">
                          {offer.discountedPrice != null
                            ? `${offer.discountedPrice} DT`
                            : discountLabel}
                        </span>
                        {basePrice.main && basePrice.main !== 'Sur demande' && (
                          <span className="offer-public-card__old legende">
                            Tarif normal : {basePrice.main} {basePrice.unit}
                          </span>
                        )}
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>

            {data.pages > 1 && (
              <nav className="offers-page__pagination" aria-label="Pagination des offres">
                <Button
                  type="button"
                  variant="ghost"
                  disabled={page <= 1}
                  onClick={() => updateParams({ page: page - 1 }, false)}
                >
                  Précédent
                </Button>
                <span className="texte-s">
                  Page {data.page} sur {data.pages}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  disabled={page >= data.pages}
                  onClick={() => updateParams({ page: page + 1 }, false)}
                >
                  Suivant
                </Button>
              </nav>
            )}
          </>
        )}
      </div>
    </section>
  )
}