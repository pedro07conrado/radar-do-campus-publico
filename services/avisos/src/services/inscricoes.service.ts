import {
    Inscricoes,
    listarInscricoesPorUsuario,
    substituirInscricoes as substituirInscricoesRepo,
} from "../repositories/inscricoes.repository";
import { usuarioAutenticado } from "./auth.service";
import { isForeignKeyViolation } from "../errors/foreign-key.error";
import { NotFoundError } from "../errors/notfound.error";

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
