export class UnauthorizedError extends Error {
    readonly statusCode = 401;

    constructor(message = 'Sessão inválida ou expirada.') {
        super(message);
        this.name = 'UnauthorizedError';
    }
}
