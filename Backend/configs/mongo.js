import mongoose from "mongoose";

export const connect = async () => {
    mongoose.set('sanitizeFilter', true);

    mongoose.connection.on('error', (err) => console.error('MongoDB | Error en la conexión:', err.message));
    mongoose.connection.on('connecting', () => console.log('MongoDB | Intentando conectar...'));
    mongoose.connection.on('connected', () => console.log('MongoDB | Conectado exitosamente'));
    mongoose.connection.on('open', () => console.log('MongoDB | Conexión abierta'));
    mongoose.connection.on('reconnected', () => console.log('MongoDB | Reconectado'));
    mongoose.connection.on('disconnected', () => console.warn('MongoDB | Desconectado'));

    const dbUri = process.env.URI_MONGO ||
        (process.env.DB_HOST
            ? `${process.env.DB_SERVICE || 'mongodb'}://${process.env.DB_HOST}:${process.env.DB_PORT || 27017}/${process.env.DB_NAME || 'IAN_DB'}`
            : null);

    if (!dbUri) {
        throw new Error('No se encontró URI_MONGO ni configuración de base de datos en las variables de entorno');
    }

    await mongoose.connect(dbUri, {
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 5000
    });
};
