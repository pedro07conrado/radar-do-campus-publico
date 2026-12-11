// GET /tipos-aviso
// GET /inscricoes 
// PUT /inscricoes 
// POST /avisos

import { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { z } from "zod";
import { listarTiposAviso } from "../services/tipos-aviso.service";

const tipoAvisoSchema = z.object({
    id: z.number().int(),
    name: z.string(),
});

const errorSchema = z.object({
    message: z.string(),
});

export const listarTiposAvisoRoute: FastifyPluginAsyncZod = async app => {
    app.get(
        '/tipos-aviso',
        {
            schema: {
                tags: ['Tipos de aviso'],
                summary: 'Lista os tipos de aviso',
                response: {
                    200: z.array(tipoAvisoSchema),
                    404: errorSchema,
                },
            },
        }, async () => {
            return listarTiposAviso();
        });
}
