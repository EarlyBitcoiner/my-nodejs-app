// LOCAL MODULES
import {User as userModel} from './../models/userModel.js';
import {attachCatchBlockToAsyncFunc} from './../utils/attachCatchBlockToAsyncFunc.js';
import {AppError} from './../utils/appError.js';
import {createOne, deleteOne, getOne, updateOne, getAll} from './handlerFactory.js';

/**
 * @description Filtering object properties
 *
 * @param obj The object with data
 * @param allowedFields The fields we want to keep in the object.
 * @returns {{}}
 */
function filterObj(obj, ...allowedFields) {
    const newObj = {};
    Object.keys(obj).forEach(el => {
        if (allowedFields.includes(el)) {
            newObj[el] = obj[el];
        }
    });
    return newObj;
}

// ROUTE USER HANDLERS

/**
 * @description Get all users from the database. Only admin users have access.
 *
 * @param req Request data
 * @param res Response data
 * @param next The next() function for calling the next middleware in the queue.
 * @type {(function(*, *, *): void)|*}
 */
export const getAllUsers = getAll(userModel);

/**
 * @description Middleware for updating the information of the logged-in user. The user updating his own data.
 *
 * @param req Request data
 * @param res Response data
 * @param next The next() function for calling the next middleware in the queue.
 * @type {(function(*, *, *): void)|*}
 */
export const updateMe = attachCatchBlockToAsyncFunc(async (req, res, next) => {
    // Create error if user tries to update the password
    if (req.body.password) {
        return next(new AppError('This route is not for password updates. Please use /updateMyPassword', 400));
    }

    // Filter out fields. Leave only the fields we want to allow update on.
    const filteredBody = filterObj(req.body, 'name', 'email');

    // Update user data
    const updatedUser = await userModel.findByIdAndUpdate(res.locals.user.id, filteredBody, {
        new: true,
        runValidators: true
    });

    res.status(200).json({
        status: 'success',
        data: {user: updatedUser},
        message: 'Here is the user',
    })
});

/**
 * @description Middleware for deleting the logged-in user. The user deleting himself.
 *
 * @param req Request data
 * @param res Response data
 * @param next The next() function for calling the next middleware in the queue.
 * @type {(function(*, *, *): void)|*}
 */
export const deleteMe = attachCatchBlockToAsyncFunc(async (req, res, next) =>  {
    await userModel.findByIdAndUpdate(res.locals.user.id, { active: false});

    res.status(204).json({
        status: 'success',
        message: 'User deleted successfully',
    });
});

/**
 * @description Middleware to be used before 'getUser' if we want to query our own user.
 * This middleware just sets our own ID as a param for 'getUser'.
 *
 * @param req Request data
 * @param res Response data
 * @param next The next() function for calling the next middleware in the queue.
 * @type {(function(*, *, *): void)|*}
 */
export const getMe = attachCatchBlockToAsyncFunc(async (req, res, next) => {
    res.locals.params = {};
    res.locals.params.id = res.locals.user.id;
    next();
});

/**
 * @description async function to get user
 *
 * @param req Request data
 * @param res Response data
 * @param next The next() function for calling the next middleware in the queue.
 * @returns {Promise<void>}
 */
export const getUser = getOne(userModel);

/**
 * @description async function to create user
 *
 * @param req Request data
 * @param res Response data
 * @param next The next() function for calling the next middleware in the queue.
 * @returns {Promise<void>}
 */
export const createUser = createOne(userModel);

/**
 * @description async function to update user
 *
 * @param req Request data
 * @param res Response data
 * @param next The next() function for calling the next middleware in the queue.
 * @returns {Promise<void>}
 */
export const updateUser = updateOne(userModel);

/**
 * @description async function to delete user
 *
 * @param req Request data
 * @param res Response data
 * @param next The next() function for calling the next middleware in the queue.
 * @returns {Promise<void>}
 */
export const deleteUser = deleteOne(userModel);