import { Outlet } from 'react-router-dom'

import Navbar from '../components/common/Navbar'

import DemoBanner from '../components/common/DemoBanner'

import RealtimeNotifications from '../components/common/RealtimeNotifications'

export default function MainLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-background">

      {/* WebSocket Notification */}

      <RealtimeNotifications />

      <DemoBanner />

      <Navbar />

      {/* Main Content */}

      <div className="flex-1">
        <Outlet />
      </div>

      {/* Footer */}

      <footer className="border-t border-border bg-white">

        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-6">

          <div>
            <h3 className="font-bold text-primary">
              LostLink
            </h3>

            <p className="mt-1 text-sm text-text-secondary">
              Kết nối để tìm lại.
            </p>
          </div>

          <p className="text-sm text-text-secondary">
            © {new Date().getFullYear()} LostLink.
            Campus Community.
          </p>

        </div>

      </footer>

    </div>
  )
}