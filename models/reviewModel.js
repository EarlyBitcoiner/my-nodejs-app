// NPM MODULES
import mongoose from 'mongoose';
import chalk from "chalk";

// LOCAL MODULES
import {Tour as tourModel} from './tourModel.js';

// Review Collection Schema
const reviewSchema = new mongoose.Schema({
    review: {
        type: String,
        required: [true, 'A review can not be empty!']
    },
    rating: {
        type: Number,
        required: [true, 'A review must have a rating'],
        enum: [1, 2, 3, 4, 5],
        min: 1,
        max: 5,
        default: 3
    },
    createdAt: {
        type: Date,
        default: Date.now(),
        select: false
    },
    // REFERENCE TO TOUR DOCUMENT
    tour: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Tour',
        required: [true, 'A review must belong to a tour']
    },
    // REFERENCE TO USER DOCUMENT
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'A review must belong to a user']
    }
});

/**
 * @description .find() before trigger to always populate references.
 */
reviewSchema.pre(/^find/, function(next) {
    this.populate({
        path: 'user',
        select: 'name email'
    }); // populates() queries the referenced document by the user field.

    //this.populate({
    //    path: 'tour',
    //    select: 'name price description startDates'
    //}); // populates() queries the referenced document by the user field.

    next();
});

/**
 * @description .save() after trigger on review docs to query all other reviews linked to
 * the tour linked to the currently saved review and calculate average ratings and update
 * corresponding fields on the tour document/record.
 */
reviewSchema.post('save',function() {
    // this - the current record/document pointer.
    // this.constructor - the MongoDB Model of the current record where the static methods are.
    console.log(chalk.greenBright(`Review saved for tour: ${this.tour}`));
    this.constructor.calcAverageRatings(this.tour);
    // TODO: What is this pointing to in this context?
    // TODO: Why is no next() called in a post trigger?
});

/**
 * @description .findOneAndUpdate(), .findOneAndDelete() before trigger
 */
reviewSchema.pre(/^findOneAnd/,async function(next){
    this.currentReview = await this.model.findById(this.getQuery()._id);
    //console.log(chalk.yellowBright(`Current review before trigger: ${this.currentReview}`));
    //console.log(chalk.blueBright(`Current review before trigger: ${this}`));
    next();
    // TODO: What is this pointing to in this context?
    // TODO: Why is no next() called in a post trigger?
});

/**
 * @description .findOneAndUpdate(), .findOneAndDelete() after trigger
 */
reviewSchema.post(/^findOneAnd/, async function(){
    //console.log(chalk.redBright(`Current review after trigger: ${this}`));
    //console.log(chalk.redBright(`Current review after trigger: ${this.currentReview}`));
    this.model.calcAverageRatings(this.currentReview.tour);
    // TODO: What is this pointing to in this context?
});

/**
 * @description static method appended to the MongoDB Model that calculates average
 * ratings of all reviews linked to the tour to which the context review is linked. After the calculation
 * updates the tour record/document.
 *
 * @param {ObjectId} tourId
 * @returns {Promise<void>}
 */
reviewSchema.statics.calcAverageRatings = async function(tourId) {
    //console.log(chalk.blueBright(`Calculating average ratings for tour: ${tourId}`));

    // Query and aggregate reviews linked to the tour
    const stats = await this.aggregate([
        {
            $match: {tour: tourId}
        },
        {
            $group: {
                _id: '$tour',
                averageRating: {$avg: '$rating'},
                numberOfRatings: {$sum: 1}
            }
        }
    ]);

    //console.log(chalk.yellowBright(JSON.stringify(stats)));
    /* stats variable is empty if no reviews for the tour are found,
     then we go into the else block and update the tour accordingly */
    if(stats.length > 0) {
        await tourModel.findByIdAndUpdate(tourId, {
            ratingsQuantity: stats[0].numberOfRatings,
            ratingsAverage: stats[0].averageRating
        });
    } else {
        await tourModel.findByIdAndUpdate(tourId, {
            ratingsQuantity: 0,
            ratingsAverage: 4.5
        });
    }
}

// Review Collection Model (A class which enforces the rules of the schema)
export const Review = mongoose.model('Review', reviewSchema);