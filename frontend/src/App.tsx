import { useState } from 'react'
import type { Sessao } from './api'
import Login from './Login'
import NovoAviso from './NovoAviso'
import Inscricoes from './Inscricoes'
import './App.css'

function sessaoSalva(): Sessao | null {
  try {
    return JSON.parse(localStorage.getItem('sessao') ?? 'null')
  } catch {
    return null
  }
}

export default function App() {
  const [sessao, setSessao] = useState(sessaoSalva)

  function salvarSessao(s: Sessao | null) {
    if (s) localStorage.setItem('sessao', JSON.stringify(s))
    else localStorage.removeItem('sessao')
    setSessao(s)
  }

  const sair = () => salvarSessao(null)

  return (
    <main>
      {!sessao ? (
        <Login onLogin={salvarSessao} />
      ) : sessao.user.role === 'publisher' ? (
        <NovoAviso token={sessao.token} onLogout={sair} />
      ) : (
        <Inscricoes token={sessao.token} onLogout={sair} />
      )}
    </main>
  )
}
