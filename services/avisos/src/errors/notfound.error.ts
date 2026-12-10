export class NotFoundError extends Error {
    readonly statusCode = 404;

    constructor(message = 'not found') {
        super(message);
        this.name = 'NotFoundError';
    }
}