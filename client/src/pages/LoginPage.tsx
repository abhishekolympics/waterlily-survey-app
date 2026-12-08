import AuthForm from '../components/AuthForm.tsx'

export default function LoginPage() {
  // The key resets the form when switching between login and signup.
  return <AuthForm key="login" mode="login" />
}
