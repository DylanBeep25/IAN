import { Router } from "express";
import { createTask, deleteTask, exportTasksToExcel, getTasks, getUserTemplates, getWeeklySummary, updateTask } from "./task.controller.js";
import { hasRole, isFullAdmin, validateJwt } from "../../middlewares/validate.jwt.js";
import { validateObjectId } from "../../middlewares/validate.objectid.js";

const api = Router();

api.use(validateJwt);

api.get('/tasks', hasRole('ADMIN', 'FULL ADMIN'), getTasks);
api.post('/createTask', hasRole('ADMIN', 'FULL ADMIN'), createTask);
api.put('/updateTask/:id', [hasRole('ADMIN', 'FULL ADMIN'), validateObjectId('id')], updateTask);
api.delete('/deleteTask/:id', [hasRole('ADMIN', 'FULL ADMIN'), validateObjectId('id')], deleteTask);

// Resumen semanal
api.get('/summary', isFullAdmin, getWeeklySummary);

// Plantillas
api.get('/templates', hasRole('ADMIN', 'FULL ADMIN'), getUserTemplates);

// Exportar a excel
api.get('/toExcel', hasRole('ADMIN', 'FULL ADMIN'), exportTasksToExcel);

export default api;
