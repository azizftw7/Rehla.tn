import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import NavBar from '../../components/NavBar.jsx'
import ProtectedRoute from '../../components/ProtectedRoute.jsx'
import { AuthProvider } from '../../context/AuthContext.jsx'
import { TOKEN_STORAGE_KEY } from '../../lib/api.js'
import { jsonResponse, mockApi } from '../../test/utils.jsx'
import LoginPage from '../auth/LoginPage.jsx'
import AccountPage from './AccountPage.jsx'

const PHOTO = 'https://res.cloudinary.com/demo/image/upload/v1/rehla/avatars/amel.png'
const NEW_PHOTO = 'https://res.cloudinary.com/demo/image/upload/v2/rehla/avatars/nouvelle.png'

const TRAVELER = {
  _id: 'u1',
  name: 'Amel Trabelsi',
  email: 'amel@example.com',
  role: 'voyageur',
  profile: 'touriste',
}
const PROVIDER = {
  _id: 'p1',
  name: 'Karim Jlassi',
  email: 'karim@example.com',
  role: 'prestataire',
  provider: {
    businessName: 'Dar Yasmine',
    activityType: 'hebergement',
    city: 'Tozeur',
    phone: '+216 76 000 000',
    approval: 'approuve',
  },
}
const ADMIN = { _id: 'a1', name: 'Admin Rehla', email: 'admin@example.com', role: 'admin' }

