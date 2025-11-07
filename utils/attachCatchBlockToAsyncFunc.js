/**
 * @description Error Catch Handler. Function to wrap a promise with
 * a catch block which executes the global error handler middleware on exception.
 *
 * @param lambda the async function (promise) to which a catch block should be attached.
 * @returns {(function(*, *, *): void)|*} the promise attached with a catch block wrapped in a function.
 */
export function attachCatchBlockToAsyncFunc(lambda) {
    return (req, res, next) => {
        lambda(req, res, next).catch( err => next(err) );
    }
}