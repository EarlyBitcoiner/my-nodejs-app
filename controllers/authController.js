// NPM MODULES
import jwt from 'jsonwebtoken';
import {promisify} from 'util';
import crypto from 'crypto';

// LOCAL MODULES
import {User as userModel} from './../models/userModel.js';
import {attachCatchBlockToAsyncFunc} from './../utils/attachCatchBlockToAsyncFunc.js';
import {AppError} from './../utils/appError.js';
import {sendEmail} from './../utils/email.js';

/**
 * @description Creates a JWT with the passed id as payload
 * @param id payload
 * @returns {*}
 */
function signToken(id) {
    return jwt.sign({id}, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN
    });
}

/**
 * @description Creates JWT for the user and sends it as a cookie
 * (Cookie is a data (String) that the client receives from the server and sends back with every single request always!)
 *
 * @param user
 * @param statusCode
 * @param res
 */
function createSendToken(user, statusCode, res) {
    const jwtToken = signToken(user._id);

    res.cookie('jwtToken', jwtToken, {
        expires: new Date(
            Date.now() + process.env.JWT_COOKIE_EXPIRES_IN * 24 * 60 * 60 * 1000 // Convert from days to milliseconds
        ),
        httpOnly: true, // Specifying that the cookie can not be modified by the browser in any form
        secure: process.env.NODE_ENV === 'production' // secure: true -> send the cookie only in HTTPS, secure: false -> send the cookie in HTTP
    });

    // Hide the password from the response body
    user.password = undefined;

    if (statusCode === 302) {
        res.status(statusCode).append(
            'Location', 'https://www.google.com').json({
            status: 'success',
            jwtToken,
            data: {
                user
            }
        })
    } else {
        res.status(statusCode).json({
            status: 'success',
            jwtToken,
            data: {
                user
            }
        });
    }
}

// ROUTE USER HANDLERS

/**
 * @description Middleware to protect endpoints from unauthorized users by checking if JWT token is in the request.
 *
 * @param req Request data
 * @param res Response data
 * @param next The next() function for calling the next middleware in the queue.
 * @return {Promise<void>}
 */
export const protect = attachCatchBlockToAsyncFunc(async (req, res, next) => {
    let token;
    // checking and getting the JWT token from the request headers
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        token = req.headers.authorization.split(' ')[1]; // Cutting the Bearer part
    }
    console.log(token);

    // If user not loged-in return an error.
    if (!token) {
        return next(new AppError('You are not logged in! Please log in to get access.', 401));
    }

    // Verify token
    const decoded = await promisify(jwt.verify)(token, process.env.JWT_SECRET);
    console.log(decoded);

    // Check if the user still exists
    const freshUser = await userModel.findById(decoded.id);
    // If user not exists return error
    if (!freshUser) {
        return next(new AppError('The user belonging to this token does no longer exist.', 401));
    }

    // Check if the user password changed after JWT issuance
    if (freshUser.changedPasswordAfter(decoded.iat)) {
        return next(new AppError('User recently changed password! Please log in again.', 401));
    }

    // Save user info. Might be useful in the next middleware functions
    res.locals.user = freshUser;
    // Grant access to protected route/endpoint
    next();
});

/**
 * @description Async function to create a user in mongoDB.
 *
 * @param req Request data
 * @param res Response data
 * @param next The next() function for calling the next middleware in the queue.
 * @returns {Promise<void>}
 */
export const signup = attachCatchBlockToAsyncFunc(async (req, res, next) => {
    const newUser = await userModel.create({
        name: req.body.name,
        email: req.body.email,
        password: req.body.password,
        role: req.body.role,
    });

    createSendToken(newUser, 201, res);
});

/**
 * @description Async function to Log in a user in mongoDB.
 *
 * @param req Request data
 * @param res Response data
 * @param next The next() function for calling the next middleware in the queue.
 * @returns {Promise<void>}
 */
export const login = attachCatchBlockToAsyncFunc(async (req, res, next) => {
    const {email, password} = req.body;

    if (!email || !password) {
        return next(new AppError('Please provide email and password', 400));
    }

    const user = await userModel.findOne({
        email: email
    }).select('+password');

    // Check if password or email correct and return an error
    if (!user || !await user.correctPassword(password)) {
        return next(new AppError('Incorrect email or password', 401));
    }

    createSendToken(user, 201, res);
});

