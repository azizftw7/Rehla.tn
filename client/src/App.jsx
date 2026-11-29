import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import RequireApprovedProvider from './components/RequireApprovedProvider.jsx'
import AdminDashboardPage from './pages/admin/AdminDashboardPage.jsx'
import AdminModerationPage from './pages/admin/AdminModerationPage.jsx'
import AdminUsersPage from './pages/admin/AdminUsersPage.jsx'
import AccountPage from './pages/account/AccountPage.jsx'
import ChangePasswordPage from './pages/account/ChangePasswordPage.jsx'
import ProfilePage from './pages/account/ProfilePage.jsx'
import LoginPage from './pages/auth/LoginPage.jsx'
import RegisterPage from './pages/auth/RegisterPage.jsx'
import CrashTestPage from './pages/dev/CrashTestPage.jsx'
import DestinationPage from './pages/destinations/DestinationPage.jsx'
import DestinationsPage from './pages/destinations/DestinationsPage.jsx'
import HomePage from './pages/home/HomePage.jsx'
import NotFoundPage from './pages/NotFoundPage.jsx'
import FavoritesPage from './pages/favorites/FavoritesPage.jsx'
import OffersPage from './pages/offers/OffersPage.jsx'
import EditServicePage from './pages/provider/EditServicePage.jsx'
import MyServicesPage from './pages/provider/MyServicesPage.jsx'
import NewServicePage from './pages/provider/NewServicePage.jsx'
import ProviderOffersPage from './pages/provider/ProviderOffersPage.jsx'
import ProviderPendingPage from './pages/provider/ProviderPendingPage.jsx'
import ProviderReviewsPage from './pages/provider/ProviderReviewsPage.jsx'
import ServiceDetailPage from './pages/services/ServiceDetailPage.jsx'
import ServicesPage from './pages/services/ServicesPage.jsx'
import TripSharePage from './pages/tripShare/TripSharePage.jsx'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="destinations" element={<DestinationsPage />} />
        <Route path="destinations/:slug" element={<DestinationPage />} />
        <Route path="services" element={<ServicesPage />} />
        <Route path="services/:id" element={<ServiceDetailPage />} />
        <Route path="offres" element={<OffersPage />} />
        <Route path="connexion" element={<LoginPage />} />
        <Route path="inscription" element={<RegisterPage />} />
        <Route
          path="mon-compte"
          element={
            <ProtectedRoute>
<<<<<<< HEAD
              <AccountPage />
=======
              <ProfilePage />
>>>>>>> main
            </ProtectedRoute>
          }
        />
        <Route
          path="mon-compte/mot-de-passe"
          element={
            <ProtectedRoute>
              <ChangePasswordPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="mes-favoris"
          element={
            <ProtectedRoute roles={['voyageur']}>
              <FavoritesPage />
            </ProtectedRoute>
          }
        />
        <Route element={<ProtectedRoute roles={['prestataire']} />}>
          <Route path="prestataire/en-attente" element={<ProviderPendingPage />} />
          {/* Espace prestataire : ouvert seulement après validation par l'administrateur. */}
          <Route element={<RequireApprovedProvider />}>
            <Route path="prestataire/services" element={<MyServicesPage />} />
            <Route path="prestataire/services/nouveau" element={<NewServicePage />} />
            <Route path="prestataire/services/:id/modifier" element={<EditServicePage />} />
            <Route path="prestataire/offres" element={<ProviderOffersPage />} />
            <Route path="prestataire/avis" element={<ProviderReviewsPage />} />
          </Route>
        </Route>
        {/* US5.3 / US5.4 : un visiteur est envoyé vers la connexion, puis ramené ici. */}
        <Route
          path="partage"
          element={
            <ProtectedRoute roles={['voyageur']}>
              <TripSharePage />
            </ProtectedRoute>
          }
        />
        <Route element={<ProtectedRoute roles={['admin']} />}>
          <Route path="admin" element={<AdminDashboardPage />} />
          <Route path="admin/utilisateurs" element={<AdminUsersPage />} />
          <Route path="admin/moderation" element={<AdminModerationPage />} />
        </Route>
        {import.meta.env.DEV && <Route path="test-erreur" element={<CrashTestPage />} />}
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}