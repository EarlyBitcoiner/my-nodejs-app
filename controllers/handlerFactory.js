// LOCAL MODULES
import {attachCatchBlockToAsyncFunc} from "../utils/attachCatchBlockToAsyncFunc.js";
import {AppError} from "../utils/appError.js";
import {APIFeatures} from "../utils/apiFeatures.js";
import chalk from "chalk";

/**
 * @description Factory function - Creates function for deleting one document from the passed model.
 *
 * @param {mongoose.Schema} Model The MongoDB Schema model of the collection for we want an deleteOne function created.
 * @returns {function}
 */
export const deleteOne = (Model) => {
    return attachCatchBlockToAsyncFunc(async (req, res, next) => {
        const doc = await Model.findByIdAndDelete(req.params.id);

        if (!doc) {
            return next(new AppError('No document found with that ID', 404));
        }

        res.status(200).json({
            status: 'success', message: 'Document deleted successfully'
        });
    })
};

/**
 * @description Factory function - Creates function for updating one document from the passed model.
 *
 * @param {mongoose.Schema} Model The MongoDB Schema model of the collection for we want function created.
 * @returns {function}
 */
export const updateOne = (Model) => {
    return attachCatchBlockToAsyncFunc(async (req, res, next) => {
        const doc = await Model.findByIdAndUpdate(req.params.id, req.body, {
            new: true,
            runValidators: true,
        });

        if (!doc) {
            return next(new AppError('No document found with that ID', 404));
        }

        res.status(200).json({
            status: 'success', data: doc, message: 'Document updated successfully'
        });
    })
}

/**
 * @description Factory function - Creates function for creating one document from the passed model.
 *
 * @param {mongoose.Schema} Model The MongoDB Schema model of the collection for we want function created.
 * @returns {function}
 */
export const createOne = (Model) => {
    return attachCatchBlockToAsyncFunc(async (req, res, next) => {
        const body = res.locals.body || {...req.body};

        console.log(chalk.cyan('createOne body:'));
        console.log(body);
        const newDoc = await Model.create(body);

        res.status(201).json({
            status: 'success', data: newDoc, message: 'Doc created successfully'
        });
    });
}

/**
 * @description Factory function - Creates function for fetching one document from the passed model.
 *
 * @param {mongoose.Schema} Model The MongoDB Schema model of the collection for we want function created.
 * @param {object} populateOptions
 * @returns {function}
 */
export const getOne = (Model, populateOptions) => {
    return attachCatchBlockToAsyncFunc(async (req, res, next) => {
        //console.log(req.params);
        //console.log(res.locals.params);
        let query = Model.findById(req.params.id);

        if (populateOptions) {
            query = query.populate(populateOptions);
        }
        const doc = await query;

        if (!doc) {
            return next(new AppError('No document found with that ID', 404));
        }

        res.status(200).json({
            status: 'success', data: doc, message: 'Here is the document.'
        });
    })
}

/**
 * @description Factory function - Creates function for fetching documents from the passed model.
 *
 * @param {mongoose.Schema} Model The MongoDB Schema model of the collection for we want function created.
 * @param {object} populateOptions
 * @returns {function}
 */
export const getAll = (Model, populateOptions) => {
    return attachCatchBlockToAsyncFunc(async (req, res, next) => {
        let options = {};

        if (req.params.tourId) {
            options.tour = req.params.tourId;
        }
        //console.log(chalk.red(JSON.stringify(options)));
        //console.log(chalk.yellow(JSON.stringify(res.locals.query)));
        //console.log(chalk.blue(JSON.stringify({...req.query})));

        // The URL query is our MongoDB Query
        let features = new APIFeatures(Model.find(options), res.locals.query || {...req.query}).filter().sort().limit().selectFields();

        // Execute the query
        //const docsClone = await Model.find();
        //console.log(chalk.green(JSON.stringify(docsClone.length)));
        const docs = await features.mongoDBQuery;

        res.status(200).json({
            status: 'success',
            results: docs.length,
            data: docs
        });
    });
}