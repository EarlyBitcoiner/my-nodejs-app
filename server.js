// --- UNHANDLED REJECTION HANDLER ---
// Хваща асинхронни бъгове (напр. провален Promise без .catch)
process.on('unhandledRejection', (err) => {
    console.log(`UNHANDLED REJECTION! ${err.name}: ${err.message}`);
    process.exit(1);
});

// --- UNCAUGHT EXCEPTION HANDLER ---
// Слага се НАЙ-ОТГОРЕ. Хваща синхронни бъгове (напр. user.name при user=undefined)
process.on('uncaughtException', (err) => {
    console.log(`UNCAUGHT EXCEPTION! ${err.name}: ${err.message}`);
    console.error(err.stack);
    // Убиваме процеса веднага.
    // Не се опитваме да правим server.close(), защото състоянието на основния покот е компрометирано, опита да обработим вече
    // получените заявки след грешка би могло да доведе до много различни проблеми.
    process.exit(1);
});

// NPM MODULES
import dotenv from 'dotenv';
import mongoose from 'mongoose'; // MongoDB framework

const startServer = async () => {

    // !!!IMPORTANT!!! - always keep this line above the LOCAL MODULES imports because they depend on the environment configuration this line does.
    dotenv.config({path: './config.env'}); // Read the variables from the config file and write them into the running process

    // LOCAL MODULES
    console.log('--- IMPORTING APP MODULE ---');
    const {app} = await import('./app.js');

    // MongoDB Connection
    mongoose.connect(process.env.DATABASE_LOCAL).then((connection) => {
        console.log('MongoDB connection successful!');
    }).catch((err) => {
        console.log('--- DATABASE CONNECTION FAILED ---');
        console.log(err);
        process.exit(1);
    });

    // START SERVER
    const server = app.listen(process.env.PORT, () => {
        console.log(`SERVER IS RUNNING ON PORT <--> ${process.env.PORT}`);
    });

    // --- UNHANDLED REJECTION HANDLER ---
    // Хваща асинхронни бъгове (напр. провален Promise без .catch)
    // Тук заместваме handler-а от по-отгоре на unhandledRejection, защото ни трябва логика за затваряне на сървъра след като е създаден.
    process.on('unhandledRejection', (err) => {
        console.log(`UNHANDLED REJECTION! ${err.name}: ${err.message}`);
        // Let the server finish all requests and then exit the process
        // Тук правим грациозно спиране, защото е безопасно. Unhandled rejection означава че изолиран от останалите поток и най-важно
        // изолиран от основния се е провалил и никой не го е catch-нал. Основната програма (event loop-ът) все още е в стабилно състояние.
        // Затова ние можем да ѝ се доверим да изпълни server.close() коректно.
        server.close(() => { // close() function tells the server "Stop receiving request and finish all currently received, then shut down"
            process.exit(1);
        });
    });
}

startServer();