import { apiDelete, apiGet, apiPost, apiPut } from './api.js'

export { formatEventPeriod, formatOfferDiscount, formatOfferEnd } from './servicesApi.js'

export function fetchPublicOffers({ page = 1, limit = 12, destination, type } = {}, options = {}) {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) })
  if (destination) params.set('destination', destination)
  if (type) params.set('type', type)
  return apiGet(`/offers?${params.toString()}`, options)
}

export function fetchMyOffers({ page = 1, limit = 12, status } = {}, options = {}) {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) })
  if (status) params.set('status', status)
  return apiGet(`/provider/offers?${params.toString()}`, options)
}

export function createOffer(payload, options = {}) {
  return apiPost('/provider/offers', payload, options)
}

export function updateOffer(id, payload, options = {}) {
  return apiPut(`/provider/offers/${encodeURIComponent(id)}`, payload, options)
}

export function deleteOffer(id, options = {}) {
  return apiDelete(`/provider/offers/${encodeURIComponent(id)}`, options)
}