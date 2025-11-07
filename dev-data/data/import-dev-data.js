// CORE MODULES
import fs from 'fs';

// NPM MODULES
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import chalk from 'chalk';

dotenv.config({path: './../../config.env'});

// LOCAL MODULES
import { Tour as tourModel } from './../../models/tourModel.js';
import { User as userModel } from './../../models/userModel.js';
import { Review as reviewModel } from './../../models/reviewModel.js';

mongoose.connect(process.env.DATABASE_LOCAL).then((connection) => {
});

// READ JSON FILE
const reviews = JSON.parse(fs.readFileSync('./reviews.json', 'utf-8'));
const users = JSON.parse(fs.readFileSync('./users.json', 'utf-8'));
const tours = JSON.parse(fs.readFileSync('./tours.json', 'utf-8'));

// IMPORT DATA INTO DB
const importData= async () => {
    try{
        await reviewModel.create(reviews);
        await userModel.create(users);
        await tourModel.create(tours);
        console.log(chalk.red('Data Imported'));
    } catch (e) {
        console.log(e);
    }
    process.exit();
}

// DELETE ALL DATA FROM COLLECTION
const deleteData = async () => {
    try {
        await reviewModel.deleteMany();
        await userModel.deleteMany();
        await tourModel.deleteMany();
        console.log(chalk.red('Data Deleted'));
    } catch (e) {
        console.log(e);
    }
    process.exit();
}

if (process.argv[2] === '--import') { // node {fileName.js} --import
    importData();
} else if(process.argv[2] === '--delete') { // node {fileName.js} --delete
    deleteData();
}