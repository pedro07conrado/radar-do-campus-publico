import { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import z from "zod";
import { criarAviso } from "../services/avisos.service";

export const avisoSchema = z.object({
    id: z.uuid(),
    typeId: z.number().int(),
    title: z.string(),
    description: z.string(),
    authorId: z.uuid(),
    publishedAt: z.date()
});

export const avisoRoute: FastifyPluginAsyncZod = async app => {

    app.post(
        '/avisos',
        {
            schema: {
                tags: ['Avisos'],
                summary: 'Cria avisos',
                headers: z.object({
                    authorization: z.string().optional()
                }),
                body: z.object({
                    typeId: z.number().int().positive(),
                    title: z.string().trim().min(1),
                    description: z.string().trim().min(1)
                }),
                response: {
                    201: avisoSchema,
                    401: z.object({ message: z.string() }),
                    403: z.object({ message: z.string() }),
                    404: z.object({ message: z.string() })
                },
            },
        }, async (request, reply) => {
            const authorization = request.headers.authorization;
            const newAviso = request.body;
            const createdAviso = await criarAviso(authorization, newAviso);
            return reply.code(201).send(createdAviso);
        }
    )
}
