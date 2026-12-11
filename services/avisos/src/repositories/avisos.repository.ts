import { eq } from "drizzle-orm";
import { db } from "../db/client";
import { avisos, envios, inscricoes, tiposAviso } from "../db/schemas";

export type CriarAvisoSchema = {
    title: string,
    description: string,
    typeId: number,
    authorId: string
};

export type ReturnAvisoSchema = {
    id: string,
    typeId: number,
    title: string,
    description: string,
    authorId: string,
    publishedAt: Date
}

export async function criarAviso(
    aviso: CriarAvisoSchema
): Promise<{ criado: ReturnAvisoSchema, tipo: string, inscritos: string[] }> {
    return db.transaction(async tx => {
        const [criado] = await tx.insert(avisos).values(aviso).returning();

        if (!criado) {
            throw new Error('Falha ao criar aviso.');
        }

        // Nome do tipo vai na mensagem da fila para aparecer no e-mail.
        const [tipo] = await tx
            .select({ name: tiposAviso.name })
            .from(tiposAviso)
            .where(eq(tiposAviso.id, aviso.typeId));

        const inscritos = await tx
            .select({ userId: inscricoes.userId })
            .from(inscricoes)
            .where(eq(inscricoes.typeId, aviso.typeId));

        if (inscritos.length > 0) {
            await tx.insert(envios).values(
                inscritos.map(({ userId }) => ({
                    avisoId: criado.id,
                    userId
                }))
            );
        }

        return { criado, tipo: tipo!.name, inscritos: inscritos.map(i => i.userId) };
    });
}
