import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import Avatar from './Avatar.jsx'
import ReviewCard from './ReviewCard.jsx'

const PHOTO = 'https://res.cloudinary.com/demo/image/upload/rehla/avatars/amel.png'

describe('Avatar (US1.6)', () => {
  it('affiche la photo en arche avec son texte alternatif', () => {
    const { container } = render(<Avatar name="Amel" src={PHOTO} alt="Photo d’Amel" size="xl" />)

    const photo = screen.getByRole('img', { name: 'Photo d’Amel' })
    expect(photo).toHaveAttribute('src', PHOTO)
    expect(container.firstChild).toHaveClass('avatar', 'avatar--xl', 'arche')
    expect(container.firstChild).not.toHaveAttribute('aria-hidden')
  })

  it('sans texte alternatif, la photo est décorative (le nom est écrit à côté)', () => {
    const { container } = render(<Avatar name="Amel" src={PHOTO} />)

    expect(screen.queryByRole('img')).not.toBeInTheDocument()
    expect(container.querySelector('img')).toHaveAttribute('alt', '')
    expect(container.firstChild).toHaveAttribute('aria-hidden', 'true')
  })

  it('sans photo : l’initiale du nom, en majuscule', () => {
    const { container } = render(<Avatar name="  karim" />)

    expect(container.querySelector('img')).toBeNull()
    expect(container.firstChild).toHaveTextContent(/^K$/)
    expect(container.firstChild).toHaveAttribute('aria-hidden', 'true')
  })

  it('photo introuvable : retour à l’initiale, puis nouvel essai avec une autre URL', () => {
    const { container, rerender } = render(<Avatar name="Amel" src={PHOTO} alt="Photo" />)

    fireEvent.error(container.querySelector('img'))
    expect(container.querySelector('img')).toBeNull()
    expect(container.firstChild).toHaveTextContent('A')

    rerender(<Avatar name="Amel" src={`${PHOTO}?v=2`} alt="Photo" />)
    expect(screen.getByRole('img', { name: 'Photo' })).toHaveAttribute('src', `${PHOTO}?v=2`)
  })
})

describe('ReviewCard — photo de l’auteur (US1.6)', () => {
  const review = {
    _id: 'r1',
    rating: 5,
    comment: 'Très bon accueil.',
    createdAt: '2026-07-01T10:00:00.000Z',
    updatedAt: '2026-07-01T10:00:00.000Z',
  }

  it('affiche la photo de l’auteur quand il en a une', () => {
    const { container } = render(
      <ReviewCard review={{ ...review, author: { name: 'Amel T.', avatarUrl: PHOTO } }} />,
    )

    expect(container.querySelector('.avatar img')).toHaveAttribute('src', PHOTO)
  })

  it('sinon, garde l’initiale', () => {
    const { container } = render(<ReviewCard review={{ ...review, author: { name: 'Amel T.' } }} />)

    expect(container.querySelector('.avatar img')).toBeNull()
    expect(container.querySelector('.avatar')).toHaveTextContent('A')
  })
})
