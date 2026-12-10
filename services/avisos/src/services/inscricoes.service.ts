import {
    Inscricoes,
    listarInscricoesPorUsuario,
    substituirInscricoes as substituirInscricoesRepo,
} from "../repositories/inscricoes.repository";
import { buscarUsuarioPorToken, UsuarioAutenticado } from "../repositories/auth.repository";
import { NotFoundError } from "../errors/notfound.error";
import { UnauthorizedError } from "../errors/unauthorized.error";

function extrairToken(authorization: string | undefined): string | null {
    if (!authorization) {
        return null;
    }

    const [scheme, token] = authorization.split(' ');
    if (scheme !== 'Bearer' || !token) {
        return null;
    }

    return token;
}

async function usuarioAutenticado(authorization: string | undefined): Promise<UsuarioAutenticado> {
    const token = extrairToken(authorization);
    const usuario = token ? await buscarUsuarioPorToken(token) : null;

    if (!usuario) {
        throw new UnauthorizedError();
    }

    return usuario;
}

function isForeignKeyViolation(error: unknown): boolean {
    const err = error as { code?: string; cause?: { code?: string } } | null;
    return err?.code === '23503' || err?.cause?.code === '23503';
}

export async function listarInscricoes(
    authorization: string | undefined
): Promise<Inscricoes[]> {
    const usuario = await usuarioAutenticado(authorization);
    const inscricoes = await listarInscricoesPorUsuario(usuario.id);

    if (inscricoes.length === 0) {
        throw new NotFoundError("Nenhuma inscrição foi encontrada.");
    }

    return inscricoes;
}

export async function atualizarInscricoes(
    authorization: string | undefined,
    typeIds: number[]
): Promise<void> {
    const usuario = await usuarioAutenticado(authorization);
    const tiposUnicos = [...new Set(typeIds)];

    try {
        await substituirInscricoesRepo(usuario.id, tiposUnicos);
    } catch (error) {
        if (isForeignKeyViolation(error)) {
            throw new NotFoundError("Tipo de aviso não encontrado.");
        }

        throw error;
    }
}