/**
 * @description Restricts certain routes/endpoint/apis to specific roles only
 *
 * @param roles array with roles
 * @returns {(function(*, *, *): (*|undefined))|*}
 */
export function restrictTo(roles) {
    //console.log(roles);
    return (req, res, next) => {
        //console.log(res.locals.user);
        // In the protection middleware checking the JWT we always put the user info inside res.locals, so it is available here.
        if (!roles.includes(res.locals.user.role)) {
            return next(new AppError('You do not have permission to perform this action', 403));
        }
        next();
    }
}

/**
 * @description Initiates the process of changing the password. Sends email with a password-reset link.
 *
 * @param req Request data
 * @param res Response data
 * @param next The next() function for calling the next middleware in the queue.
 * @type {(function(*, *, *): void)|*}
 */
export const forgotPassword = attachCatchBlockToAsyncFunc(async (req, res, next) => {
    // 1 get user based on email
    const user = await userModel.findOne({email: req.body.email});
    // If no user throw error
    if (!user) {
        return next(new AppError('There is no user with that email', 404));
    }

    // 2 generate the radom reset token
    const resetToken = user.createPasswordResetToken();
    // In the user.createPasswordResetToken() method we make updates to the user fields, so on the next line we have to update the record in the database
    await user.save({validateBeforeSave: false});

    // 3 send token to user email
    const resetURL = `${req.protocol}://${req.get('host')}/api/v1/users/resetpassword/${resetToken}`;
    try {
        await sendEmail({
            email: user.email,
            subject: 'Your password reset token (valid for 10 min)',
            message: `Forgot your password? Submit a PATCH request with your new password and passwordConfirm to: ${resetURL}.\nIf you didn't forget your password, please ignore this email!`
        });

        res.status(200).json({
            status: 'success',
            message: 'Token sent to email!'
        });
    } catch (err) {
        user.passwordResetToken = undefined;
        user.passwordResetExpired = undefined;
        await user.save({validateBeforeSave: false});

        return next(new AppError('There was an error sending the email. Try again later!', 500));
    }
});

/**
 * @description Updates the password of the user related to the reset token
 *
 * @param req Request data
 * @param res Response data
 * @param next The next() function for calling the next middleware in the queue.
 * @type {(function(*, *, *): void)|*}
 */
export const resetPassword = attachCatchBlockToAsyncFunc(async (req, res, next) => {
    // 1 - get user based on token
    const haskedToken = crypto.createHash('sha256').update(req.params.resetToken).digest('hex');

    const user = await userModel.findOne({
        passwordResetToken: haskedToken,
        passwordResetExpires: {$gt: Date.now()}
    });

    // 2 - if token valid, set the new password
    if (!user) {
        return next(new AppError('Token is invalid or has expired', 400));
    }
    user.password = req.body.password;
    user.passwordResetToken = undefined;
    user.passwordResetExpired = undefined;
    await user.save();

    // 3 - log the user in
    createSendToken(user, 201, res);
});

/**
 * @description Changes the password of the currently log-in user.
 *
 * @param req Request data
 * @param res Response data
 * @param next The next() function for calling the next middleware in the queue.
 * @type {(function(*, *, *): void)|*}
 */
export const updatePassword = attachCatchBlockToAsyncFunc(async (req, res, next) => {
    // 1 - Get the currently logged-in user by the JWT
    const userLogedIn = res.locals.user;
    //console.log(userLogedIn);

    // 2 - Check if the current password as a param in the URL is the currently valid one
    let user = await userModel.findOne({
        email: userLogedIn.email
    }).select('+password');

    // Check if password correct and return an error
    if (!user || !await user.correctPassword(req.body.currentPassword)) {
        return next(new AppError('Your current password is wrong.', 401));
    }

    // 3 - Update password and return JWT
    user.password = req.body.newPassword; // Setting the new password
    await user.save();

    createSendToken(user, 201, res);
})