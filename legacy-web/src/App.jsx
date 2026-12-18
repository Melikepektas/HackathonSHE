import { Route, Routes } from 'react-router-dom'
import PublicLayout from './components/layout/PublicLayout'
import ScrollToTop from './components/layout/ScrollToTop'
import WelcomePage from './pages/WelcomePage'
import LoginPage from './pages/auth/LoginPage'
import SignUpPage from './pages/auth/SignUpPage'
import NotFoundPage from './pages/NotFoundPage'

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<WelcomePage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>

        {/* key forces a fresh form when switching between Student and Restaurant */}
        <Route path="/student/login" element={<LoginPage key="sl" role="student" />} />
        <Route path="/student/signup" element={<SignUpPage key="ss" role="student" />} />
        <Route path="/restaurant/login" element={<LoginPage key="rl" role="restaurant" />} />
        <Route path="/restaurant/signup" element={<SignUpPage key="rs" role="restaurant" />} />
      </Routes>
    </>
  )
}
