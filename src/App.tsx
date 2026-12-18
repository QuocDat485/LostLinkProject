import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from 'react-router-dom'

// Authentication Context
import AuthProvider from './context/AuthProvider'
import ApiQueryProvider from './context/ApiQueryProvider'

// Layout
import MainLayout from './layouts/MainLayout'

// Route Guards
import ProtectedRoute from './routes/ProtectedRoute'
import GuestRoute from './routes/GuestRoute'
import AdminRoute from './routes/AdminRoute'

// Authentication Pages
import LoginPage from './pages/auth/LoginPage'
import AccountPage from './pages/auth/AccountPage'

// Pages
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

// Admin Pages
import AdminPage from './pages/admin/AdminPage'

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

            {/* Main Layout */}

            <Route element={<MainLayout />}>

              {/* Public Routes */}

              <Route
                index
                element={<HomePage />}
              />

              {/* Authenticated Routes */}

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

                {/* Admin Routes */}

                <Route element={<AdminRoute />}>

                  <Route
                    path="/admin"
                    element={<AdminPage />}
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