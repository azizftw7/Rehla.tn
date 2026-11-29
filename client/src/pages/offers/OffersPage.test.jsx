import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import ServiceCard from '../../components/ServiceCard.jsx'
import OffersPage from './OffersPage.jsx'

const mockOffers = [
  {
    _id: 'o1',
    title: 'Promo Séjour Mahdia -20%',
    discountPercent: 20,
    startDate: '2026-11-01T00:00:00.000Z',
    endDate: '2026-12-31T23:59:59.000Z',
    service: {
      _id: 's1',
      name: 'Dar El Bhar',
      type: 'hebergement',
      price: { amount: 150, unit: 'nuit' },
      destination: { _id: 'd1', name: 'Mahdia', slug: 'mahdia', region: 'Sahel' },
      photos: [],
    },
  },
]

describe('OffersPage et badge promotionnel (US5.2)', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('affiche les offres actives et filtre par destination ou catégorie', async () => {
    const user = userEvent.setup()
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = String(input)
      if (url.includes('/destinations')) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({
            items: [{ _id: 'd1', name: 'Mahdia', slug: 'mahdia', region: 'Sahel' }],
          }),
        })
      }
      return Promise.resolve({
        ok: true,
        status: 200,
        json: async () => ({ items: mockOffers, total: 1, page: 1, pages: 1 }),
      })
    })

    render(
      <MemoryRouter initialEntries={['/offres']}>
        <OffersPage />
      </MemoryRouter>,
    )

    expect(await screen.findByText('Promo Séjour Mahdia -20%')).toBeInTheDocument()
    expect(screen.getByText('Dar El Bhar')).toBeInTheDocument()
    expect(screen.getAllByText('-20 %')).toHaveLength(2)

    await user.selectOptions(screen.getByLabelText('Destination'), 'd1')
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        expect.stringContaining('/offers?page=1&limit=12&destination=d1'),
        expect.anything(),
      )
    })

    await user.selectOptions(screen.getByLabelText('Catégorie'), 'hebergement')
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        expect.stringContaining('type=hebergement'),
        expect.anything(),
      )
    })
  })

  it('affiche le badge promotionnel sur ServiceCard quand activeOffer est présent', () => {
    render(
      <MemoryRouter>
        <ServiceCard
          service={{
            _id: 's1',
            type: 'hebergement',
            name: 'Dar El Bhar',
            destination: { name: 'Mahdia' },
            price: { amount: 150, unit: 'nuit' },
            activeOffer: {
              _id: 'o1',
              title: 'Promo Séjour Mahdia -20%',
              discountPercent: 20,
            },
          }}
        />
      </MemoryRouter>,
    )

    expect(screen.getByText('-20 %')).toBeInTheDocument()
  })
})