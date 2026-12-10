import { Inscricoes, listarInscricoes as listarInscricoesRepo } from "../repositories/inscricoes.repository";
import { NotFoundError } from "../errors/notfound.error";

export async function listarInscricoes(): Promise<Inscricoes[]> {
    const tipos = await listarInscricoesRepo();

    if (tipos.length === 0) {
        throw new NotFoundError("Nenhuma inscrição foi encontrada.");
    }

    return tipos;
}