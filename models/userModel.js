// NPM MODULES
import mongoose from 'mongoose';
import validator from 'validator';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

// USER COLLECTION SCHEMA
const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'A User must have a name']
    },
    email: {
        type: String,
        required: [true, 'A User must have a email'],
        unique: true,
        validate: [validator.isEmail, 'A User must have a valid email']
    },
    photo: {
        type: String
    },
    role: {
        type: String,
        enum: {
            values: ['user', 'guide', 'lead-guide', 'admin'],
            message: 'Role "{VALUE}" is not supported. Please choose from: user, guide, lead-guide, admin.'
        },
        default: 'user'
    },
    password: {
        type: String,
        required: [true, 'A User must have a password'],
        minlength: [8, 'A User password must have at least 8 characters'],
        select: false
    },
    passwordChangedAt: Date,
    passwordResetToken: String,
    passwordResetExpires: Date,
    active: {
        type: Boolean,
        default: true,
        select: false
    },
    createdAt: {
        type: Date,
        default: Date.now(),
        select: false
    }
});

// USER SCHEMA TRIGGERS

/**
 * @description Trigger which executes before find query request and adds a filter to exclude all NOT active users.
 */
userSchema.pre(/^find/, function (next) {
    this.find({ active: { $ne: false } }); // $ne - $not equal - !=
    next();
})

/**
 * @description Update/Create trigger which encrypts the created/updated password of the user into the database
 */
userSchema.pre('save', async function (next)  {
    // If password is not modified then break and continue with other triggers - next()
    if (!this.isModified('password'))
        return next();

    // Hash the password so it is safe
    this.password = await bcrypt.hash(this.password, 12);
    this.passwordChangedAt = Date.now() - 1000;
    //console.log(`Password changed at: ${this.passwordChangedAt}`);
    next(); // call the next trigger
});

// USER SCHEMA METHODS

/**
 * @description Built-in password available in every User record that compares a 'candidatePassword'
 * to the actual encrypted password in the record.
 *
 * @param candidatePassword
 * @returns {Promise<boolean>}
 */
userSchema.methods.correctPassword = async function (candidatePassword) {
    // Hash the candidatePassword and compares the hashes
    return await bcrypt.compare(candidatePassword, this.password);
}

/**
 * @description Compares the DateTime of the JWT issuance with the DateTime of the last password update.
 *
 * @param JWTTimestamp The time in milliseconds when the JWT was created
 * @returns {boolean} False - JWT is issued after the last password update. True - JWT is issued before the last password update.
 */
userSchema.methods.changedPasswordAfter = function (JWTTimestamp) {
    if (this.passwordChangedAt) {
        const changedTimestamp = parseInt(this.passwordChangedAt.getTime() / 1000, 10); // Divide by 1000 to get the seconds from the milliseconds
        //console.log(`JWT timestamp: ${JWTTimestamp} - ${new Date(JWTTimestamp * 1000)} , Password timestamp: ${changedTimestamp} - ${this.passwordChangedAt}`);
        return JWTTimestamp < changedTimestamp;
    }
    // False means not changed
    return false;
}

/**
 * @description Creates password reset token for the user.
 *
 * @returns {string} the reset token
 */
userSchema.methods.createPasswordResetToken = function () {
    // create the token - basically 32 random bytes transformed to string in hexadecimal format.
    const resetToken = crypto.randomBytes(32).toString('hex');
// TODO : remind yourself how hashing works and why is used in this context
    // Hash token and set the user record field
    this.passwordResetToken = crypto.createHash('sha256').update(resetToken).digest('hex');

    console.log(`RESET TOKEN: ${resetToken} , Password Reset Token(RESET TOKEN BUT HASHED): ${this.passwordResetToken}`);

    // Make the reset token valid for 10 minutes - transform the date.now() into milliseconds + 10 minutes
    this.passwordResetExpires = Date.now() + 10 * 60 * 1000;

    return resetToken;
}

// User Collection Model (A class which enforces the rules of the schema)
export const User = mongoose.model('User', userSchema);
