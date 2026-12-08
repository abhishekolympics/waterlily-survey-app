import { Navigate, Route, Routes } from 'react-router'
import Layout from './components/Layout.tsx'
import RequireAuth from './components/RequireAuth.tsx'
import LoginPage from './pages/LoginPage.tsx'
import ResponsePage from './pages/ResponsePage.tsx'
import ResponsesPage from './pages/ResponsesPage.tsx'
import SignupPage from './pages/SignupPage.tsx'
import SurveyPage from './pages/SurveyPage.tsx'

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />
      <Route
        element={
          <RequireAuth>
            <Layout />
          </RequireAuth>
        }
      >
        <Route path="/" element={<SurveyPage />} />
        <Route path="/responses" element={<ResponsesPage />} />
        <Route path="/responses/:id" element={<ResponsePage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
