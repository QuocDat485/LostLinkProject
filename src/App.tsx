import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Outlet,
} from 'react-router-dom'

import { LoaderCircle } from 'lucide-react'

// Authentication
import AuthProvider from './context/AuthProvider'
import ApiQueryProvider from './context/ApiQueryProvider'
import { useAuth } from './context/auth-context'

// Layout
import MainLayout from './layouts/MainLayout'

// Route Guards
import ProtectedRoute from './routes/ProtectedRoute'
import GuestRoute from './routes/GuestRoute'
import AdminRoute from './routes/AdminRoute'

// Auth Pages
import LoginPage from './pages/auth/LoginPage'
import AccountPage from './pages/auth/AccountPage'

// User Pages
import HomePage from './pages/home/HomePage'
import LostPage from './pages/reports/LostPage'
import FoundPage from './pages/reports/FoundPage'
import ReportDetailPage from './pages/reports/ReportDetailPage'
import SearchPage from './pages/search/SearchPage'
import MyReportsPage from './pages/profile/MyReportsPage'
import CreateReportPage from './pages/reports/CreateReportPage'
import ClaimFormPage from './pages/claims/ClaimFormPage'
import ClaimReviewPage from './pages/claims/ClaimReviewPage'
import HandoverPage from './pages/handover/HandoverPage'
import NotificationsPage from './pages/notifications/NotificationsPage'
import MatchesPage from './pages/matches/MatchesPage'
import MessagesPage from './pages/messages/MessagesPage'

// Admin Page
import AdminPage from './pages/admin/AdminPage'

// Prevent Admin from opening User pages
function UserAreaRoute() {
  const {
    isAuthenticated,
    isLoading,
    isAdmin,
  } = useAuth()

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <LoaderCircle
          size={32}
          className="animate-spin text-primary"
        />
      </div>
    )
  }

  if (isAuthenticated && isAdmin) {
    return <Navigate to="/admin" replace />
  }

  return <Outlet />
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ApiQueryProvider>

          <Routes>

            {/* Guest Routes */}

            <Route element={<GuestRoute />}>

              <Route
                path="/login"
                element={<LoginPage />}
              />

              <Route
                path="/register"
                element={
                  <AccountPage
                    key="register"
                    mode="register"
                  />
                }
              />

              <Route
                path="/forgot-password"
                element={
                  <AccountPage
                    key="reset"
                    mode="reset"
                  />
                }
              />

            </Route>

            {/* ADMIN AREA - separate layout */}

            <Route element={<ProtectedRoute />}>

              <Route element={<AdminRoute />}>

                <Route
                  path="/admin"
                  element={<AdminPage />}
                />

              </Route>

            </Route>

            {/* USER AREA */}

            <Route element={<UserAreaRoute />}>

              <Route element={<MainLayout />}>

                {/* Public Home */}

                <Route
                  index
                  element={<HomePage />}
                />

                {/* Authenticated User Routes */}

                <Route element={<ProtectedRoute />}>

                  <Route
                    path="/lost"
                    element={<LostPage />}
                  />

                  <Route
                    path="/found"
                    element={<FoundPage />}
                  />

                  <Route
                    path="/search"
                    element={<SearchPage />}
                  />

                  <Route
                    path="/reports/:id"
                    element={<ReportDetailPage />}
                  />

                  <Route
                    path="/my-reports"
                    element={<MyReportsPage />}
                  />

                  <Route
                    path="/reports/create"
                    element={<CreateReportPage />}
                  />

                  <Route
                    path="/reports/:id/claim"
                    element={<ClaimFormPage />}
                  />

                  <Route
                    path="/claims"
                    element={<ClaimReviewPage />}
                  />

                  <Route
                    path="/handover/:id"
                    element={<HandoverPage />}
                  />

                  <Route
                    path="/notifications"
                    element={<NotificationsPage />}
                  />

                  <Route
                    path="/matches"
                    element={<MatchesPage />}
                  />

                  <Route
                    path="/messages"
                    element={<MessagesPage />}
                  />

                  <Route
                    path="/messages/:id"
                    element={<MessagesPage />}
                  />

                </Route>

              </Route>

            </Route>

            {/* Fallback */}

            <Route
              path="*"
              element={<Navigate to="/" replace />}
            />

          </Routes>

        </ApiQueryProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App