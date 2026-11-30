import express from "express";
import morgan from "morgan";
import helmet from "helmet";
import cors from "cors";
import http from "http";
import mongoose from "mongoose";

import { limiter } from "../middlewares/rate.limit.js";

import dashboardRoutes from '../src/dashboards/dashboard.routes.js';
import synonymsRoutes from '../src/synonyms/synonyms.routes.js';
import rawdataRoutes from '../src/raw_data/rawdata.routes.js';
import userRoutes from '../src/User/user.routes.js';
import authRoutes from '../src/auth/auth.routes.js';
import taskRoutes from "../src/Tasks/task.routes.js";
import metricsRoutes from '../src/metrics/metrics.routes.js';
import updateLogRoutes from '../src/logs/updatelog.routes.js';

const getAllowedOrigins = () => {
    const rawOrigins = process.env.CORS_ORIGINS;
    if (rawOrigins && rawOrigins.trim()) {
        return rawOrigins
            .split(',')
            .map((origin) => origin.trim())
            .filter(Boolean);
    }

    if (process.env.NODE_ENV !== 'production') {
        return ['http://localhost:5173', 'http://localhost:5174'];
    }

    return [];
};

const configs = (app) => {
    const allowedOrigins = getAllowedOrigins();

    app.set('trust proxy', 1);
    app.disable('x-powered-by');

    app.use(helmet({
        crossOriginResourcePolicy: { policy: "cross-origin" }
    }));

    app.use(cors({
        origin: (origin, callback) => {
            // Permitir peticiones sin cabecera Origin (ej. healthchecks o llamadas server-to-server)
            if (!origin) return callback(null, true);
            if (allowedOrigins.includes(origin)) return callback(null, true);
            return callback(new Error('Origen no permitido por política CORS'));
        },
        credentials: true
    }));

    app.use(express.json({ limit: '100kb' }));
    app.use(express.urlencoded({ extended: false, limit: '100kb' }));
    app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
};

const routes = (app) => {
    // Healthcheck para Cloud Run (sin rate limit)
    app.get('/health', (req, res) => {
        const dbConnected = mongoose.connection.readyState === 1;
        if (!dbConnected) {
            return res.status(503).json({ status: 'error', db: 'disconnected' });
        }
        return res.status(200).json({ status: 'ok', db: 'connected' });
    });

    // Tracking ligero tiene su propio rate limiter para no consumir cuota general bajo NAT corporativo
    app.use('/api/metrics', metricsRoutes);

    app.use(limiter);

    app.use('/api/logs', updateLogRoutes);
    app.use(dashboardRoutes);
    app.use(synonymsRoutes);
    app.use(rawdataRoutes);
    app.use('/auth', authRoutes);
    app.use('/user', userRoutes);
    app.use('/user', taskRoutes);

    app.use((req, res) => {
        return res.status(404).json({ message: 'Ruta no encontrada' });
    });

    app.use((err, req, res, next) => {
        if (err?.message === 'Origen no permitido por política CORS') {
            return res.status(403).json({ message: 'Origen no permitido' });
        }
        if (err?.type === 'entity.too.large') {
            return res.status(413).json({ message: 'El tamaño de la solicitud excede el límite permitido' });
        }
        console.error('Error no controlado:', err);
        return res.status(500).json({ message: 'Error interno del servidor' });
    });
};

export const createApp = () => {
    const app = express();
    configs(app);
    routes(app);
    return app;
};

export const initServer = () => {
    const app = createApp();
    const server = http.createServer(app);
    const port = Number(process.env.PORT) || 3200;

    server.listen(port, '0.0.0.0', () => {
        console.log(`Server running on port: ${port}`);
    });

    return server;
};
