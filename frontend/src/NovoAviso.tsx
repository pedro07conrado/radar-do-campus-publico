import { useEffect, useState, type FormEvent } from 'react'
import { criarAviso, listarTiposAviso, type TipoAviso } from './api'

export default function NovoAviso({ token, onLogout }: { token: string; onLogout: () => void }) {
  const [tipos, setTipos] = useState<TipoAviso[]>([])
  const [status, setStatus] = useState<{ ok: boolean; texto: string } | null>(null)
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    listarTiposAviso().then(setTipos, err => setStatus({ ok: false, texto: err.message }))
  }, [])

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const formEl = e.currentTarget
    const form = new FormData(formEl)
    setStatus(null)
    setEnviando(true)
    try {
      await criarAviso(token, {
        typeId: Number(form.get('typeId')),
        title: String(form.get('title')),
        description: String(form.get('description')),
      })
      formEl.reset()
      setStatus({ ok: true, texto: 'Aviso publicado. Os inscritos vão receber por e-mail.' })
    } catch (err) {
      setStatus({ ok: false, texto: (err as Error).message })
    } finally {
      setEnviando(false)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <header>
        <h1>Novo aviso</h1>
        <button type="button" className="link" onClick={onLogout}>Sair</button>
      </header>
      <label>
        Tipo
        <select name="typeId" required defaultValue="">
          <option value="" disabled>Selecione</option>
          {tipos.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
      </label>
      <label>
        Título
        <input name="title" required />
      </label>
      <label>
        Descrição
        <textarea name="description" rows={5} required />
      </label>
      {status && (
        <p role={status.ok ? 'status' : 'alert'} className={status.ok ? 'ok' : 'erro'}>
          {status.texto}
        </p>
      )}
      <button disabled={enviando}>{enviando ? 'Publicando...' : 'Publicar aviso'}</button>
    </form>
  )
}
