import { Navigate, Route, Routes } from 'react-router'
import Layout from '../components/Layout.tsx'
import RequireAuth from '../features/auth/RequireAuth.tsx'
import LoginPage from '../features/auth/LoginPage.tsx'
import ResponsePage from '../features/responses/ResponsePage.tsx'
import ResponsesPage from '../features/responses/ResponsesPage.tsx'
import SignupPage from '../features/auth/SignupPage.tsx'
import SurveyPage from '../features/survey/SurveyPage.tsx'

export default function AppRoutes() {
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
