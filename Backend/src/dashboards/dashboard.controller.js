// src/dashboards/dashboard.controller.js
import { consultarGeminiEnServidor } from '../../utils/geminiClient.js';
import { buildLightweightCatalog, formatChatHistoryForGemini } from '../../utils/contextBuilder.js';
import { isValidHttpUrl } from '../../utils/url.validator.js';
import { detectChangedFields, recordUpdateLog } from '../../utils/auditLogger.js';
import Dashboard from './dashboard.model.js';
import Synonyms from '../synonyms/synonyms.model.js';
import RawData from '../raw_data/rawdata.model.js';

const MAX_PROMPT_LENGTH = 500;

const sanitizeStringArray = (arr) => {
    if (!Array.isArray(arr)) return undefined;
    return arr
        .filter((item) => typeof item === 'string' && item.trim() !== '')
        .map((item) => item.trim());
};

const sanitizeKpis = (kpis) => {
    if (!Array.isArray(kpis)) return undefined;
    return kpis
        .filter((kpi) => kpi && typeof kpi === 'object' && typeof kpi.name === 'string' && kpi.name.trim() !== '')
        .map((kpi) => ({
            name: kpi.name.trim(),
            definition: typeof kpi.definition === 'string' ? kpi.definition.trim() : ''
        }));
};

const buildDashboardWhitelist = (body = {}) => {
    const allowed = {};
    const stringFields = [
        'codigo',
        'nombre',
        'pais',
        'area',
        'descripcion',
        'url',
        'responsable',
        'frecuencia',
        'resumenIA',
        'destino',
        'actualizacion'
    ];

    for (const field of stringFields) {
        if (body[field] !== undefined) {
            if (typeof body[field] !== 'string') {
                return { error: `El campo '${field}' debe ser una cadena de texto` };
            }
            allowed[field] = body[field].trim();
        }
    }

    const arrayFields = ['preguntas', 'cuandoUsar', 'cuandoNoUsar', 'keywords'];
    for (const field of arrayFields) {
        if (body[field] !== undefined) {
            if (!Array.isArray(body[field])) {
                return { error: `El campo '${field}' debe ser una lista de textos` };
            }
            allowed[field] = sanitizeStringArray(body[field]);
        }
    }

    if (body.kpis !== undefined) {
        if (!Array.isArray(body.kpis)) {
            return { error: "El campo 'kpis' debe ser una lista válida" };
        }
        allowed.kpis = sanitizeKpis(body.kpis);
    }

    return { data: allowed };
};

// ==========================================
// 1. OBTENER TODOS (Listar)
// ==========================================
export const getDashboards = async (req, res) => {
    try {
        const dashboards = await Dashboard.find().lean();

        return res.status(200).json({
            message: "Tableros obtenidos exitosamente",
            data: dashboards
        });
    } catch (error) {
        console.error("Error al obtener tableros desde MongoDB: ", error);
        return res.status(500).json({ message: "Error interno del servidor" });
    }
};

// ==========================================
// 2. OBTENER POR ID (Buscar uno específico)
// ==========================================
export const getDashboardById = async (req, res) => {
    try {
        const { id } = req.params;
        const dashboard = await Dashboard.findById(id).lean();

        if (!dashboard) {
            return res.status(404).json({ message: "Tablero no encontrado" });
        }

        return res.status(200).json({
            message: "Tablero obtenido exitosamente",
            data: dashboard
        });
    } catch (error) {
        console.error("Error al buscar tablero por ID: ", error);
        return res.status(500).json({ message: "Error al buscar el tablero." });
    }
};

// ==========================================
// 3. AGREGAR (Crear)
// ==========================================
export const addDashboard = async (req, res) => {
    try {
        const { data, error } = buildDashboardWhitelist(req.body);
        if (error) {
            return res.status(400).json({ message: error });
        }

        if (!data.codigo || !data.nombre || !data.url) {
            return res.status(400).json({
                message: "Los campos 'codigo', 'nombre' y 'url' son obligatorios"
            });
        }

        if (!isValidHttpUrl(data.url)) {
            return res.status(400).json({
                message: "La URL del tablero debe comenzar estrictamente con https:// o http://"
            });
        }

        const nuevoDashboard = await Dashboard.create(data);

        await recordUpdateLog({
            resourceType: 'DASHBOARD',
            resourceId: nuevoDashboard._id,
            resourceName: nuevoDashboard.nombre,
            action: 'CREATE',
            changedFields: Object.keys(data),
            updatedBy: req.user?.uid
        });

        return res.status(201).json({
            message: "Tablero creado exitosamente",
            data: nuevoDashboard
        });
    } catch (error) {
        console.error("Error al crear tablero: ", error);
        if (error.code === 11000) {
            return res.status(400).json({ message: "Ya existe un tablero con ese código" });
        }
        return res.status(500).json({ message: "Error al crear el tablero" });
    }
};

