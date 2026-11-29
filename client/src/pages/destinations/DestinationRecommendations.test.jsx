import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AuthContext } from '../../context/authContextDef.js'
import { jsonResponse, mockApi } from '../../test/utils.jsx'
import DestinationRecommendations from './DestinationRecommendations.jsx'

const RECO_PATH = 'GET /destinations/djerba/recommandations'

const DAR = {
  _id: 's1',
  type: 'hebergement',
  name: 'Dar Yasmine',
  destination: { _id: 'd1', name: 'Djerba', slug: 'djerba' },
  price: { amount: 120, unit: 'nuit' },
  ratingAverage: 4.7,
  ratingCount: 6,
  photos: [],
  activeOffer: null,
}
const KAYAK = {
  _id: 's2',
  type: 'activite',
  name: 'Balade en kayak',
  destination: { _id: 'd1', name: 'Djerba', slug: 'djerba' },
  free: true,
  photos: [],
  activeOffer: { _id: 'o1', title: 'Été', discountPercent: 15, endDate: '2027-01-01' },
}

const response = (items, extra = {}) =>
  jsonResponse({ items, personalized: false, profile: null, ...extra })

const TRAVELER = { _id: 'u1', name: 'Amel Ben Salah', role: 'voyageur', profile: 'etudiant' }

/** Session simulée : refreshUser relit le compte via GET /users/me, comme AuthContext. */
function Session({ initialUser, sessionLoading = false, children }) {
  const [user, setUser] = useState(initialUser)
  const refreshUser = async () => {
    const res = await fetch('http://localhost:5000/api/users/me')
    const body = await res.json()
    setUser(body.user)
    return body.user
  }
  return (
    <AuthContext
      value={{ user, token: user ? 'jeton' : null, loading: sessionLoading, refreshUser }}
    >
      {children}
    </AuthContext>
  )
}

function renderSection({ user = null, sessionLoading = false } = {}) {
  return render(
    <MemoryRouter>
      <Session initialUser={user} sessionLoading={sessionLoading}>
        <DestinationRecommendations slug="djerba" destinationName="Djerba" />
      </Session>
    </MemoryRouter>,
  )
}

