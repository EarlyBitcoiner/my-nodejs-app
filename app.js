// NPM MODULES
import express from 'express'; // Express is a NPM package written entirely on JavaScript using core modules like http
import morgan from 'morgan';
import rateLimit from 'express-rate-limit'; // Module for counting how many requests come from a single IP/Client/Server/User
import helmet from 'helmet'; // Security package to set headers
import mongoSanitize from 'express-mongo-sanitize'; // Anti mongoDB query injections
import hpp from 'hpp';
import chalk from 'chalk';

// LOCAL MODULES
import {router as tourRouter} from './routes/tourRoutes.js';
import {router as userRouter} from './routes/userRoutes.js';
import {router as reviewRouter} from './routes/reviewRoutes.js';
import {AppError} from "./utils/appError.js";
import {globalErrorHandler_Middleware} from "./controllers/errorController.js";

export const app = express();

//app.set('view engine', 'pug'); // Telling express which template engine we will use.
//app.set('views', './views'); // Telling express where the views for the template engine are.

app.set('query parser', 'extended'); // Казваме на Express да използва "разширения" парсър за query стрингове

const limiter = rateLimit({
    max: 100, // Number of requests
    windowMs: 60 * 60 * 1000, // 1 hour
    message: 'Too many requests from this IP, please try again in an hour!'
});

/**
 * @description Copies the req.query object into res.locals.query to be used in middleware functions. The query object
 * is sanitized in the process of copying.
 *
 * @param req Request data
 * @param res Response data
 * @param next The next() function for calling the next middleware in the queue.
 */
const copyAndSanitizeQueryObject = (req, res, next) => {
    // Use the req query getter to copy the object
    let query = { ...req.query };

    // Sanitize the copy object // Data Sanitization against query injections
    query = mongoSanitize.sanitize(query);
    // Set the copy object in res locals where it can be used by every other middleware
    res.locals.query = query;

    //console.log(`=== REQUEST QUERY ===\n`,req.query);
    //console.log(`=== RESPONSE QUERY ===\n`,res.locals.query);
    next();
}

/**
 * @description Saves timestamp in res.locals.requestTime of when the request started processing.
 *
 * @param req Request data
 * @param res Response data
 * @param next The next() function for calling the next middleware in the queue.
 */
const saveRequestTimestamp = (req, res, next) => {
    res.locals.requestTime = new Date().toISOString();
    //console.log(req.headers);
    next();
}

// MIDDLEWARE FUNCTIONS
app.use(copyAndSanitizeQueryObject);

app.use('/api', limiter); // Apply the limiter to /api. Limit requests from the same API / User / Server / Client.

app.use(helmet()); // Set Security HTTP headers

if (process.env.NODE_ENV === 'development') { // If in development environment - console.log() basic info about every received request
    console.log('Development mode ON');
    app.use(morgan('dev'));
}

// req.body parser
// express.json() is a function which will apply on contents of every request received
app.use(express.json({
    limit: '10kb' // Limiting the request.body to 10kb, if higher the request fails.
}));

app.use(hpp({
    whitelist: [
        'duration',
        'ratingsQuantity',
        'ratingsAverage',
        'maxGroupSize',
        'difficulty',
        'price'
    ]
}));

app.use(express.static(`./public`)); // Казваме на express да третира всички файлове в папката public като endpoints

app.use(saveRequestTimestamp);

app.get('/', (req, res) => {
    res.status(200).render('base');
})
app.use('/api/v1/tours', tourRouter);
app.use('/api/v1/users', userRouter);
app.use('/api/v1/reviews', reviewRouter);

// Catch and handle wrong endpoint requests
app.use((req, res, next) => {
    next(new AppError(`Can't find ${req.originalUrl} on this server!`, 404)); // Execute the error middleware
});

// Error middleware functions
app.use(globalErrorHandler_Middleware)


