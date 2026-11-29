import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AuthContext } from '../../context/authContextDef.js'
import { jsonResponse, mockApi } from '../../test/utils.jsx'
import ProfilePage from './ProfilePage.jsx'

const TRAVELER = {
  _id: 'u1',
  name: 'Amel Ben Salah',
  email: 'amel@example.com',
  role: 'voyageur',
}
const PROVIDER = {
  _id: 'p1',
  name: 'Karim Jlassi',
  email: 'karim@example.com',
  role: 'prestataire',
  provider: {
    businessName: 'Dar Yasmine',
    activityType: 'hebergement',
    city: 'Djerba',
    phone: '+216 70 000 000',
    approval: 'en_attente',
  },
}

/** Session simulée : refreshUser relit le compte via GET /users/me, comme AuthContext. */
function Session({ initialUser, children }) {
  const [user, setUser] = useState(initialUser)
  const refreshUser = async () => {
    const res = await fetch('http://localhost:5000/api/users/me')
    const body = await res.json()
    setUser(body.user)
    return body.user
  }
  return (
    <AuthContext value={{ user, token: 'jeton', loading: false, refreshUser }}>
      {children}
    </AuthContext>
  )
}

function renderPage(user) {
  return render(
    <MemoryRouter>
      <Session initialUser={user}>
        <ProfilePage />
      </Session>
    </MemoryRouter>,
  )
}

describe('ProfilePage — /mon-compte', () => {
  it('voyageur : modifie son nom et choisit son profil', async () => {
    const user = userEvent.setup()
    let saved = null
    mockApi({
      'PUT /users/me': (body) => {
        saved = body
        return jsonResponse({ user: { ...TRAVELER, ...body } })
      },
      'GET /users/me': () => jsonResponse({ user: { ...TRAVELER, ...saved } }),
    })
    renderPage(TRAVELER)

    expect(screen.getByText('Mon compte', { selector: '.surtitre' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Amel Ben Salah' })).toBeInTheDocument()
    // E-mail affiché, pas de champ pour le modifier.
    expect(screen.getByText('amel@example.com')).toBeInTheDocument()
    expect(screen.queryByLabelText(/e-mail/i)).not.toBeInTheDocument()
    // Pas de champs prestataire.
    expect(screen.queryByLabelText('Nom commercial')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Modifier mon mot de passe' })).toHaveAttribute(
      'href',
      '/mon-compte/mot-de-passe',
    )

    const name = screen.getByLabelText('Nom et prénom')
    await user.clear(name)
    await user.type(name, 'Amel Trabelsi')
    await user.selectOptions(screen.getByLabelText('Vous êtes'), 'etudiant')
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }))

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Vos informations ont été enregistrées.',
    )
    expect(saved).toEqual({ name: 'Amel Trabelsi', profile: 'etudiant' })
    // refreshUser() : le titre suit le nouveau nom.
    expect(screen.getByRole('heading', { level: 1, name: 'Amel Trabelsi' })).toBeInTheDocument()
  })

  it('prestataire : modifie son activité et voit son statut de validation', async () => {
    const user = userEvent.setup()
    let saved = null
    mockApi({
      'PUT /users/me': (body) => {
        saved = body
        return jsonResponse({ user: PROVIDER })
      },
      'GET /users/me': () => jsonResponse({ user: PROVIDER }),
    })
    renderPage(PROVIDER)

    expect(screen.getByText('En attente de validation')).toBeInTheDocument()
    expect(screen.getByText('karim@example.com')).toBeInTheDocument()
    expect(screen.queryByLabelText('Vous êtes')).not.toBeInTheDocument()
    const activity = screen.getByRole('group', { name: 'Votre activité' })
    expect(within(activity).getByLabelText('Nom commercial')).toHaveValue('Dar Yasmine')

    const city = within(activity).getByLabelText('Ville')
    await user.clear(city)
    await user.type(city, 'Houmt Souk')
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }))

    expect(await screen.findByRole('status')).toHaveTextContent('enregistrées')
    expect(saved).toEqual({
      name: 'Karim Jlassi',
      provider: { businessName: 'Dar Yasmine', city: 'Houmt Souk', phone: '+216 70 000 000' },
    })
    // Le statut de validation ne part jamais au serveur.
    expect(saved.provider).not.toHaveProperty('approval')
  })

  it('prestataire refusé : statut et motif affichés', () => {
    mockApi({})
    renderPage({
      ...PROVIDER,
      provider: {
        ...PROVIDER.provider,
        approval: 'refuse',
        rejectionReason: 'Adresse introuvable.',
      },
    })
    expect(screen.getByText('Demande refusée')).toBeInTheDocument()
    expect(screen.getByText('Motif : Adresse introuvable.')).toBeInTheDocument()
  })

  it('erreurs : sous les champs (avant envoi et renvoyées par le serveur)', async () => {
    const user = userEvent.setup()
    mockApi({
      'PUT /users/me': () =>
        jsonResponse(
          {
            message: 'Données invalides.',
            details: [
              { field: 'provider.phone', message: "Le numéro de téléphone n'est pas valide." },
            ],
          },
          400,
        ),
    })
    renderPage(PROVIDER)

    // Avant envoi : nom vide.
    const name = screen.getByLabelText('Nom et prénom du responsable')
    await user.clear(name)
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }))
    expect(screen.getByText('Le nom est obligatoire.')).toBeInTheDocument()
    expect(name).toHaveAttribute('aria-invalid', 'true')
    expect(name).toHaveFocus()

    // Erreur du serveur, rattachée au champ téléphone.
    await user.type(name, 'Karim Jlassi')
    const phone = screen.getByLabelText('Téléphone')
    await user.clear(phone)
    await user.type(phone, '12')
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }))

    expect(
      await screen.findByText("Le numéro de téléphone n'est pas valide."),
    ).toBeInTheDocument()
    expect(phone).toHaveAttribute('aria-invalid', 'true')
    expect(phone).toHaveFocus()
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })

  it('erreur générale (service indisponible) : message clair', async () => {
    const user = userEvent.setup()
    mockApi({
      'PUT /users/me': () =>
        jsonResponse({ message: 'Service momentanément indisponible.' }, 503),
    })
    renderPage(TRAVELER)

    await user.click(screen.getByRole('button', { name: 'Enregistrer' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Service momentanément indisponible.',
    )
  })
})
