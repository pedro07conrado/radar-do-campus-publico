const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8080'

async function post<T>(path: string, body: unknown, token?: string): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new Error(`Erro ${res.status}: ${await res.text()}`)
  return res.status === 204 ? (undefined as T) : res.json()
}

export const login = (email: string, senha: string) =>
  post<{ token: string }>('/auth/login', { email, senha })

export type Notificacao = {
  destinatario: string
  assunto: string
  mensagem: string
  enviarEm: string
}

export const criarNotificacao = (n: Notificacao, token: string) =>
  post<void>('/notificacoes', n, token)
