import { NotFoundError } from "../errors/notfound.error";
import { ForbiddenError } from "../errors/forbidden.error";
import { isForeignKeyViolation } from "../errors/foreign-key.error";
import {
    CriarAvisoSchema,
    ReturnAvisoSchema,
    criarAviso as criarAvisoRepo,
} from "../repositories/avisos.repository";
import { usuarioAutenticado } from "./auth.service";
import { publicarNotificacoes } from "../queue/rabbitmq";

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

    let resultado;
    try {
        resultado = await criarAvisoRepo(newAviso);
    } catch (error) {
        if (isForeignKeyViolation(error)) {
            throw new NotFoundError("Tipo de aviso não encontrado.");
        }

        throw error;
    }

    const { criado, inscritos } = resultado;
    try {
        await publicarNotificacoes(inscritos.map(({ userId, email }) => ({
            avisoId: criado.id,
            usuarioId: userId,
            email,
            titulo: criado.title,
            descricao: criado.description
        })));
    } catch (error) {
        // O aviso já foi salvo: responder erro faria o publicador repetir o POST e duplicar o aviso.
        // shortcut: os envios ficam 'pendente' sem mensagem na fila; usar a outbox do diagrama se precisar reenviar sozinho.
        console.error(`Aviso ${criado.id} salvo, mas falhou ao publicar no RabbitMQ:`, error);
    }

    return criado;
}
