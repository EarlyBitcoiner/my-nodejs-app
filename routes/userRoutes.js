// NPM MODULES
import express from 'express';

// LOCAL MODULES
import {
    getAllUsers,
    createUser,
    getUser,
    updateUser,
    deleteUser,
    updateMe,
    deleteMe,
    getMe
} from './../controllers/userController.js';
import {
    protect,
    signup,
    login,
    forgotPassword,
    resetPassword,
    updatePassword, restrictTo
} from "./../controllers/authController.js";

export const router = express.Router();

router.route('/signup').post(signup);
router.route('/login').post(login);
router.route('/forgotPassword').post(forgotPassword);
router.route('/resetPassword/:resetToken').patch(resetPassword);

// Every route middleware after this point will use 'protect' (User has to be logged in and provide valid JWT)
router.use(protect);

router.route('/me').get(getMe, getUser);
router.route('/updatePassword').patch(updatePassword);
router.route('/updateMe').patch(updateMe);
router.route('/deleteMe').delete(deleteMe);

// Every route middleware after this point will user 'restrictTo' (User has to be Admin to do such actions)
router.use(restrictTo(['admin']));

router.route('/').get(getAllUsers).post(createUser);
router.route('/:id').get(getUser).put(updateUser).delete(deleteUser);