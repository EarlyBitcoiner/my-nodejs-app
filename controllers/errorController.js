import {AppError} from "../utils/appError.js";

export function globalErrorHandler_Middleware(err, req, res, next) {
    err.statusCode = err.statusCode || 500;
    err.status = err.status || 'error';

    // Create error data based on the environment. In PROD we want to show the user as
    // little technical information as we can, In DEV we want as much as technical information as we can.
    if (process.env.NODE_ENV === 'development') {
        sendErrorDev(err, res);
    } else {
        let error = {...err};

        if (error.name === 'CastError') {
            error = handleCastErrorDB(error);
        } else if (error.code === 11000) {
            error = handleDuplicateFieldsDB(error);
        } else if (error.name === 'ValidationError') {
            error = handleValidationErrorDB(error);
        } else if(error.name === 'JsonWebTokenError') {
            error = handleJWTError(error);
        } else if(error.name === 'TokenExpiredError') {
            error = handleJWTExpiredError(error);
        }

        sendErrorProd(error, res);
    }
}

/**
 * @description Structuring the response when an error in development occurs.
 *
 * @param err
 * @param res
 */
function sendErrorDev(err, res) {
    res.status(err.statusCode).json({
        status: err.status,
        error: err,
        message: err.message,
        stack: err.stack
    });
}

/**
 * @description Structuring the response when an error in production occurs.
 *
 * @param err
 * @param res
 */
function sendErrorProd(err, res) {
    // Operational trusted error: send a message to the client
    if (err.isOperational) {
        res.status(err.statusCode).json({
            status: err.status,
            message: err.message
        });
    } else { // Programming or other unknown error: dont leak error details
        console.error(err); // Log error
        res.status(500).json({ // Send generic message
            status: 'error',
            message: 'Something went very wrong!'
        })
    }
}

function handleJWTExpiredError(err) {
    return new AppError('Your token has expired! Please log in again.', 401);
}

function handleJWTError(err) {
    return new AppError('Invalid token. Please log in again!', 401);
}

function handleCastErrorDB(err) {
    const message = `Invalid ${err.path}: ${err.value}.`;
    return new AppError(message, 400);
}

function handleDuplicateFieldsDB(err) {
    const message = `Duplicate field value: ${err.value}. Please use another value!`;
    const value = err.errmsg.match(/(["'])(\\?.)*?\1/)[0];
    console.log(value);

    return new AppError(message, 400);
}

function handleValidationErrorDB(err) {
    const errors = Object.values(err.errors).map(el => el.message);
    const message = `Invalid input data. ${errors.join('. ')}`;
    return new AppError(message, 400);
}