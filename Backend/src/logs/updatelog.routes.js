import { Router } from 'express';
import { getUpdateLogs } from './updatelog.controller.js';
import { hasRole, validateJwt } from '../../middlewares/validate.jwt.js';

const api = Router();

api.get('/updates', [validateJwt, hasRole('ADMIN', 'FULL ADMIN')], getUpdateLogs);

export default api;
