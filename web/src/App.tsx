import { domAnimation, LazyMotion } from 'motion/react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { GlobalShell } from '@/components/shell/GlobalShell'
import { AlbumDetailPage } from '@/pages/AlbumDetailPage'
import { AlbumsPage } from '@/pages/AlbumsPage'
import { CalendarPage } from '@/pages/CalendarPage'
import { CardsPage } from '@/pages/CardsPage'
import { GatePage } from '@/pages/GatePage'
import { HomePage } from '@/pages/HomePage'
import { MemberDetailPage } from '@/pages/MemberDetailPage'
import { MembersPage } from '@/pages/MembersPage'
import { MomentsPage } from '@/pages/MomentsPage'
import { MotionPage } from '@/pages/MotionPage'
import { useArchiveStore } from '@/stores/useArchiveStore'

function GateGuard({ children }: { children: React.ReactNode }) {
  const gateEnabled = useArchiveStore((s) => s.settings.gate_enabled)
  const gateUnlocked = useArchiveStore((s) => s.gateUnlocked)
  if (gateEnabled && !gateUnlocked) {
    return <Navigate to="/gate" replace />
  }
  return <>{children}</>
}

export function App() {
  return (
    <LazyMotion features={domAnimation} strict>
      <BrowserRouter>
        <Routes>
          {/* Page 0: Passphrase Gate */}
          <Route path="/gate" element={<GatePage />} />

          {/* Pages 1–6 inside Seamless Global Shell */}
          <Route
            element={
              <GateGuard>
                <GlobalShell />
              </GateGuard>
            }
          >
            <Route path="/" element={<HomePage />} />
            <Route path="/albums" element={<AlbumsPage />} />
            <Route path="/albums/:slug" element={<AlbumDetailPage />} />
            <Route path="/cards" element={<CardsPage />} />
            <Route path="/calendar" element={<CalendarPage />} />
            <Route path="/moments" element={<MomentsPage />} />
            <Route path="/motion" element={<MotionPage />} />
            <Route path="/members" element={<MembersPage />} />
            <Route path="/members/:id" element={<MemberDetailPage />} />
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </LazyMotion>
  )
}

export default App
