export class APIFeatures {

    /**
     *
     * @param mongoDBModel Mongoose.Model instance of the Collection we will be working on.
     * @param reqQuery (res.locals.query || {...req.query}). {...req.query} is the query property of the req object parsed
     * and given to us by Express (Holds all the url params included by the user in the request). res.locals.query is a custom made
     * property by the middleware NOT the user and is used only if req.query is empty.
     */
    constructor(mongoDBModel, reqQuery) {
        this.mongoDBQuery = mongoDBModel.find(); // find() returns a Query object from the passed Model.
        this.reqQuery = reqQuery;
        this.reqQueryUnchanged = {...reqQuery};
    }

    /**
     * @description Generates the filter for the MongoDB Database Query by the given req.query or res.locals.query objects
     * and replaces keywords in the filter query string.
     *
     * @returns {APIFeatures} this
     */
    filter() {
        // Excluding fields from the url query filter
        const excludeFields = ['fields', 'sort', 'page', 'limit']
        excludeFields.forEach(el => delete this.reqQuery[el]);

        // Replacing MongoDB query keywords in the filter
        let queryFilterString = JSON.stringify(this.reqQuery);
        queryFilterString = queryFilterString.replaceAll('"gte"', '"$gte"'); // gte - Greater Than or Equal
        queryFilterString = queryFilterString.replaceAll('"gt"', '"$gt"'); // gt - Greater Than
        queryFilterString = queryFilterString.replaceAll('"lte"', '"$lte"'); // lte - Less Than or Equal
        queryFilterString = queryFilterString.replaceAll('"lt"', '"$lt"'); // lt - Less Than
        this.queryFilter = JSON.parse(queryFilterString);

        this.mongoDBQuery = this.mongoDBQuery.find(this.queryFilter);

        return this;
    }

    /**
     * @description Processes the 'fields' URL param from the query object and applies it to the query SELECT clause. If 'fields' URL
     * param is not specified, default value is used.
     *
     * @returns {APIFeatures} this
     */
    selectFields(){
        // Selecting fields to query
        if (this.reqQueryUnchanged.fields) { // User fields
            const fields = this.reqQueryUnchanged.fields.replaceAll(',', ' ');
            this.mongoDBQuery = this.mongoDBQuery.select(fields);
        } else { // Default fields
            this.mongoDBQuery = this.mongoDBQuery.select('-__v'); // Basically returns every field without the __v
        }

        return this;
    }

    /**
     * @description Processes the 'sort' URL param from the query object and applies it to the query SORT clause. If 'sort' URL
     * param is not specified, default value is used.
     *
     * @returns {APIFeatures} this
     */
    sort() {
        // Applying sorting
        if (this.reqQueryUnchanged.sort) { // User sort
            this.mongoDBQuery = this.mongoDBQuery.sort(this.reqQueryUnchanged.sort.replaceAll(',', ' '));
        } else { // Default sort
            this.mongoDBQuery = this.mongoDBQuery.sort('-createdAt');
        }

        return this;
    }

    /**
     * @description Processes the 'page' and 'limit' URL params from the query object and applies it to the query LIMIT and OFFSET clauses. If URL
     * params are not specified, default values are used.
     *
     * @returns {APIFeatures} this
     */
    limit() {

        // Limiting query results
        if (this.reqQueryUnchanged.page) { // User offset
            this.mongoDBQuery = this.mongoDBQuery.skip(this.reqQueryUnchanged.page * 1);
        } else { // Default offset (NONE)
            this.mongoDBQuery = this.mongoDBQuery.skip(0);
        }

        if (this.reqQueryUnchanged.limit) { // User limit
            this.mongoDBQuery = this.mongoDBQuery.limit(this.reqQueryUnchanged.limit * 1);
        } else { // Default limit
            this.mongoDBQuery = this.mongoDBQuery.limit(1000);
        }

        return this;
    }
}