import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AuthContext } from '../context/authContextDef.js'
import Footer from './Footer.jsx'

const TRAVELER = { _id: 'u1', name: 'Amel Trabelsi', role: 'voyageur' }
const PROVIDER = {
  _id: 'p1',
  name: 'Karim Jlassi',
  role: 'prestataire',
  provider: { approval: 'approuve' },
}
const ADMIN = { _id: 'a1', name: 'Admin Rehla', role: 'admin' }

function renderFooter({ user = null, loading = false } = {}) {
  return render(
    <AuthContext value={{ user, token: user ? 'jeton' : null, loading, logout: () => {} }}>
      <MemoryRouter>
        <Footer />
      </MemoryRouter>
    </AuthContext>,
  )
}

const column = (name) => screen.queryByRole('navigation', { name })
const linksOf = (name) =>
  within(column(name))
    .getAllByRole('link')
    .map((link) => [link.textContent, link.getAttribute('href')])

describe('Footer — liens selon la session', () => {
  it('« Explorer » contient les Offres pour tout le monde', () => {
    renderFooter()
    expect(linksOf('Explorer')).toEqual([
      ['Destinations', '/destinations'],
      ['Offres', '/offres'],
      ['Partage de voyage', '/partage'],
    ])
  })

  it('visiteur : Connexion / Inscription ; espace prestataire → inscription', () => {
    renderFooter()
    expect(linksOf('Mon compte')).toEqual([
      ['Connexion', '/connexion'],
      ['Inscription', '/inscription'],
    ])
    expect(linksOf('Prestataires')).toEqual([
      ['Devenir prestataire', '/inscription?role=prestataire'],
      ['Espace prestataire', '/inscription?role=prestataire'],
    ])
  })

  it('voyageur : pas de Connexion / Inscription ni d’espace prestataire', () => {
    renderFooter({ user: TRAVELER })
    expect(linksOf('Mon compte')).toEqual([
      ['Mon profil', '/mon-compte'],
      ['Mot de passe', '/mon-compte/mot-de-passe'],
    ])
    expect(linksOf('Prestataires')).toEqual([
      ['Devenir prestataire', '/inscription?role=prestataire'],
    ])
  })

  it('prestataire : « Espace prestataire » mène à ses services', () => {
    renderFooter({ user: PROVIDER })
    expect(linksOf('Prestataires')).toEqual([['Espace prestataire', '/prestataire/services']])
    expect(screen.queryByRole('link', { name: 'Connexion' })).not.toBeInTheDocument()
  })

  it('admin : colonne Prestataires masquée', () => {
    renderFooter({ user: ADMIN })
    expect(column('Prestataires')).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Espace prestataire' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Inscription' })).not.toBeInTheDocument()
    expect(linksOf('Mon compte')[0]).toEqual(['Mon profil', '/mon-compte'])
  })

  it('pendant la vérification de la session : aucun lien qui en dépend', () => {
    renderFooter({ loading: true })
    expect(column('Prestataires')).not.toBeInTheDocument()
    expect(column('Mon compte')).not.toBeInTheDocument()
    expect(column('Explorer')).toBeInTheDocument()
  })
})
