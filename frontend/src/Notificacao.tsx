import { useState, type FormEvent } from 'react'
import { criarNotificacao } from './api'

export default function Notificacao({ token, onLogout }: { token: string; onLogout: () => void }) {
  const [status, setStatus] = useState<{ ok: boolean; texto: string } | null>(null)
  const [enviando, setEnviando] = useState(false)

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const formEl = e.currentTarget
    const form = new FormData(formEl)
    setStatus(null)
    setEnviando(true)
    try {
      await criarNotificacao(
        {
          destinatario: String(form.get('destinatario')),
          assunto: String(form.get('assunto')),
          mensagem: String(form.get('mensagem')),
          enviarEm: new Date(String(form.get('enviarEm'))).toISOString(),
        },
        token,
      )
      formEl.reset()
      setStatus({ ok: true, texto: 'Notificação agendada.' })
    } catch (err) {
      setStatus({ ok: false, texto: (err as Error).message })
    } finally {
      setEnviando(false)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <header>
        <h1>Nova notificação</h1>
        <button type="button" className="link" onClick={onLogout}>Sair</button>
      </header>
      <label>
        Email do destinatário
        <input name="destinatario" type="email" required />
      </label>
      <label>
        Assunto
        <input name="assunto" required />
      </label>
      <label>
        Mensagem
        <textarea name="mensagem" rows={5} required />
      </label>
      <label>
        Enviar em
        <input name="enviarEm" type="datetime-local" required />
      </label>
      {status && (
        <p role={status.ok ? 'status' : 'alert'} className={status.ok ? 'ok' : 'erro'}>
          {status.texto}
        </p>
      )}
      <button disabled={enviando}>{enviando ? 'Salvando...' : 'Agendar notificação'}</button>
    </form>
  )
}
