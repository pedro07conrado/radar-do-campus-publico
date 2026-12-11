import { listarTiposAviso as listarTiposAvisoRepo } from "../repositories/tipos-aviso.repository";
import type { TipoAviso } from "../repositories/tipos-aviso.repository";
import { NotFoundError } from "../errors/notfound.error";

export async function listarTiposAviso(): Promise<TipoAviso[]> {
    const tipos = await listarTiposAvisoRepo();

    if (tipos.length === 0) {
        throw new NotFoundError("Nenhum tipo de aviso foi encontrado.");
    }

    return tipos;
}
