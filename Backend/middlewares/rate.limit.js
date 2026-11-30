import rateLimit from "express-rate-limit";

export const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        message: "Demasiadas solicitudes, espera 15 minutos antes de volver a intentarlo"
    }
});

export const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    skipSuccessfulRequests: true,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        message: "Demasiados intentos de inicio de sesión. Intenta nuevamente en 15 minutos."
    }
});

export const aiLimiter = rateLimit({
    windowMs: 10 * 60 * 1000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        message: "Has alcanzado el límite temporal de consultas al asistente IAN. Espera unos minutos antes de volver a intentarlo."
    }
});

export const metricsTrackLimiter = rateLimit({
    windowMs: 5 * 60 * 1000,
    max: 120,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        message: "Demasiados registros de actividad en poco tiempo."
    }
});
