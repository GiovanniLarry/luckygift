import React, { useEffect } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import LandingPage from '@/pages/LandingPage'
import JoinPage from '@/pages/JoinPage'
import LondonEyePage from '@/pages/LondonEyePage'
import AdminPage from '@/pages/AdminPage'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'smooth' }) }, [pathname])
  return null
}

export default function App() {
  return (
    <div className="flex min-h-screen flex-col">
      <ScrollToTop />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/join" element={<JoinPage />} />
          <Route path="/london-eye" element={<LondonEyePage />} />
          <Route path="/admin-luckygift" element={<AdminPage />} />
          <Route path="*" element={<LandingPage />} />
        </Routes>
      </main>
    </div>
  )
}
