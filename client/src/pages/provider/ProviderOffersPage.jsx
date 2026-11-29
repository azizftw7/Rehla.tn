import {
  ArrowLeft,
  CalendarRange,
  CircleCheck,
  Pencil,
  Percent,
  Plus,
  Tag,
  Trash2,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Button from '../../components/Button.jsx'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import Icon from '../../components/Icon.jsx'
import {
  createOffer,
  deleteOffer,
  fetchMyOffers,
  formatEventPeriod,
  formatOfferDiscount,
  updateOffer,
} from '../../lib/offersApi.js'
import { fetchMyServices, formatServicePrice } from '../../lib/servicesApi.js'
import { FormAlert } from '../auth/AuthLayout.jsx'
import '../services/ServicesPage.css'
import './MyServicesPage.css'
import './ProviderOffersPage.css'

const STATUS_FILTERS = [
  { value: '', label: 'Toutes' },
  { value: 'active', label: 'Actives' },
  { value: 'upcoming', label: 'À venir' },
  { value: 'expired', label: 'Expirées' },
]

const STATUS_LABELS = {
  active: 'Active',
  upcoming: 'À venir',
  expired: 'Expirée',
}

const EMPTY_FORM = {
  service: '',
  title: '',
  discountType: 'percent',
  discountPercent: '',
  discountedPrice: '',
  startDate: '',
  endDate: '',
}

const toDateInput = (value) => {
  if (!value) return ''
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10)
}

