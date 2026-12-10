import {
    Inscricoes,
    listarInscricoes as listarInscricoesRepo,
    substituirInscricoes as substituirInscricoesRepo,
    usuarioExiste,
} from "../repositories/inscricoes.repository";
import { NotFoundError } from "../errors/notfound.error";


export async function listarInscricoes(): Promise<Inscricoes[]> {
    const tipos = await listarInscricoesRepo();

    if (tipos.length === 0) {
        throw new NotFoundError("Nenhuma inscrição foi encontrada.");
    }

    return tipos;
}

export async function atualizarInscricoes(
    userId: string,
    typeIds: number[]
): Promise<void> {
    if (!(await usuarioExiste(userId))) {
        throw new NotFoundError("Usuário não encontrado.");
    }

    const tiposUnicos = [...new Set(typeIds)];

    await substituirInscricoesRepo(userId, tiposUnicos);
}
