import { NotFoundError } from "../errors/notfound.error";
import { ForbiddenError } from "../errors/forbidden.error";
import { isForeignKeyViolation } from "../errors/foreign-key.error";
import {
    CriarAvisoSchema,
    ReturnAvisoSchema,
    criarAviso as criarAvisoRepo,
} from "../repositories/avisos.repository";
import { usuarioAutenticado } from "./auth.service";

export async function criarAviso(
    authorization: string | undefined,
    { typeId, title, description }: { typeId: number, title: string, description: string }
): Promise<ReturnAvisoSchema> {
    const usuario = await usuarioAutenticado(authorization);

    if (usuario.role !== 'publisher') {
        throw new ForbiddenError("Apenas publicadores podem publicar avisos.");
    }

    const newAviso: CriarAvisoSchema = {
        typeId,
        title,
        description,
        authorId: usuario.id
    }

    try {
        return await criarAvisoRepo(newAviso);
    } catch (error) {
        if (isForeignKeyViolation(error)) {
            throw new NotFoundError("Tipo de aviso não encontrado.");
        }

        throw error;
    }
}