export default function ProviderOffersPage() {
  const [services, setServices] = useState([])
  const [servicesLoading, setServicesLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('')
  const [reload, setReload] = useState(0)

  // État de la liste dérivé de la requête : « en chargement » tant que la réponse
  // ne correspond pas aux filtres actuels (pas de setState direct dans l'effet).
  const [offersResponse, setOffersResponse] = useState({ fetchedKey: null, items: [], error: null })
  const offersKey = JSON.stringify({ statusFilter, reload })
  const offersLoading = offersResponse.fetchedKey !== offersKey
  const offersState = {
    loading: offersLoading,
    items: offersResponse.items,
    error: offersLoading ? null : offersResponse.error,
  }

  const [form, setForm] = useState(EMPTY_FORM)
  const [editingId, setEditingId] = useState(null)
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [notice, setNotice] = useState(null)

  const [toDelete, setToDelete] = useState(null)
  const [deleteState, setDeleteState] = useState({ busy: false, error: null })
  const titleRef = useRef(null)

  useEffect(() => {
    const controller = new AbortController()
    fetchMyServices({ page: 1, limit: 100 }, { signal: controller.signal })
      .then((res) => {
        const list = res.items ?? []
        setServices(list)
        setForm((prev) =>
          !prev.service && list.length > 0 ? { ...prev, service: list[0]._id } : prev,
        )
      })
      .catch(() => {})
      .finally(() => setServicesLoading(false))
    return () => controller.abort()
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    fetchMyOffers({ page: 1, limit: 50, status: statusFilter || undefined }, { signal: controller.signal })
      .then((res) =>
        setOffersResponse({ fetchedKey: offersKey, items: res.items ?? [], error: null }),
      )
      .catch((err) => {
        if (err.name === 'AbortError') return
        setOffersResponse({ fetchedKey: offersKey, items: [], error: err.message })
      })
    return () => controller.abort()
  }, [offersKey, statusFilter])

  const resetForm = (defaultServiceId = services[0]?._id || '') => {
    setEditingId(null)
    setFieldErrors({})
    setFormError(null)
    setForm({ ...EMPTY_FORM, service: defaultServiceId })
  }

  const startEdit = (offer) => {
    setEditingId(offer._id)
    setFieldErrors({})
    setFormError(null)
    setNotice(null)
    setForm({
      service: offer.service?._id || services[0]?._id || '',
      title: offer.title || '',
      discountType: offer.discountedPrice != null ? 'price' : 'percent',
      discountPercent: offer.discountPercent != null ? String(offer.discountPercent) : '',
      discountedPrice: offer.discountedPrice != null ? String(offer.discountedPrice) : '',
      startDate: toDateInput(offer.startDate),
      endDate: toDateInput(offer.endDate),
    })
  }

  const validateClient = () => {
    const errors = {}
    if (!form.service) errors.service = 'Choisissez un service.'
    if (!form.title.trim()) errors.title = "Le titre de l'offre est obligatoire."
    if (form.discountType === 'percent') {
      const val = Number(form.discountPercent)
      if (!form.discountPercent || !Number.isFinite(val) || val < 1 || val > 100) {
        errors.discountPercent = 'Indiquez un pourcentage entre 1 et 100 %.'
      }
    } else {
      const val = Number(form.discountedPrice)
      if (form.discountedPrice === '' || !Number.isFinite(val) || val < 0) {
        errors.discountedPrice = 'Indiquez un prix réduit valide (0 ou plus).'
      }
    }
    if (!form.startDate) errors.startDate = 'La date de début est obligatoire.'
    if (!form.endDate) errors.endDate = 'La date de fin est obligatoire.'
    if (form.startDate && form.endDate && form.endDate < form.startDate) {
      errors.endDate = 'La date de fin doit être postérieure ou égale à la date de début.'
    }
    return errors
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setNotice(null)
    setFormError(null)
    const errors = validateClient()
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    const payload = {
      service: form.service,
      title: form.title.trim(),
      startDate: form.startDate,
      endDate: form.endDate,
      ...(form.discountType === 'percent'
        ? { discountPercent: Number(form.discountPercent) }
        : { discountedPrice: Number(form.discountedPrice) }),
    }

    setSubmitting(true)
    try {
      if (editingId) {
        const { offer } = await updateOffer(editingId, payload)
        setNotice(`L’offre « ${offer.title} » a été mise à jour.`)
      } else {
        const { offer } = await createOffer(payload)
        setNotice(`L’offre « ${offer.title} » a été publiée.`)
      }
      resetForm(form.service)
      setReload((n) => n + 1)
    } catch (err) {
      if (Array.isArray(err.details)) {
        const nextErrors = {}
        for (const detail of err.details) {
          if (detail.field) nextErrors[detail.field] = detail.message
        }
        setFieldErrors(nextErrors)
      }
      setFormError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  const confirmDelete = async () => {
    if (!toDelete) return
    setDeleteState({ busy: true, error: null })
    try {
      await deleteOffer(toDelete._id)
      if (editingId === toDelete._id) resetForm()
      setNotice(`L’offre « ${toDelete.title} » a été supprimée.`)
      setToDelete(null)
      setReload((n) => n + 1)
    } catch (err) {
      setDeleteState({ busy: false, error: err.message })
    }
  }

  const selectedService = services.find((s) => s._id === form.service)

  return (
    <section className="services-page mes-services" aria-labelledby="mes-offres-titre">
      <title>Offres promotionnelles — Rehla.tn</title>
      <div className="container">
        <header className="services-page__header mes-services__header">
          <div className="mes-services__heading">
            <p className="surtitre">Espace prestataire</p>
            <h1 id="mes-offres-titre" ref={titleRef} tabIndex={-1} className="titre-1">
              Offres promotionnelles
            </h1>
            <p className="texte-l" style={{ color: 'var(--encre-2)' }}>
              Créez des réductions temporaires pour mettre en avant vos services auprès des voyageurs.
            </p>
          </div>
          <div className="mes-services__header-actions">
            <Button to="/prestataire/services" variant="secondary" icon={ArrowLeft}>
              Mes services
            </Button>
          </div>
        </header>

        {notice && (
          <p className="mes-services__notice texte-s" role="status">
            <Icon icon={CircleCheck} size={18} />
            <span>{notice}</span>
          </p>
        )}

        <div className="mes-offres__layout">
          <aside className="mes-offres__card" aria-labelledby="offre-form-titre">
            <h2 id="offre-form-titre" className="titre-3">
              {editingId ? 'Modifier l’offre' : 'Nouvelle offre promotionnelle'}
            </h2>

            {formError && <FormAlert>{formError}</FormAlert>}

            {!servicesLoading && services.length === 0 ? (
              <div className="services-page__empty" style={{ padding: 'var(--space-4)' }}>
                <p className="texte-m">
                  Publiez d’abord un service avant de créer une offre promotionnelle.
                </p>
                <Button to="/prestataire/services/nouveau" variant="accent" icon={Plus}>
                  Publier un service
                </Button>
              </div>
            ) : (
              <form className="mes-offres__form" onSubmit={handleSubmit} noValidate>
                <div className="mes-offres__field">
                  <label htmlFor="offre-service">Service concerné</label>
                  <select
                    id="offre-service"
                    className="mes-offres__input"
                    value={form.service}
                    onChange={(e) => setForm((f) => ({ ...f, service: e.target.value }))}
                    disabled={servicesLoading || submitting}
                  >
                    {services.map((service) => {
                      const price = formatServicePrice(service)
                      return (
                        <option key={service._id} value={service._id}>
                          {service.name} ({price.main})
                        </option>
                      )
                    })}
                  </select>
                  {fieldErrors.service && (
                    <p className="mes-offres__field-error">{fieldErrors.service}</p>
                  )}
                </div>

                <div className="mes-offres__field">
                  <label htmlFor="offre-titre">Titre de l’offre</label>
                  <input
                    id="offre-titre"
                    type="text"
                    className="mes-offres__input"
                    placeholder="Ex. Séjour d'hiver : -15 %"
                    maxLength={120}
                    value={form.title}
                    onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                    disabled={submitting}
                  />
                  {fieldErrors.title && (
                    <p className="mes-offres__field-error">{fieldErrors.title}</p>
                  )}
                </div>

                <fieldset className="mes-offres__fieldset">
                  <legend>Type de réduction</legend>
                  <div className="mes-offres__radios">
                    <label className="mes-offres__radio">
                      <input
                        type="radio"
                        name="discountType"
                        checked={form.discountType === 'percent'}
                        onChange={() =>
                          setForm((f) => ({ ...f, discountType: 'percent', discountedPrice: '' }))
                        }
                        disabled={submitting}
                      />
                      <span>Pourcentage (%)</span>
                    </label>
                    <label className="mes-offres__radio">
                      <input
                        type="radio"
                        name="discountType"
                        checked={form.discountType === 'price'}
                        onChange={() =>
                          setForm((f) => ({ ...f, discountType: 'price', discountPercent: '' }))
                        }
                        disabled={submitting}
                      />
                      <span>Prix réduit (DT)</span>
                    </label>
                  </div>

                  {form.discountType === 'percent' ? (
                    <div className="mes-offres__field">
                      <label htmlFor="offre-percent">Pourcentage de réduction (%)</label>
                      <input
                        id="offre-percent"
                        type="number"
                        min="1"
                        max="100"
                        step="1"
                        className="mes-offres__input"
                        placeholder="Ex. 15"
                        value={form.discountPercent}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, discountPercent: e.target.value }))
                        }
                        disabled={submitting}
                      />
                      {fieldErrors.discountPercent && (
                        <p className="mes-offres__field-error">{fieldErrors.discountPercent}</p>
                      )}
                    </div>
                  ) : (
                    <div className="mes-offres__field">
                      <label htmlFor="offre-price">
                        Nouveau prix (DT)
                        {selectedService?.price?.amount != null
                          ? ` — tarif normal : ${selectedService.price.amount} DT`
                          : ''}
                      </label>
                      <input
                        id="offre-price"
                        type="number"
                        min="0"
                        step="0.5"
                        className="mes-offres__input"
                        placeholder="Ex. 85"
                        value={form.discountedPrice}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, discountedPrice: e.target.value }))
                        }
                        disabled={submitting}
                      />
                      {fieldErrors.discountedPrice && (
                        <p className="mes-offres__field-error">{fieldErrors.discountedPrice}</p>
                      )}
                    </div>
                  )}
                </fieldset>

                <div className="mes-offres__dates">
                  <div className="mes-offres__field">
                    <label htmlFor="offre-debut">Date de début</label>
                    <input
                      id="offre-debut"
                      type="date"
                      className="mes-offres__input"
                      value={form.startDate}
                      onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))}
                      disabled={submitting}
                    />
                    {fieldErrors.startDate && (
                      <p className="mes-offres__field-error">{fieldErrors.startDate}</p>
                    )}
                  </div>

                  <div className="mes-offres__field">
                    <label htmlFor="offre-fin">Date de fin</label>
                    <input
                      id="offre-fin"
                      type="date"
                      className="mes-offres__input"
                      value={form.endDate}
                      onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))}
                      disabled={submitting}
                    />
                    {fieldErrors.endDate && (
                      <p className="mes-offres__field-error">{fieldErrors.endDate}</p>
                    )}
                  </div>
                </div>

                <div className="mes-offres__form-actions">
                  <Button
                    type="submit"
                    variant="accent"
                    icon={editingId ? Pencil : Percent}
                    disabled={submitting || servicesLoading}
                  >
                    {submitting
                      ? 'Enregistrement…'
                      : editingId
                        ? 'Enregistrer'
                        : 'Publier l’offre'}
                  </Button>
                  {editingId && (
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => resetForm()}
                      disabled={submitting}
                    >
                      Annuler
                    </Button>
                  )}
                </div>
              </form>
            )}
          </aside>

          <div className="mes-offres__list-section">
            <div className="mes-offres__filters" role="group" aria-label="Filtrer par statut">
              {STATUS_FILTERS.map((filter) => (
                <button
                  key={filter.value}
                  type="button"
                  className="mes-offres__filter texte-s"
                  aria-pressed={statusFilter === filter.value}
                  onClick={() => setStatusFilter(filter.value)}
                >
                  {filter.label}
                </button>
              ))}
            </div>

            {offersState.error && <FormAlert>{offersState.error}</FormAlert>}

            {offersState.loading ? (
              <p className="texte-m" style={{ color: 'var(--encre-2)' }}>
                Chargement des offres…
              </p>
            ) : offersState.items.length === 0 ? (
              <div className="services-page__empty">
                <Icon icon={Tag} size={32} />
                <h2 className="titre-3">Aucune offre promotionnelle</h2>
                <p className="texte-m" style={{ color: 'var(--encre-2)' }}>
                  Utilisez le formulaire à gauche pour publier votre première offre temporaire.
                </p>
              </div>
            ) : (
              <ul role="list" className="mes-offres__list">
                {offersState.items.map((offer) => {
                  const discountLabel = formatOfferDiscount(offer)
                  const periodLabel = formatEventPeriod(offer)
                  return (
                    <li key={offer._id} className="mes-offres__item">
                      <div className="mes-offres__item-main">
                        <div className="mes-offres__item-top">
                          {discountLabel && (
                            <span className="mes-offres__discount texte-s">{discountLabel}</span>
                          )}
                          <span
                            className={`mes-offres__status mes-offres__status--${offer.status} texte-xs`}
                          >
                            {STATUS_LABELS[offer.status] || offer.status}
                          </span>
                          <h3 className="titre-3" style={{ margin: 0 }}>
                            {offer.title}
                          </h3>
                        </div>

                        {offer.service && (
                          <p className="mes-offres__meta texte-s">
                            <span>Service :</span>
                            <Link
                              to={`/services/${offer.service._id}`}
                              className="mes-offres__service-link"
                            >
                              {offer.service.name}
                            </Link>
                          </p>
                        )}

                        {periodLabel && (
                          <p className="mes-offres__meta texte-s">
                            <Icon icon={CalendarRange} size={16} />
                            <span>{periodLabel}</span>
                          </p>
                        )}
                      </div>

                      <div className="mes-offres__item-actions">
                        <Button
                          type="button"
                          variant="secondary"
                          icon={Pencil}
                          onClick={() => startEdit(offer)}
                        >
                          Modifier
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          icon={Trash2}
                          onClick={() => {
                            setDeleteState({ busy: false, error: null })
                            setToDelete(offer)
                          }}
                        >
                          Supprimer
                        </Button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </div>
      </div>

      {toDelete && (
        <ConfirmDialog
          title="Supprimer cette offre ?"
          confirmLabel="Supprimer"
          confirmIcon={Trash2}
          busy={deleteState.busy}
          busyLabel="Suppression…"
          error={deleteState.error}
          onConfirm={confirmDelete}
          onCancel={() => setToDelete(null)}
        >
          <p className="texte-m">
            L’offre <strong>« {toDelete.title} »</strong> sera définitivement retirée.
          </p>
        </ConfirmDialog>
      )}
    </section>
  )
}