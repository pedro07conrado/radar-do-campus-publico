import { connect, ConfirmChannel } from "amqplib";

export const FILA_NOTIFICACOES = 'notificacoes.avisos';

// Formato que o email-consumer (Java) espera: uma mensagem por destinatário.
export type NotificacaoAviso = {
    avisoId: string,
    usuarioId: string,
    email: string,
    tipo: string,
    titulo: string,
    descricao: string
};

const url = process.env.RABBITMQ_URL ?? 'amqp://guest:guest@localhost:5672';
let canal: Promise<ConfirmChannel> | undefined;

// Conecta na primeira publicação; se a conexão cair, a próxima publicação reconecta.
function obterCanal(): Promise<ConfirmChannel> {
    canal ??= (async () => {
        const conexao = await connect(url);
        conexao.on('error', err => console.error('RabbitMQ:', err.message));
        conexao.on('close', () => { canal = undefined; });
        const ch = await conexao.createConfirmChannel();
        await ch.assertQueue(FILA_NOTIFICACOES, { durable: true });
        return ch;
    })().catch(err => {
        canal = undefined;
        throw err;
    });
    return canal;
}

export async function publicarNotificacoes(notificacoes: NotificacaoAviso[]): Promise<void> {
    if (notificacoes.length === 0) return;
    const ch = await obterCanal();
    for (const n of notificacoes) {
        ch.sendToQueue(FILA_NOTIFICACOES, Buffer.from(JSON.stringify(n)), {
            persistent: true,
            contentType: 'application/json'
        });
    }
    await ch.waitForConfirms(); // garante que o broker gravou antes de responder
}
