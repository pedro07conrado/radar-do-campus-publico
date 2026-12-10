import fastify from "fastify";
import fastifyCors from "@fastify/cors";
import fastifySwagger from "@fastify/swagger";
import fastifySwaggerUi from "@fastify/swagger-ui";
import { jsonSchemaTransform, serializerCompiler, validatorCompiler, ZodTypeProvider } from "fastify-type-provider-zod";
import { db } from "./db/client";
import { listarTiposAvisoRoute } from "./routes/tipo-avisos.route";
import { listarInscricoesRoute } from "./routes/inscricoes.route";

async function main(): Promise<void> {

    const app = fastify().withTypeProvider<ZodTypeProvider>();
    app.setValidatorCompiler(validatorCompiler);
    app.setSerializerCompiler(serializerCompiler);

    // Cors e Swagger
    app.register(fastifyCors, {
        origin: '*',
        methods: ['GET', 'PUT', 'POST']
    });

    app.register(fastifySwagger, {
        openapi: {
            info: {
                title: 'Serviço de Avisos',
                version: '1.0.0'
            }
        },
        transform: jsonSchemaTransform
    });

    app.register(fastifySwaggerUi, {
        routePrefix: '/avisos'
    });

    // Registra as rotas
    app.register(listarTiposAvisoRoute);
    app.register(listarInscricoesRoute);

    const port = Number(process.env.SERVER_PORT ?? 3333);
    const host = process.env.SERVER_HOST ?? '127.0.0.1';

    await app.listen({ port, host });
    console.log(`Serviço de avisos ouvindo em http://${host}:${port}`);
}

async function dbTest(): Promise<void> {

    const accounts = await db.query.accounts.findMany();
    const notices = await db.query.tiposAviso.findMany();
    console.log("CONTAS:");
    console.log(accounts);
    console.log("\n");
    console.log("TIPO DE AVISOS:");
    console.log(notices);
}

// dbTest().catch(err => {
//     err instanceof Error ? console.log(err) : console.log(String(err));
//     process.exit(1);
// });

main().catch(err => {
    err instanceof Error ? console.log(err.message) : console.log(err);
    process.exit(1);
})