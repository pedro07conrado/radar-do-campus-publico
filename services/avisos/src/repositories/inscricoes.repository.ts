import { db } from "../db/client";
import { inscricoes } from "../db/schemas";

export type Inscricoes = {
    typeId: number;
    createdAt: Date;
};

export async function listarInscricoes(): Promise<Inscricoes[]> {
    return db
        .select({
            typeId: inscricoes.typeId,
            createdAt: inscricoes.createdAt
        })
        .from(inscricoes);
}