// NPM MODULES
import express from 'express';

// LOCAL MODULES
import {
    getReview,
    getAllReviews,
    createReview,
    deleteReview,
    updateReview, setTourUserIds,
} from './../controllers/reviewController.js';
import {protect, restrictTo} from './../controllers/authController.js';

export const router = express.Router({mergeParams: true}); // mergeParams = true basically gives us access to params from other routers

// Every route middleware after this point will use 'protect' (User has to be logged in and provide valid JWT)
router.use(protect);

router.route('/')
    .get(getAllReviews)
    .post(setTourUserIds, restrictTo(['user']), createReview);
router.route('/:id')
    .get(getReview)
    .patch(restrictTo(['admin', 'user']), updateReview)
    .delete(restrictTo(['admin', 'user']), protect, deleteReview);
