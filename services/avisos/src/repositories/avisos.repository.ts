import { eq } from "drizzle-orm";
import { db } from "../db/client";
import { accounts, avisos, envios, inscricoes } from "../db/schemas";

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

export type Inscrito = {
    userId: string,
    email: string
};

export async function criarAviso(
    aviso: CriarAvisoSchema
): Promise<{ criado: ReturnAvisoSchema, inscritos: Inscrito[] }> {
    return db.transaction(async tx => {
        const [criado] = await tx.insert(avisos).values(aviso).returning();

        if (!criado) {
            throw new Error('Falha ao criar aviso.');
        }

        const inscritos = await tx
            .select({ userId: inscricoes.userId, email: accounts.email })
            .from(inscricoes)
            .innerJoin(accounts, eq(accounts.id, inscricoes.userId))
            .where(eq(inscricoes.typeId, aviso.typeId));

        if (inscritos.length > 0) {
            await tx.insert(envios).values(
                inscritos.map(({ userId }) => ({
                    avisoId: criado.id,
                    userId
                }))
            );
        }

        return { criado, inscritos };
    });
}
