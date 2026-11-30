import { Router } from 'express';
import { getConsumptionReport, trackResourceView } from './metrics.controller.js';
import { hasRole, validateJwt } from '../../middlewares/validate.jwt.js';
import { validateObjectId } from '../../middlewares/validate.objectid.js';
import { limiter, metricsTrackLimiter } from '../../middlewares/rate.limit.js';

const api = Router();

// Endpoint público ligero para contabilizar vistas/clics de gerentes sin sesión
api.post('/track/:type/:id', [metricsTrackLimiter, validateObjectId('id')], trackResourceView);

// Reporte administrativo protegido
api.get('/report', [limiter, validateJwt, hasRole('ADMIN', 'FULL ADMIN')], getConsumptionReport);

export default api;
