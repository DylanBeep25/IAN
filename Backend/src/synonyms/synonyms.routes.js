import { Router } from "express";
import { addSynonym, deleteSynonym, getSynonymById, getSynonyms, updateSynonym } from "./synonyms.controller.js";
import { hasRole, validateJwt } from "../../middlewares/validate.jwt.js";
import { validateObjectId } from "../../middlewares/validate.objectid.js";

const api = Router();

// Endpoints públicos (catálogo)
api.get('/synonyms', getSynonyms);
api.get('/searchSynonyms/:id', validateObjectId('id'), getSynonymById);

// Endpoints administrativos protegidos
api.post('/addSynonyms', [validateJwt, hasRole('ADMIN', 'FULL ADMIN')], addSynonym);
api.put('/updateSynonyms/:id', [validateJwt, hasRole('ADMIN', 'FULL ADMIN'), validateObjectId('id')], updateSynonym);
api.delete('/deleteSynonyms/:id', [validateJwt, hasRole('ADMIN', 'FULL ADMIN'), validateObjectId('id')], deleteSynonym);

export default api;
