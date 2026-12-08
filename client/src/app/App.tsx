import { BrowserRouter } from 'react-router'
import { AuthProvider } from '../features/auth/AuthProvider.tsx'
import AppRoutes from './routes.tsx'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}
