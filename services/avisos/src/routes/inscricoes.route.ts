import { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { listarInscricoes } from "../services/inscricoes.service";
import z from "zod";

export const inscricoesSchema = z.object({
    typeId: z.number().int(),
    createdAt: z.date()
});

export const listarInscricoesRoute: FastifyPluginAsyncZod = async app => {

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
}