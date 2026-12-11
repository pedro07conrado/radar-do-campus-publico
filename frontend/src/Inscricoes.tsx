import { useEffect, useState, type FormEvent } from 'react'
import { listarInscricoes, listarTiposAviso, salvarInscricoes, type TipoAviso } from './api'

export default function Inscricoes({ token, onLogout }: { token: string; onLogout: () => void }) {
  const [tipos, setTipos] = useState<TipoAviso[]>([])
  const [inscritos, setInscritos] = useState<Set<number>>(new Set())
  const [status, setStatus] = useState<{ ok: boolean; texto: string } | null>(null)
  const [carregando, setCarregando] = useState(true)

  useEffect(() => {
    Promise.all([listarTiposAviso(), listarInscricoes(token)])
      .then(([t, ids]) => {
        setTipos(t)
        setInscritos(new Set(ids))
      })
      .catch(err => setStatus({ ok: false, texto: err.message }))
      .finally(() => setCarregando(false))
  }, [token])

  function alternar(id: number) {
    setInscritos(atual => {
      const novo = new Set(atual)
      if (!novo.delete(id)) novo.add(id)
      return novo
    })
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setStatus(null)
    setCarregando(true)
    try {
      await salvarInscricoes(token, [...inscritos])
      setStatus({ ok: true, texto: 'Inscrições salvas.' })
    } catch (err) {
      setStatus({ ok: false, texto: (err as Error).message })
    } finally {
      setCarregando(false)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <header>
        <h1>Minhas inscrições</h1>
        <button type="button" className="link" onClick={onLogout}>Sair</button>
      </header>
      <fieldset>
        <legend>Quero receber avisos do tipo:</legend>
        {tipos.map(t => (
          <label key={t.id} className="opcao">
            <input type="checkbox" checked={inscritos.has(t.id)} onChange={() => alternar(t.id)} />
            {t.name}
          </label>
        ))}
      </fieldset>
      {status && (
        <p role={status.ok ? 'status' : 'alert'} className={status.ok ? 'ok' : 'erro'}>
          {status.texto}
        </p>
      )}
      <button disabled={carregando}>{carregando ? 'Carregando...' : 'Salvar inscrições'}</button>
    </form>
  )
}