function renderPage(account, routes = {}, { loggedIn = true } = {}) {
  if (loggedIn) localStorage.setItem(TOKEN_STORAGE_KEY, 'jeton')
  const fetchMock = mockApi({ 'GET /users/me': () => jsonResponse({ user: account }), ...routes })
  render(
    <AuthProvider>
      <MemoryRouter initialEntries={['/mon-compte']}>
        <NavBar />
        <Routes>
          <Route path="/connexion" element={<LoginPage />} />
          <Route
            path="/mon-compte"
            element={
              <ProtectedRoute>
                <AccountPage />
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  )
  return fetchMock
}

const calls = (fetchMock, method, path) =>
  fetchMock.mock.calls.filter(
    ([url, options = {}]) => (options.method || 'GET') === method && url.endsWith(path),
  )

// <section aria-labelledby> : région nommée par son titre.
const photoBlock = () => screen.findByRole('region', { name: 'Photo de profil' })

const pngFile = (name = 'moi.png', size = 1000) =>
  new File([new Uint8Array(size)], name, { type: 'image/png' })

describe('AccountPage — page et blocs', () => {
  it('affiche les trois blocs : photo, informations et lien vers le mot de passe', async () => {
    renderPage(TRAVELER)

    // En-tête : nom de l'utilisateur et type de compte.
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Amel Trabelsi' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Mon compte', { selector: '.surtitre' })).toBeInTheDocument()
    expect(screen.getByText('Compte voyageur')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Photo de profil' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Mes informations' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Modifier mon mot de passe' })).toHaveAttribute(
      'href',
      '/mon-compte/mot-de-passe',
    )
  })

  it('page inaccessible sans connexion : redirection vers la connexion', async () => {
    renderPage(TRAVELER, {}, { loggedIn: false })

    expect(await screen.findByRole('heading', { name: 'Connexion' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Amel Trabelsi' })).not.toBeInTheDocument()
  })
})

describe('AccountPage — Mes informations', () => {
  it('voyageur : nom, e-mail et profil ; enregistre sans redemander le mot de passe', async () => {
    const user = userEvent.setup()
    let resolve
    const fetchMock = renderPage(TRAVELER, {
      'PUT /users/me': (body) =>
        new Promise((r) => {
          resolve = () => r(jsonResponse({ user: { ...TRAVELER, ...body } }))
        }),
    })

    const name = await screen.findByLabelText('Nom et prénom')
    expect(name).toHaveValue('Amel Trabelsi')
    expect(screen.getByLabelText('Adresse e-mail')).toHaveValue('amel@example.com')
    expect(screen.getByLabelText('Vous êtes')).toHaveValue('touriste')
    expect(screen.getByLabelText('Vous êtes')).toHaveAccessibleDescription(
      'Sert à adapter les recommandations de chaque destination.',
    )
    expect(screen.queryByLabelText('Nom commercial')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Mot de passe actuel')).not.toBeInTheDocument()

    await user.clear(name)
    await user.type(name, 'Amel Ben Salah')
    await user.selectOptions(screen.getByLabelText('Vous êtes'), 'resident')
    await user.click(screen.getByRole('button', { name: 'Enregistrer mes informations' }))

    expect(screen.getByRole('button', { name: 'Enregistrement…' })).toBeDisabled()
    resolve()

    expect(await screen.findByText('Vos informations ont été enregistrées.')).toBeInTheDocument()
    expect(JSON.parse(calls(fetchMock, 'PUT', '/users/me')[0][1].body)).toEqual({
      name: 'Amel Ben Salah',
      profile: 'resident',
    })
    // La barre de navigation affiche aussitôt le nouveau nom.
    expect(
      screen.getByRole('link', { name: /Amel Ben Salah\s*— mon compte/ }),
    ).toBeInTheDocument()
    // Le titre de la page suit aussi le nouveau nom.
    expect(screen.getByRole('heading', { level: 1, name: 'Amel Ben Salah' })).toBeInTheDocument()
  })

  it('prestataire : modifie son activité (nom commercial, type, ville, téléphone)', async () => {
    const user = userEvent.setup()
    const fetchMock = renderPage(PROVIDER, {
      'PUT /users/me': (body) =>
        jsonResponse({ user: { ...PROVIDER, provider: { ...PROVIDER.provider, ...body.provider } } }),
    })

    const city = await screen.findByLabelText('Ville')
    expect(screen.getByLabelText('Nom commercial')).toHaveValue('Dar Yasmine')
    expect(screen.getByLabelText('Type de service')).toHaveValue('hebergement')
    expect(screen.getByLabelText('Téléphone')).toHaveValue('+216 76 000 000')
    expect(screen.queryByLabelText('Vous êtes')).not.toBeInTheDocument()

    await user.clear(city)
    await user.type(city, 'Nefta')
    await user.selectOptions(screen.getByLabelText('Type de service'), 'restaurant')
    await user.click(screen.getByRole('button', { name: 'Enregistrer mes informations' }))

    expect(await screen.findByText('Vos informations ont été enregistrées.')).toBeInTheDocument()
    expect(JSON.parse(calls(fetchMock, 'PUT', '/users/me')[0][1].body)).toEqual({
      name: 'Karim Jlassi',
      provider: {
        businessName: 'Dar Yasmine',
        activityType: 'restaurant',
        city: 'Nefta',
        phone: '+216 76 000 000',
      },
    })
  })

  it('prestataire : téléphone invalide ou champ vide refusé sans appel au serveur', async () => {
    const user = userEvent.setup()
    const fetchMock = renderPage(PROVIDER)

    const phone = await screen.findByLabelText('Téléphone')
    await user.clear(phone)
    await user.type(phone, 'abc')
    await user.clear(screen.getByLabelText('Nom commercial'))
    await user.click(screen.getByRole('button', { name: 'Enregistrer mes informations' }))

    expect(screen.getByLabelText('Nom commercial')).toHaveAccessibleDescription(
      'Le nom commercial est obligatoire.',
    )
    expect(screen.getByLabelText('Nom commercial')).toHaveFocus()
    expect(phone).toHaveAccessibleDescription(
      'Ex. +216 71 000 000 Le numéro de téléphone n’est pas valide.',
    )
    expect(calls(fetchMock, 'PUT', '/users/me')).toHaveLength(0)
  })

  it('administrateur : seulement le nom et l’e-mail', async () => {
    renderPage(ADMIN)

    expect(await screen.findByLabelText('Nom et prénom')).toHaveValue('Admin Rehla')
    expect(screen.getByText('Compte administrateur')).toBeInTheDocument()
    expect(screen.getByLabelText('Adresse e-mail')).toBeInTheDocument()
    expect(screen.queryByLabelText('Vous êtes')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Nom commercial')).not.toBeInTheDocument()
  })

  it('changer d’e-mail demande le mot de passe actuel', async () => {
    const user = userEvent.setup()
    const fetchMock = renderPage(TRAVELER, {
      'PUT /users/me': (body) => jsonResponse({ user: { ...TRAVELER, email: body.email } }),
    })

    const email = await screen.findByLabelText('Adresse e-mail')
    await user.clear(email)
    await user.type(email, 'nouvelle@example.com')

    const password = screen.getByLabelText('Mot de passe actuel')
    expect(password).toHaveAttribute('autocomplete', 'current-password')
    await user.click(screen.getByRole('button', { name: 'Enregistrer mes informations' }))
    expect(password).toHaveAccessibleDescription(
      'Demandé uniquement pour changer d’adresse e-mail. Saisissez votre mot de passe actuel pour changer d’adresse e-mail.',
    )
    expect(password).toHaveFocus()
    expect(calls(fetchMock, 'PUT', '/users/me')).toHaveLength(0)

    await user.type(password, 'motdepasse1')
    await user.click(screen.getByRole('button', { name: 'Enregistrer mes informations' }))

    expect(await screen.findByText('Vos informations ont été enregistrées.')).toBeInTheDocument()
    expect(JSON.parse(calls(fetchMock, 'PUT', '/users/me')[0][1].body)).toEqual({
      name: 'Amel Trabelsi',
      email: 'nouvelle@example.com',
      currentPassword: 'motdepasse1',
      profile: 'touriste',
    })
    // L'adresse est enregistrée : le champ du mot de passe disparaît et se vide.
    expect(screen.queryByLabelText('Mot de passe actuel')).not.toBeInTheDocument()
  })

  it('adresse déjà utilisée (409) : message sous le champ e-mail', async () => {
    const user = userEvent.setup()
    renderPage(TRAVELER, {
      'PUT /users/me': () =>
        jsonResponse(
          {
            message: 'Cette adresse e-mail est déjà utilisée.',
            details: [{ field: 'email', message: 'Cette adresse e-mail est déjà utilisée.' }],
          },
          409,
        ),
    })

    const email = await screen.findByLabelText('Adresse e-mail')
    await user.clear(email)
    await user.type(email, 'prise@example.com')
    await user.type(screen.getByLabelText('Mot de passe actuel'), 'motdepasse1')
    await user.click(screen.getByRole('button', { name: 'Enregistrer mes informations' }))

    expect(await screen.findByText('Cette adresse e-mail est déjà utilisée.')).toBeInTheDocument()
    expect(email).toHaveAttribute('aria-invalid', 'true')
    expect(email).toHaveFocus()
  })

  it('serveur injoignable : message d’erreur général', async () => {
    const user = userEvent.setup()
    renderPage(TRAVELER, {
      'PUT /users/me': () => Promise.reject(new TypeError('Failed to fetch')),
    })

    await screen.findByLabelText('Nom et prénom')
    await user.click(screen.getByRole('button', { name: 'Enregistrer mes informations' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Impossible de joindre le serveur. Vérifiez votre connexion puis réessayez.',
    )
  })
})

describe('AccountPage — repris de « Mon profil » (main)', () => {
  it('voyageur sans profil : peut enregistrer son nom, le profil reste facultatif', async () => {
    const user = userEvent.setup()
    const withoutProfile = { ...TRAVELER, profile: undefined }
    const fetchMock = renderPage(withoutProfile, {
      'PUT /users/me': (body) => jsonResponse({ user: { ...withoutProfile, ...body } }),
    })

    const profile = await screen.findByLabelText('Vous êtes')
    expect(profile).toHaveValue('')
    expect(within(profile).getAllByRole('option')[0]).toHaveTextContent('Choisissez votre profil')
    await user.click(screen.getByRole('button', { name: 'Enregistrer mes informations' }))

    expect(await screen.findByText('Vos informations ont été enregistrées.')).toBeInTheDocument()
    expect(JSON.parse(calls(fetchMock, 'PUT', '/users/me')[0][1].body)).toEqual({
      name: 'Amel Trabelsi',
    })
  })

  it('prestataire en attente : statut de validation affiché, jamais envoyé', async () => {
    const user = userEvent.setup()
    const pending = { ...PROVIDER, provider: { ...PROVIDER.provider, approval: 'en_attente' } }
    const fetchMock = renderPage(pending, {
      'PUT /users/me': () => jsonResponse({ user: pending }),
    })

    expect(await screen.findByText('En attente de validation')).toBeInTheDocument()
    expect(screen.getByText('Compte prestataire')).toBeInTheDocument()
    expect(screen.getByText('Décidée par l’administrateur.')).toBeInTheDocument()
    expect(screen.getByLabelText('Nom et prénom du responsable')).toHaveValue('Karim Jlassi')
    await user.click(screen.getByRole('button', { name: 'Enregistrer mes informations' }))

    await screen.findByText('Vos informations ont été enregistrées.')
    const body = JSON.parse(calls(fetchMock, 'PUT', '/users/me')[0][1].body)
    expect(body.provider).not.toHaveProperty('approval')
  })

  it('prestataire validé : statut « Compte validé »', async () => {
    renderPage(PROVIDER)

    expect(await screen.findByText('Compte validé')).toBeInTheDocument()
  })

  it('prestataire refusé : statut et motif affichés', async () => {
    renderPage({
      ...PROVIDER,
      provider: { ...PROVIDER.provider, approval: 'refuse', rejectionReason: 'Adresse introuvable.' },
    })

    expect(await screen.findByText('Demande refusée')).toBeInTheDocument()
    expect(screen.getByText('Motif : Adresse introuvable.')).toBeInTheDocument()
  })

  it('erreur générale (service indisponible) : message clair', async () => {
    const user = userEvent.setup()
    renderPage(TRAVELER, {
      'PUT /users/me': () => jsonResponse({ message: 'Service momentanément indisponible.' }, 503),
    })

    await screen.findByLabelText('Nom et prénom')
    await user.click(screen.getByRole('button', { name: 'Enregistrer mes informations' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Service momentanément indisponible.')
  })
})

describe('AccountPage — Photo de profil', () => {
  it('sans photo : initiale en arche et bouton « Ajouter une photo »', async () => {
    renderPage(TRAVELER)

    const block = await photoBlock()
    expect(within(block).queryByRole('img')).not.toBeInTheDocument()
    expect(block.querySelector('.avatar.arche')).toHaveTextContent('A')
    expect(within(block).getByRole('button', { name: 'Ajouter une photo' })).toBeInTheDocument()
    expect(within(block).queryByRole('button', { name: 'Retirer' })).not.toBeInTheDocument()
  })

  it('envoie une nouvelle photo : aperçu et barre de navigation mis à jour', async () => {
    const user = userEvent.setup()
    let resolve
    const fetchMock = renderPage(
      { ...TRAVELER, avatarUrl: PHOTO },
      {
        'PATCH /users/me/avatar': () =>
          new Promise((r) => {
            resolve = () => r(jsonResponse({ user: { ...TRAVELER, avatarUrl: NEW_PHOTO } }))
          }),
      },
    )

    const block = await photoBlock()
    expect(within(block).getByRole('img', { name: 'Votre photo de profil' })).toHaveAttribute(
      'src',
      PHOTO,
    )
    const file = pngFile()
    await user.upload(screen.getByLabelText('Choisir une photo de profil'), file)

    expect(within(block).getByRole('button', { name: 'Envoi de la photo…' })).toBeDisabled()
    resolve()

    expect(await within(block).findByText('Votre photo de profil a été mise à jour.')).toBeInTheDocument()
    expect(within(block).getByRole('img', { name: 'Votre photo de profil' })).toHaveAttribute(
      'src',
      NEW_PHOTO,
    )
    const sent = calls(fetchMock, 'PATCH', '/users/me/avatar')[0][1].body
    expect(sent).toBeInstanceOf(FormData)
    expect(sent.get('avatar')).toBe(file)
    const navLink = screen.getByRole('link', { name: /Amel Trabelsi\s*— mon compte/ })
    expect(navLink.querySelector('img')).toHaveAttribute('src', NEW_PHOTO)
  })

  it.each([
    ['un format non accepté', new File(['gif'], 'anim.gif', { type: 'image/gif' }), 'Format non accepté : choisissez une image JPEG, PNG ou WebP.'],
    ['une photo de plus de 2 Mo', pngFile('grande.png', 2 * 1024 * 1024 + 1), 'La photo de profil doit peser au plus 2 Mo.'],
  ])('refuse %s sans appel au serveur', async (_label, file, message) => {
    const user = userEvent.setup({ applyAccept: false })
    const fetchMock = renderPage(TRAVELER)

    await photoBlock()
    await user.upload(screen.getByLabelText('Choisir une photo de profil'), file)

    expect(await screen.findByRole('alert')).toHaveTextContent(message)
    expect(calls(fetchMock, 'PATCH', '/users/me/avatar')).toHaveLength(0)
  })

  it('erreur du serveur (Cloudinary indisponible) : message clair, photo inchangée', async () => {
    const user = userEvent.setup()
    renderPage(
      { ...TRAVELER, avatarUrl: PHOTO },
      {
        'PATCH /users/me/avatar': () =>
          jsonResponse(
            {
              message:
                "L'envoi des photos est momentanément indisponible. Réessayez dans quelques instants.",
            },
            503,
          ),
      },
    )

    const block = await photoBlock()
    await user.upload(screen.getByLabelText('Choisir une photo de profil'), pngFile())

    expect(await within(block).findByRole('alert')).toHaveTextContent(
      "L'envoi des photos est momentanément indisponible.",
    )
    expect(within(block).getByRole('img', { name: 'Votre photo de profil' })).toHaveAttribute(
      'src',
      PHOTO,
    )
  })

  it('retire la photo après confirmation', async () => {
    const user = userEvent.setup()
    const fetchMock = renderPage(
      { ...TRAVELER, avatarUrl: PHOTO },
      { 'DELETE /users/me/avatar': () => jsonResponse({ user: TRAVELER }) },
    )

    const block = await photoBlock()
    await user.click(within(block).getByRole('button', { name: 'Retirer' }))

    const dialog = screen.getByRole('dialog', { name: 'Retirer votre photo de profil ?' })
    expect(within(dialog).getByRole('button', { name: 'Annuler' })).toHaveFocus()
    await user.click(within(dialog).getByRole('button', { name: 'Retirer la photo' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(calls(fetchMock, 'DELETE', '/users/me/avatar')).toHaveLength(1)
    expect(within(block).getByText('Votre photo de profil a été retirée.')).toBeInTheDocument()
    expect(within(block).queryByRole('img')).not.toBeInTheDocument()
    expect(within(block).getByRole('button', { name: 'Ajouter une photo' })).toHaveFocus()
  })

  it('annuler le retrait ne supprime rien', async () => {
    const user = userEvent.setup()
    const fetchMock = renderPage({ ...TRAVELER, avatarUrl: PHOTO })

    const block = await photoBlock()
    await user.click(within(block).getByRole('button', { name: 'Retirer' }))
    await user.click(screen.getByRole('button', { name: 'Annuler' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(calls(fetchMock, 'DELETE', '/users/me/avatar')).toHaveLength(0)
    expect(within(block).getByRole('img', { name: 'Votre photo de profil' })).toBeInTheDocument()
  })
})
