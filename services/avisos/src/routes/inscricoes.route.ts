import { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { atualizarInscricoes, listarInscricoes } from "../services/inscricoes.service";
import z from "zod";

export const inscricoesSchema = z.object({
    typeId: z.number().int(),
    createdAt: z.date()
});

const atualizarInscricoesBodySchema = z.object({
    typeIds: z.array(z.number().int().positive())
});

export const inscricoesRoute: FastifyPluginAsyncZod = async app => {

    app.get(
        '/inscricoes',
        {
            schema: {
                tags: ['Inscrições'],
                summary: 'Lista as inscrições do usuário autenticado',
                headers: z.object({
                    authorization: z.string().optional()
                }),
                response: {
                    200: z.array(inscricoesSchema),
                    401: z.object({ message: z.string() }),
                    404: z.object({ message: z.string() })
                },
            },
        }, async (request) => {
            return listarInscricoes(request.headers.authorization);
        }
    )

    app.put(
        '/inscricoes',
        {
            schema: {
                tags: ['Inscrições'],
                summary: 'Substitui as inscrições do usuário autenticado',
                headers: z.object({
                    authorization: z.string().optional()
                }),
                body: atualizarInscricoesBodySchema,
                response: {
                    204: z.void(),
                    401: z.object({ message: z.string() }),
                    404: z.object({ message: z.string() })
                },
            },
        }, async (request, reply) => {
            const { typeIds } = request.body;

            await atualizarInscricoes(request.headers.authorization, typeIds);

            return reply.code(204).send();
        }
    )
}
