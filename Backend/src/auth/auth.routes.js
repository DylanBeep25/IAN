import { Router } from "express";
import { login } from "./auth.controller.js";
import { loginLimiter } from "../../middlewares/rate.limit.js";

const api = Router();

api.post('/login', loginLimiter, login);

export default api;
