// LOCAL MODULES
import {Tour as tourModel} from './../models/tourModel.js';
import {attachCatchBlockToAsyncFunc} from './../utils/attachCatchBlockToAsyncFunc.js';
import {createOne, deleteOne, getOne, updateOne, getAll} from './handlerFactory.js';
import {AppError} from "../utils/appError.js";
import chalk from "chalk";

// ROUTE TOUR HANDLERS

/**
 * @description async function to get Top Five Tours from mongoDB.
 *
 * @param req Request data
 * @param res Response data
 * @param next The next() function for calling the next middleware in the queue.
 * @returns {Promise<void>}
 */
export const getTopFiveTours = attachCatchBlockToAsyncFunc(async (req, res, next) => {
    let newQuery = {
        limit: '5',
        sort: '-ratingsAverage,price',
        fields: 'name,price,ratingsAverage,summary,difficulty',
        ...res.locals.query // Добавяме и оригиналните query параметри, ако има такива
    };

    // 2. Запазваме новия query обект в res.locals (req обекта е затворен, което означава че е read-only, затова ползваме res)
    res.locals.query = newQuery;

    next();
});

/**
 * @description Queries tours in the specified sphere
 *
 * @param req Request data
 * @param res Response data
 * @param next The next() function for calling the next middleware in the queue.
 * @type {(function(*, *, *): void)|*}
 */
export const getToursWithin = attachCatchBlockToAsyncFunc(async (req, res, next) => {
    // /api/v1/tours/tours-within/:distance/center/:latlng/unit/:unit
    const {distance, latlng, unit} = req.params;
    const [lat, lng] = latlng.split(',').map(Number);
    let radius;
    if(unit === 'km'){
        radius = distance / 6378.1;
    } else if(unit === 'mi'){
        radius = distance / 3963.2;
    } else {
        return next(new AppError('Please provide a valid unit (km o r mi)', 400));
    }

    if (!lat || !lng) {
        return next(new AppError('Please provide a valid latlng in the format lat,lng', 400));
    }

    //console.log(chalk.red(JSON.stringify({distance, lat, lng, unit})));

    const tours = await tourModel.find({
        startLocation: {
            $geoWithin: {
                $centerSphere: [[lng, lat], radius]
            }
        }
    });

    res.status(200).json({
        status: 'success',
        data: {
            results: tours.length,
            tours,
            radiusWithin: {
                distance,
                unit,
                center: {
                    type: 'Point',
                    coordinates: [lat, lng]
                }
            }
        },
        message: 'Here are the tours'
    })
});

/**
 * @description Get the distance to all tours from the passed distance.
 *
 * @param req Request data
 * @param res Response data
 * @param next The next() function for calling the next middleware in the queue.
 * @type {(function(*, *, *): void)|*}
 */
export const getDistances = attachCatchBlockToAsyncFunc(async (req, res, next) => {
    // /api/v1/tours/distances/:latlng/unit/:unit
    const { latlng, unit} = req.params;
    const [lat, lng] = latlng.split(',').map(Number);

    if(unit !== 'km' && unit !== 'mi'){
        return next(new AppError('Please provide a valid unit (km o r mi)', 400));
    }

    let multiplier;
    if(unit === 'km'){
        multiplier = 0.001;
    } else if(unit === 'mi'){
        multiplier = 0.000621371;
    }

    if (!lat || !lng) {
        return next(new AppError('Please provide a valid latlng in the format lat,lng', 400));
    }

    const distances = await tourModel.aggregate([
        {
            $geoNear: {
                near: {
                    type: 'Point',
                    coordinates: [lng * 1, lat * 1]
                },
                distanceField: 'distance',
                distanceMultiplier: multiplier
            }
        },
        {
            $project:{
                distance: 1,
                name: 1
            }
        }
    ]);

    res.status(200).json({
        status: 'success',
        data: {
            results: distances.length,
            distanceIn: unit,
            distances
        },
        message: 'Here are the distances'
    })
});

/**
 * @description async function to get tour/s from mongoDB.
 *
 * @param req Request data
 * @param res Response data
 * @param next The next() function for calling the next middleware in the queue.
 * @returns {Promise<void>}
 */
export const getTours = getAll(tourModel);

/**
 * @description async function to get tour from mongoDB.
 *
 * @param req Request data
 * @param res Response data
 * @param next The next() function for calling the next middleware in the queue.
 * @returns {Promise<void>}
 */
export const getTour = getOne(tourModel, {path: 'reviews'});

/**
 * @description async function to create tour/s in mongoDB.
 *
 * @param req Request data
 * @param res Response data
 * @param next The next() function for calling the next middleware in the queue.
 * @returns {Promise<void>}
 */
export const createTour = createOne(tourModel);

/**
 * @description async function to update tour/s in mongoDB.
 *
 * @param req Request data
 * @param res Response data
 * @param next The next() function for calling the next middleware in the queue.
 * @returns {Promise<void>}
 */
export const updateTour = updateOne(tourModel);

/**
 * @description async function to delete tour/s in mongoDB.
 *
 * @param req Request data
 * @param res Response data
 * @param next The next() function for calling the next middleware in the queue.
 * @returns {Promise<void>}
 */
export const deleteTour = deleteOne(tourModel);