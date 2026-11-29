import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { jsonResponse, LocationDisplay, mockApi } from '../../test/utils.jsx'
import ProviderOffersPage from './ProviderOffersPage.jsx'

const SERVICES = [
  { _id: 's1', name: 'Dar Yasmine', price: { amount: 120, unit: 'nuit' } },
  { _id: 's2', name: 'Excursion Djerba', price: { amount: 80, unit: 'personne' } },
]

const ACTIVE_OFFER = {
  _id: 'o1',
  title: "Séjour d'hiver : -15 %",
  discountPercent: 15,
  discountedPrice: null,
  startDate: '2026-11-01T00:00:00.000Z',
  endDate: '2026-12-15T00:00:00.000Z',
  status: 'active',
  service: { _id: 's1', name: 'Dar Yasmine' },
}

const UPCOMING_OFFER = {
  _id: 'o2',
  title: 'Tarif printemps',
  discountPercent: null,
  discountedPrice: 65,
  startDate: '2027-03-01T00:00:00.000Z',
  endDate: '2027-03-20T00:00:00.000Z',
  status: 'upcoming',
  service: { _id: 's2', name: 'Excursion Djerba' },
}

const page = (items) => jsonResponse({ items, total: items.length, page: 1, pages: 1 })

function renderPage(routes = {}) {
  const fetchMock = mockApi({
    'GET /provider/services': () => page(SERVICES),
    'GET /provider/offers': () => page([ACTIVE_OFFER, UPCOMING_OFFER]),
    ...routes,
  })
  render(
    <MemoryRouter initialEntries={['/prestataire/offres']}>
      <Routes>
        <Route path="/prestataire/offres" element={<ProviderOffersPage />} />
        <Route path="*" element={<LocationDisplay />} />
      </Routes>
    </MemoryRouter>,
  )
  return fetchMock
}

describe('ProviderOffersPage — offres promotionnelles (US6.3)', () => {
  it('affiche les offres existantes avec le badge de réduction, le statut et le service lié', async () => {
    renderPage()

    expect(
      screen.getByRole('heading', { level: 1, name: 'Offres promotionnelles' }),
    ).toBeInTheDocument()

    const list = await screen.findByRole('list')
    const [first, second] = within(list).getAllByRole('listitem')

    expect(within(first).getByText('-15 %')).toBeInTheDocument()
    expect(within(first).getByText('Active')).toBeInTheDocument()
    expect(within(first).getByRole('link', { name: 'Dar Yasmine' })).toHaveAttribute(
      'href',
      '/services/s1',
    )

    expect(within(second).getByText('65 DT')).toBeInTheDocument()
    expect(within(second).getByText('À venir')).toBeInTheDocument()
  })

  it('valide les champs obligatoires et publie une nouvelle offre', async () => {
    const user = userEvent.setup()
    let postedBody = null

    renderPage({
      'POST /provider/offers': (_url, init) => {
        postedBody = JSON.parse(init.body)
        return jsonResponse(
          {
            offer: {
              _id: 'o3',
              ...postedBody,
              discountedPrice: null,
              status: 'active',
              service: { _id: 's1', name: 'Dar Yasmine' },
            },
          },
          201,
        )
      },
    })

    await screen.findByRole('list')

    // Soumission vide -> erreurs de validation côté client
    await user.click(screen.getByRole('button', { name: 'Publier l’offre' }))
    expect(await screen.findByText("Le titre de l'offre est obligatoire.")).toBeInTheDocument()

    await user.type(screen.getByLabelText('Titre de l’offre'), 'Promo été')
    await user.type(screen.getByLabelText('Pourcentage de réduction (%)'), '20')
    await user.type(screen.getByLabelText('Date de début'), '2026-12-01')
    await user.type(screen.getByLabelText('Date de fin'), '2026-12-10')
    await user.click(screen.getByRole('button', { name: 'Publier l’offre' }))

    await waitFor(() => {
      expect(postedBody).toEqual({
        service: 's1',
        title: 'Promo été',
        discountPercent: 20,
        startDate: '2026-12-01',
        endDate: '2026-12-10',
      })
    })
    expect(await screen.findByRole('status')).toHaveTextContent('Promo été')
  })

  it('filtre par statut et permet de modifier et supprimer une offre', async () => {
    const user = userEvent.setup()
    let deletedId = null
    let updatedPayload = null

    const fetchMock = renderPage({
      'PUT /provider/offers/o1': (_url, init) => {
        updatedPayload = JSON.parse(init.body)
        return jsonResponse({
          offer: {
            ...ACTIVE_OFFER,
            ...updatedPayload,
            discountPercent: null,
          },
        })
      },
      'DELETE /provider/offers/o2': () => {
        deletedId = 'o2'
        return new Response(null, { status: 204 })
      },
    })

    await screen.findByRole('list')

    // Filtrer par statut « Actives »
    await user.click(screen.getByRole('button', { name: 'Actives' }))
    await waitFor(() => {
      const lastUrl = new URL(fetchMock.mock.calls.at(-1)[0])
      expect(lastUrl.searchParams.get('status')).toBe('active')
    })

    // Re-récupérer les éléments de liste après le rechargement du filtre
    const listAfterFilter = await screen.findByRole('list')
    const [first] = within(listAfterFilter).getAllByRole('listitem')

    // Modifier la première offre (passer en prix réduit)
    await user.click(within(first).getByRole('button', { name: 'Modifier' }))
    await user.click(screen.getByLabelText('Prix réduit (DT)'))
    await user.type(screen.getByLabelText(/Nouveau prix \(DT\)/), '90')
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }))

    await waitFor(() => {
      expect(updatedPayload).toMatchObject({
        service: 's1',
        title: "Séjour d'hiver : -15 %",
        discountedPrice: 90,
      })
    })

    // Supprimer la deuxième offre (la liste est rechargée après l'enregistrement)
    expect(await screen.findByRole('status')).toHaveTextContent('mise à jour')
    const listAfterSave = await screen.findByRole('list')
    const second = within(listAfterSave).getAllByRole('listitem')[1]
    await user.click(within(second).getByRole('button', { name: 'Supprimer' }))
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Supprimer' }))

    await waitFor(() => {
      expect(deletedId).toBe('o2')
    })
  })
})