// ==========================================
// 4. EDITAR (Actualizar)
// ==========================================
export const updateDashboard = async (req, res) => {
    try {
        const { id } = req.params;
        const { data, error } = buildDashboardWhitelist(req.body);

        if (error) {
            return res.status(400).json({ message: error });
        }

        if (Object.keys(data).length === 0) {
            return res.status(400).json({ message: "No se proporcionaron campos válidos para actualizar" });
        }

        if (data.url !== undefined && !isValidHttpUrl(data.url)) {
            return res.status(400).json({
                message: "La URL del tablero debe comenzar estrictamente con https:// o http://"
            });
        }

        const existingDashboard = await Dashboard.findById(id).lean();
        if (!existingDashboard) {
            return res.status(404).json({ message: "Tablero no encontrado para actualizar" });
        }

        const changedFields = detectChangedFields(existingDashboard, data);

        const dashboardActualizado = await Dashboard.findByIdAndUpdate(
            id,
            { $set: data },
            { new: true, runValidators: true }
        );

        await recordUpdateLog({
            resourceType: 'DASHBOARD',
            resourceId: dashboardActualizado._id,
            resourceName: dashboardActualizado.nombre,
            action: 'UPDATE',
            changedFields,
            updatedBy: req.user?.uid
        });

        return res.status(200).json({
            message: "Tablero actualizado exitosamente",
            data: dashboardActualizado
        });
    } catch (error) {
        console.error("Error al actualizar tablero: ", error);
        if (error.code === 11000) {
            return res.status(400).json({ message: "El código que intentas asignar ya está siendo utilizado por otro tablero" });
        }
        return res.status(500).json({ message: "Error al actualizar el tablero" });
    }
};

// ==========================================
// 5. ELIMINAR (Borrar)
// ==========================================
export const deleteDashboard = async (req, res) => {
    try {
        const { id } = req.params;

        const dashboardEliminado = await Dashboard.findByIdAndDelete(id);

        if (!dashboardEliminado) {
            return res.status(404).json({ message: "Tablero no encontrado para eliminar" });
        }

        await recordUpdateLog({
            resourceType: 'DASHBOARD',
            resourceId: dashboardEliminado._id,
            resourceName: dashboardEliminado.nombre,
            action: 'DELETE',
            changedFields: [],
            updatedBy: req.user?.uid
        });

        return res.status(200).json({
            message: "Tablero eliminado exitosamente",
            data: dashboardEliminado
        });
    } catch (error) {
        console.error("Error al eliminar tablero: ", error);
        return res.status(500).json({ message: "Error interno al intentar eliminar el tablero" });
    }
};

// ==========================================
// 6. ENDPOINT DE RECOMENDACIÓN CON IA
// ==========================================
export const ianAgent = async (req, res) => {
    try {
        const { prompt, chatHistory } = req.body || {};

        if (typeof prompt !== 'string' || !prompt.trim()) {
            return res.status(400).json({ message: "El prompt es requerido y debe ser texto válido" });
        }

        const cleanPrompt = prompt.trim();
        if (cleanPrompt.length > MAX_PROMPT_LENGTH) {
            return res.status(400).json({
                message: `La consulta no puede exceder los ${MAX_PROMPT_LENGTH} caracteres`
            });
        }

        const [dbTableros, dbSynonyms, dbRawData] = await Promise.all([
            Dashboard.find().lean(),
            Synonyms.find().lean(),
            RawData.find().lean()
        ]);

        const catalogoLigero = buildLightweightCatalog(dbTableros, dbRawData);
        const historialFormateado = formatChatHistoryForGemini(chatHistory || []);

        let iaDecision;
        try {
            iaDecision = await consultarGeminiEnServidor(
                cleanPrompt,
                historialFormateado,
                catalogoLigero,
                dbSynonyms
            );
        } catch (geminiError) {
            console.error("Error crítico en Gemini:", geminiError.message);
            return res.status(503).json({
                respuesta: "En este momento estoy experimentando problemas de conexión con mis servidores cognitivos. Por favor intenta en unos segundos.",
                recomendaciones: []
            });
        }

        const validCatalogIds = new Set(catalogoLigero.map((item) => item.id_referencia));
        const idsSeleccionadosRaw = Array.isArray(iaDecision?.ids_seleccionados)
            ? iaDecision.ids_seleccionados
            : [];
        const idsFiltrados = [
            ...new Set(
                idsSeleccionadosRaw.filter((id) => typeof id === 'string' && validCatalogIds.has(id))
            )
        ];

        const recomendacionesReales = [];
        idsFiltrados.forEach((id) => {
            let recurso = dbTableros.find((t) => t.codigo === id || t._id.toString() === id);

            if (!recurso) {
                recurso = dbRawData.find((r) => r._id.toString() === id);
            }

            if (recurso) {
                recomendacionesReales.push(recurso);
            }
        });

        const respuestaAgente = typeof iaDecision?.respuesta_agente === 'string'
            ? iaDecision.respuesta_agente
            : 'No logré generar una respuesta en este momento.';

        // Nunca exponemos analisis_interno al frontend
        return res.status(200).json({
            respuesta: respuestaAgente,
            recomendaciones: recomendacionesReales
        });
    } catch (error) {
        console.error("Error crítico en el controlador del agente:", error);
        return res.status(500).json({ message: "Error interno al procesar la solicitud." });
    }
};
