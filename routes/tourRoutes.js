// NPM MODULES
import express from 'express';

// LOCAL MODULES
import {
    getTopFiveTours,
    getToursWithin,
    getDistances,
    getTours,
    getTour,
    createTour,
    updateTour,
    deleteTour
} from './../controllers/tourController.js';
import {
    protect,
    restrictTo
} from './../controllers/authController.js';
import {router as reviewRouter} from "./reviewRoutes.js";

export const router = express.Router();

router.route('/top-5-cheap')
    .get(getTopFiveTours, getTours);
router.route('/tours-within/:distance/center/:latlng/unit/:unit')
    .get(getToursWithin);
router.route('/distances/:latlng/unit/:unit')
    .get(getDistances);
router.route('/')
    .get(getTours)
    .post(protect, restrictTo(['admin', 'lead-guide']), createTour);
router.route('/:id')
    .get(getTour)
    .put(protect, restrictTo(['admin', 'lead-guide']), updateTour)
    .delete(protect, restrictTo(['admin', 'lead-guide']), deleteTour);

router.use('/:tourId/reviews', reviewRouter);