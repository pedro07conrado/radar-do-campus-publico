import { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { atualizarInscricoes, listarInscricoes } from "../services/inscricoes.service";
import z from "zod";

export const inscricoesSchema = z.object({
    typeId: z.number().int(),
    createdAt: z.date()
});

const atualizarInscricoesBodySchema = z.object({
    userId: z.uuid(),
    typeIds: z.array(z.number().int().positive())
});

export const inscricoesRoute: FastifyPluginAsyncZod = async app => {

    app.get(
        '/inscricoes',
        {
            schema: {
                tags: ['Inscrições'],
                summary: 'Lista as inscrições existentes',
                response: {
                    200: z.array(inscricoesSchema),
                    404: z.object({ message: z.string() })
                },
            },
        }, async () => {
            return listarInscricoes();
        }
    )

    app.put(
        '/inscricoes',
        {
            schema: {
                tags: ['Inscrições'],
                summary: 'Substitui as inscrições de um usuário',
                body: atualizarInscricoesBodySchema,
                response: {
                    204: z.void(),
                    404: z.object({ message: z.string() })
                },
            },
        }, async (request, reply) => {
            const { userId, typeIds } = request.body;

            await atualizarInscricoes(userId, typeIds);

            return reply.code(204).send();
        }
    )
}
