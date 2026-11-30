import { Router } from "express";
import { addDashboard, deleteDashboard, getDashboards, getDashboardById, updateDashboard, ianAgent } from "./dashboard.controller.js";
import { hasRole, validateJwt } from "../../middlewares/validate.jwt.js";
import { validateObjectId } from "../../middlewares/validate.objectid.js";
import { aiLimiter } from "../../middlewares/rate.limit.js";

const api = Router();

// Endpoints públicos (catálogo y asistente IA)
api.get('/getDashboards', getDashboards);
api.get('/searchDashboards/:id', validateObjectId('id'), getDashboardById);
api.post('/ianRecommendation', aiLimiter, ianAgent);

// Endpoints administrativos protegidos
api.post('/addDashboard', [validateJwt, hasRole('ADMIN', 'FULL ADMIN')], addDashboard);
api.put('/updateDashboard/:id', [validateJwt, hasRole('ADMIN', 'FULL ADMIN'), validateObjectId('id')], updateDashboard);
api.delete('/deleteDashboard/:id', [validateJwt, hasRole('ADMIN', 'FULL ADMIN'), validateObjectId('id')], deleteDashboard);

export default api;
