import { Router } from "express";
import { addRawData, deleteRawData, getRawData, getRawDataById, updateRawData } from "./rawdata.controller.js";
import { hasRole, validateJwt } from "../../middlewares/validate.jwt.js";
import { validateObjectId } from "../../middlewares/validate.objectid.js";

const api = Router();

// Endpoints públicos (catálogo)
api.get('/rawdata', getRawData);
api.get('/searchRawData/:id', validateObjectId('id'), getRawDataById);

// Endpoints administrativos protegidos
api.post('/addRawData', [validateJwt, hasRole('ADMIN', 'FULL ADMIN')], addRawData);
api.put('/updateRawData/:id', [validateJwt, hasRole('ADMIN', 'FULL ADMIN'), validateObjectId('id')], updateRawData);
api.delete('/deleteRawData/:id', [validateJwt, hasRole('ADMIN', 'FULL ADMIN'), validateObjectId('id')], deleteRawData);

export default api;
