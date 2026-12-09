import { useState } from 'react'
import Login from './Login'
import Notificacao from './Notificacao'
import './App.css'

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem('token'))

  function salvarToken(t: string | null) {
    if (t) localStorage.setItem('token', t)
    else localStorage.removeItem('token')
    setToken(t)
  }

  return (
    <main>
      {token ? (
        <Notificacao token={token} onLogout={() => salvarToken(null)} />
      ) : (
        <>
          <Login onLogin={salvarToken} />
          {/* shortcut: pula o login sem backend, remover quando a API de auth existir */}
          <button type="button" className="link" onClick={() => salvarToken('dev')}>
            Ir para notificação (sem login)
          </button>
        </>
      )}
    </main>
  )
}
