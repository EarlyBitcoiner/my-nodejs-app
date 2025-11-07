// NPM MODULES
import mongoose from 'mongoose';

// LOCAL MODULES
import {User as userModel} from './userModel.js';

// Tour Collection Schema
const tourSchema = new mongoose.Schema({
        name: {
            type: String,
            required: [true, 'A tour must have a name'],
            unique: true
        },
        duration: {
            type: Number,
            required: [true, 'A tour must have a duration']
        },
        maxGroupSize: {
            type: Number,
            required: [true, 'A tour must have a group size']
        },
        difficulty: {
            type: String,
            required: [true, 'A tour must have a difficulty'],
            enum: {
                values: ['easy', 'medium', 'difficult'],
                message: 'Difficulty is either: easy, medium, difficult'
            }
        },
        ratingsAverage: {
            type: Number,
            default: 4.5,
            min: 1,
            max: 5,
            set: (val) => Math.round(val * 10) / 10 // 4.666 * 10 = 46.66 = 47 / 10 = 4.7
        },
        ratingsQuantity: {
            type: Number,
            default: 0
        },
        price: {
            type: Number,
            required: [true, 'A tour must have a price']
        },
        priceDiscount: {
            type: Number
        },
        summary: {
            type: String,
            trim: true,
            required: [true, 'A tour must have a description']
        },
        description: {
            type: String,
            trim: true
        },
        imageCover: {
            type: String,
            required: [true, 'A tour must have a cover image']
        },
        images: [String],
        createdAt: {
            type: Date,
            default: Date.now(),
            select: false
        },
        startDates: [Date],
        secretTour: {
            type: Boolean,
            default: false
        },
        startLocation: {
            type: {
                type: String,
                enum: ['Point'],
                required: true
            },
            coordinates: {
                type: [Number],
                required: true
            },
            address: String,
            description: String,
        },
        // EMBEDDING COLLECTION OF DOCUMENTS
        locations: [
            {
                type: {
                    type: String,
                    enum: ['Point'],
                    required: true
                },
                coordinates: {
                    type: [Number],
                    required: true
                },
                address: String,
                description: String,
                day: {
                    type: Number,
                }
            }
        ],
        // REFERENCING USER DOCUMENTS
        guides: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'User'
            }
        ]
    },
    {
        toJSON: {virtuals: true},
        toObject: {virtuals: true}
    });

// Creates indexes for the specified fields. 1 means in desc order, -1 means in asc order
tourSchema.index({ price: 1, ratingsQuantity: -1 });

/**
 * @description virtual - Something that does not exist but has real effect, the field 'reviews' does not exist in the database
 * but the fetching of the field 'reviews' is a real effect/actio which occurs when we query a tour record. Basically a virtual function
 * sets an action to execute on record fetch that results in a field that seems real in the database but is not.
 */
tourSchema.virtual('reviews', {
    ref: 'Review',
    foreignField: 'tour',
    localField: '_id'
});

/**
 * @description document.save() trigger. save() basically either creates a single document or updates a single document if it already exists.
 */
tourSchema.pre('save', async function (next) {
    const guidesPromises = this.guides.map(async (id) => {
        await userModel.findById(id);
    });

    this.guides = await Promise.all(guidesPromises);

    next();
})

/**
 * @description .find() trigger to always populate guides references.
 */
tourSchema.pre(/^find/, function (next) {
    this.populate({
        path: 'guides',
        select: 'name email'
    }); // populates() queries the referenced documents by the guides array.

    next();
})

// Tour Collection Model (A class which enforces the rules of the schema)
export const Tour = mongoose.model('Tour', tourSchema);
