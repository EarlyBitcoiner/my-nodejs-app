export class AppError extends Error {
    constructor(message, statusCode) {
        super(message);

        this.statusCode = statusCode;
        this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
        this.isOperational = true; // Operational error means an error which is expected and processed,
        // error for which we know can occur and know if we want to show the user.

        Error.captureStackTrace(this, this.constructor);
    }
}
