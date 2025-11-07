// LOCAL MODULES
import {Review as reviewModel} from './../models/reviewModel.js';
import {attachCatchBlockToAsyncFunc} from './../utils/attachCatchBlockToAsyncFunc.js';
import {createOne, deleteOne, getAll, getOne, updateOne} from './handlerFactory.js';

// ROUTE TOUR HANDLERS

/**
 * @description async function to get all the reviews from mongoDB.
 *
 * @param req Request data
 * @param res Response data
 * @param next The next() function for calling the next middleware in the queue.
 * @returns {Promise<void>}
 */
export const getAllReviews = getAll(reviewModel);

/**
 * @description async function to get review from mongoDB.
 *
 * @param req Request data
 * @param res Response data
 * @param next The next() function for calling the next middleware in the queue.
 * @returns {Promise<void>}
 */
export const getReview = getOne(reviewModel);

/**
 * @description Sets the tour and user ids before creating review
 * @type {(function(*, *, *): void)|*}
 */
export const setTourUserIds = attachCatchBlockToAsyncFunc( async (req, res, next) => {
    //console.log(req.body);
    res.locals.body = req.body;

    // set the tour if not specified in the request
    if(!req.body.tour){
        res.locals.body.tour = req.params.tourId;
    }
    // set the user if not specified in the request
    if(!req.body.user){
        res.locals.body.user = res.locals.user.id;
    }
    next();
});

/**
 * @description async function to create review/s in mongoDB.
 *
 * @param req Request data
 * @param res Response data
 * @param next The next() function for calling the next middleware in the queue.
 * @returns {Promise<void>}
 */
export const createReview = createOne(reviewModel);

/**
 * @description async function to delete review in mongoDB.
 *
 * @param req Request data
 * @param res Response data
 * @param next The next() function for calling the next middleware in the queue.
 * @returns {Promise<void>}
 */
export const updateReview = updateOne(reviewModel);

/**
 * @description async function to delete review in mongoDB.
 *
 * @param req Request data
 * @param res Response data
 * @param next The next() function for calling the next middleware in the queue.
 * @returns {Promise<void>}
 */
export const deleteReview = deleteOne(reviewModel);