import { useState, type FormEvent } from 'react'
import { login } from './api'

export default function Login({ onLogin }: { onLogin: (token: string) => void }) {
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(false)

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setErro('')
    setCarregando(true)
    try {
      const { token } = await login(String(form.get('email')), String(form.get('senha')))
      onLogin(token)
    } catch (err) {
      setErro((err as Error).message)
    } finally {
      setCarregando(false)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <h1>Entrar</h1>
      <label>
        Email
        <input name="email" type="email" autoComplete="email" required />
      </label>
      <label>
        Senha
        <input name="senha" type="password" autoComplete="current-password" required />
      </label>
      {erro && <p role="alert" className="erro">{erro}</p>}
      <button disabled={carregando}>{carregando ? 'Entrando...' : 'Entrar'}</button>
    </form>
  )
}
