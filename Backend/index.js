import { config } from "dotenv";
import mongoose from "mongoose";
import { initServer } from "./configs/app.js";
import { connect } from "./configs/mongo.js";

config();

const start = async () => {
    try {
        await connect();
        const server = initServer();

        const shutdown = async (signal) => {
            console.log(`Señal ${signal} recibida. Cerrando servidor de forma ordenada...`);
            server.close(async () => {
                try {
                    await mongoose.connection.close();
                    console.log('Conexión a MongoDB cerrada correctamente.');
                    process.exit(0);
                } catch (err) {
                    console.error('Error cerrando conexión a MongoDB:', err);
                    process.exit(1);
                }
            });

            setTimeout(() => {
                console.error('Tiempo límite de cierre alcanzado. Forzando salida.');
                process.exit(1);
            }, 9000).unref();
        };

        process.on('SIGTERM', () => shutdown('SIGTERM'));
        process.on('SIGINT', () => shutdown('SIGINT'));
    } catch (error) {
        console.error('Error crítico al iniciar el servidor:', error.message);
        process.exit(1);
    }
};

start();
