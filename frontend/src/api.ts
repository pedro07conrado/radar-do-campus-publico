const API_URL = import.meta.env.VITE_API_URL ?? ''

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function request<T>(method: string, path: string, token?: string, body?: unknown): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      ...(body !== undefined && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  if (!res.ok) {
    const erro = await res.json().catch(() => null)
    throw new ApiError(res.status, erro?.message ?? `Erro ${res.status}`)
  }
  return res.status === 204 ? (undefined as T) : res.json()
}

export type Role = 'student' | 'publisher'
export type Sessao = { token: string; user: { id: string; email: string; role: Role } }

export const login = (email: string, password: string) =>
  request<Sessao>('POST', '/auth/login', undefined, { email, password })

export type TipoAviso = { id: number; name: string }

export const listarTiposAviso = () => request<TipoAviso[]>('GET', '/tipos-aviso')

export async function listarInscricoes(token: string): Promise<number[]> {
  try {
    const inscricoes = await request<{ typeId: number }[]>('GET', '/inscricoes', token)
    return inscricoes.map(i => i.typeId)
  } catch (err) {
    // O backend responde 404 quando o aluno ainda não se inscreveu em nada.
    if (err instanceof ApiError && err.status === 404) return []
    throw err
  }
}

export const salvarInscricoes = (token: string, typeIds: number[]) =>
  request<void>('PUT', '/inscricoes', token, { typeIds })

export type NovoAviso = { typeId: number; title: string; description: string }

export const criarAviso = (token: string, aviso: NovoAviso) =>
  request<{ id: string }>('POST', '/avisos', token, aviso)