describe('DestinationRecommendations (US3.6)', () => {
  it('visiteur : « Les incontournables », cartes et raisons en pastilles', async () => {
    const fetchMock = mockApi({
      [RECO_PATH]: () =>
        response([
          { service: DAR, reasons: ['Bien noté (4,7/5)'] },
          { service: KAYAK, reasons: ['Promo en cours'] },
        ]),
    })
    renderSection()

    expect(screen.getByRole('status')).toHaveTextContent('Chargement des recommandations')
    expect(
      await screen.findByRole('heading', { level: 2, name: 'Les incontournables' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/mieux notées et les promotions en cours à Djerba/),
    ).toBeInTheDocument()

    const list = screen.getByRole('list', { name: 'Les incontournables' })
    const cards = within(list).getAllByRole('article')
    expect(cards).toHaveLength(2)
    expect(within(cards[0]).getByRole('link', { name: 'Dar Yasmine' })).toHaveAttribute(
      'href',
      '/services/s1',
    )
    expect(
      within(cards[0]).getByRole('list', { name: 'Pourquoi cette suggestion' }),
    ).toHaveTextContent('Bien noté (4,7/5)')
    // Badge promo de ServiceCard.
    expect(within(cards[1]).getByText('-15 %')).toBeInTheDocument()
    expect(within(cards[1]).getByText('Promo en cours')).toBeInTheDocument()

    const url = new URL(fetchMock.mock.calls[0][0])
    expect(url.pathname).toBe('/api/destinations/djerba/recommandations')
    expect(url.searchParams.get('limit')).toBe('6')
    // Pas de message de profil pour un visiteur.
    expect(screen.queryByText(/Indiquez votre profil/)).not.toBeInTheDocument()
  })

  it('voyageur : « Recommandé pour vous », avec son profil dans le texte', async () => {
    mockApi({
      [RECO_PATH]: () =>
        response([{ service: KAYAK, reasons: ['Gratuit', 'Adapté aux étudiants'] }], {
          personalized: true,
          profile: 'etudiant',
        }),
    })
    renderSection({ user: TRAVELER })

    expect(
      await screen.findByRole('heading', { level: 2, name: 'Recommandé pour vous' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/selon votre profil \(étudiant\), vos favoris et vos avis/),
    ).toBeInTheDocument()
    expect(screen.getByText('Adapté aux étudiants')).toBeInTheDocument()
    expect(screen.queryByText(/Indiquez votre profil/)).not.toBeInTheDocument()
  })

  it('attend la session avant de demander les recommandations', () => {
    const fetchMock = mockApi({ [RECO_PATH]: () => response([]) })
    renderSection({ sessionLoading: true })

    expect(screen.getByRole('status')).toHaveTextContent('Chargement des recommandations')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('voyageur sans profil : choix du profil puis nouveau calcul', async () => {
    const user = userEvent.setup()
    let savedProfile = null
    const fetchMock = mockApi({
      [RECO_PATH]: () =>
        savedProfile
          ? response([{ service: DAR, reasons: ['Adapté aux touristes'] }], {
              personalized: true,
              profile: savedProfile,
            })
          : response([{ service: DAR, reasons: [] }], { personalized: true, profile: null }),
      'PUT /users/me': (body) => {
        savedProfile = body.profile
        return jsonResponse({ user: { ...TRAVELER, profile: body.profile } })
      },
      'GET /users/me': () => jsonResponse({ user: { ...TRAVELER, profile: savedProfile } }),
    })
    renderSection({ user: { ...TRAVELER, profile: undefined } })

    const group = await screen.findByRole('group', { name: /Indiquez votre profil/ })
    expect(within(group).getAllByRole('button').map((b) => b.textContent)).toEqual([
      'Étudiant',
      'Résident',
      'Touriste',
    ])
    expect(screen.getByRole('link', { name: 'Mon compte' })).toHaveAttribute('href', '/mon-compte')
    // Sans raison, la carte n'affiche pas de liste de pastilles.
    expect(
      screen.queryByRole('list', { name: 'Pourquoi cette suggestion' }),
    ).not.toBeInTheDocument()

    await user.click(within(group).getByRole('button', { name: 'Touriste' }))

    expect(await screen.findByText('Adapté aux touristes')).toBeInTheDocument()
    expect(savedProfile).toBe('touriste')
    expect(screen.queryByText(/Indiquez votre profil/)).not.toBeInTheDocument()
    const recoCalls = fetchMock.mock.calls.filter(([url]) => url.includes('/recommandations'))
    expect(recoCalls).toHaveLength(2)
  })

  it('erreur : message clair et « Réessayer » relance la requête', async () => {
    const user = userEvent.setup()
    let calls = 0
    mockApi({
      [RECO_PATH]: () => {
        calls += 1
        return calls === 1
          ? jsonResponse({ message: 'Service momentanément indisponible.' }, 503)
          : response([{ service: DAR, reasons: ['Bien noté (4,7/5)'] }])
      },
    })
    renderSection()

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Impossible de charger les recommandations')
    expect(alert).toHaveTextContent('Service momentanément indisponible.')

    await user.click(within(alert).getByRole('button', { name: 'Réessayer' }))

    expect(await screen.findByText('Bien noté (4,7/5)')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('rien à recommander : la section est masquée', async () => {
    const fetchMock = mockApi({ [RECO_PATH]: () => response([]) })
    const { container } = renderSection()

    await waitFor(() => expect(fetchMock).toHaveBeenCalled())
    await waitFor(() => expect(container).toBeEmptyDOMElement())
    expect(screen.queryByRole('heading')).not.toBeInTheDocument()
  })

  it('profil : une erreur d’enregistrement est affichée', async () => {
    const user = userEvent.setup()
    mockApi({
      [RECO_PATH]: () => response([{ service: DAR, reasons: [] }], { personalized: true }),
      'PUT /users/me': () => jsonResponse({ message: 'Profil invalide.' }, 400),
    })
    renderSection({ user: { ...TRAVELER, profile: undefined } })

    await user.click(await screen.findByRole('button', { name: 'Étudiant' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Profil invalide.')
    expect(screen.getByRole('button', { name: 'Étudiant' })).toBeEnabled()
  })
})
