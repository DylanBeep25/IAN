// rawdata.controller.js
import RawData from '../raw_data/rawdata.model.js';
import { sanitizeRawDataNodes, validateRawDataNodes } from '../../utils/url.validator.js';
import { detectChangedFields, recordUpdateLog } from '../../utils/auditLogger.js';

const buildRawDataWhitelist = (body = {}) => {
    const allowed = {};

    if (body.nombreCarpeta !== undefined) {
        if (typeof body.nombreCarpeta !== 'string' || !body.nombreCarpeta.trim()) {
            return { error: "El campo 'nombreCarpeta' debe ser un texto válido" };
        }
        allowed.nombreCarpeta = body.nombreCarpeta.trim();
    }

    if (body.descripcion !== undefined) {
        if (typeof body.descripcion !== 'string') {
            return { error: "El campo 'descripcion' debe ser una cadena de texto" };
        }
        allowed.descripcion = body.descripcion.trim();
    }

    if (body.resumenIA !== undefined) {
        if (typeof body.resumenIA !== 'string') {
            return { error: "El campo 'resumenIA' debe ser una cadena de texto" };
        }
        allowed.resumenIA = body.resumenIA.trim();
    }

    if (body.contenido !== undefined) {
        if (!validateRawDataNodes(body.contenido)) {
            return {
                error: "La estructura de 'contenido' es inválida o contiene URLs que no comienzan con https:// o http://"
            };
        }
        allowed.contenido = sanitizeRawDataNodes(body.contenido);
    }

    return { data: allowed };
};

// ==========================================
// 1. OBTENER TODOS
// ==========================================
export const getRawData = async (req, res) => {
    try {
        const rawData = await RawData.find().sort({ createdAt: -1 }).lean();

        return res.status(200).json({
            message: "Estructuras de raw data obtenidas exitosamente",
            data: rawData
        });
    } catch (error) {
        console.error("Error al obtener raw data desde MongoDB: ", error);
        return res.status(500).json({
            message: "Error interno del servidor"
        });
    }
};

// ==========================================
// 2. OBTENER POR ID
// ==========================================
export const getRawDataById = async (req, res) => {
    try {
        const { id } = req.params;
        const rawData = await RawData.findById(id).lean();

        if (!rawData) {
            return res.status(404).json({ message: "Registro no encontrado" });
        }

        return res.status(200).json({
            message: "Registro obtenido exitosamente",
            data: rawData
        });
    } catch (error) {
        console.error("Error al buscar por ID: ", error);
        return res.status(500).json({ message: "Error al buscar el registro" });
    }
};

// ==========================================
// 3. AGREGAR (Crear una nueva carpeta raíz)
// ==========================================
export const addRawData = async (req, res) => {
    try {
        const { data, error } = buildRawDataWhitelist(req.body);
        if (error) {
            return res.status(400).json({ message: error });
        }

        if (!data.nombreCarpeta) {
            return res.status(400).json({ message: "El campo 'nombreCarpeta' es obligatorio" });
        }

        const nuevoRegistro = await RawData.create({
            nombreCarpeta: data.nombreCarpeta,
            descripcion: data.descripcion || '',
            resumenIA: data.resumenIA || '',
            contenido: data.contenido || []
        });

        await recordUpdateLog({
            resourceType: 'RAW_DATA',
            resourceId: nuevoRegistro._id,
            resourceName: nuevoRegistro.nombreCarpeta,
            action: 'CREATE',
            changedFields: Object.keys(data),
            updatedBy: req.user?.uid
        });

        return res.status(201).json({
            message: "Carpeta raíz creada exitosamente",
            data: nuevoRegistro
        });
    } catch (error) {
        console.error("Error al crear registro: ", error);
        if (error.code === 11000) {
            return res.status(400).json({ message: "Ya existe una carpeta raíz con ese nombre" });
        }
        return res.status(500).json({ message: "Error al crear el registro" });
    }
};

// ==========================================
// 4. EDITAR (Actualizar el árbol)
// ==========================================
export const updateRawData = async (req, res) => {
    try {
        const { id } = req.params;
        const { data, error } = buildRawDataWhitelist(req.body);

        if (error) {
            return res.status(400).json({ message: error });
        }

        if (Object.keys(data).length === 0) {
            return res.status(400).json({ message: "No se proporcionaron campos válidos para actualizar" });
        }

        const existingRecord = await RawData.findById(id).lean();
        if (!existingRecord) {
            return res.status(404).json({ message: "Registro no encontrado para actualizar" });
        }

        const changedFields = detectChangedFields(existingRecord, data);

        const registroActualizado = await RawData.findByIdAndUpdate(
            id,
            { $set: data },
            { new: true, runValidators: true }
        );

        await recordUpdateLog({
            resourceType: 'RAW_DATA',
            resourceId: registroActualizado._id,
            resourceName: registroActualizado.nombreCarpeta,
            action: 'UPDATE',
            changedFields,
            updatedBy: req.user?.uid
        });

        return res.status(200).json({
            message: "Estructura de archivos actualizada exitosamente",
            data: registroActualizado
        });
    } catch (error) {
        console.error("Error al actualizar: ", error);
        if (error.code === 11000) {
            return res.status(400).json({ message: "El nombre de la carpeta que intentas poner ya está en uso" });
        }
        return res.status(500).json({ message: "Error al actualizar el registro" });
    }
};

// ==========================================
// 5. ELIMINAR
// ==========================================
export const deleteRawData = async (req, res) => {
    try {
        const { id } = req.params;

        const registroEliminado = await RawData.findByIdAndDelete(id);

        if (!registroEliminado) {
            return res.status(404).json({ message: "Registro no encontrado para eliminar" });
        }

        await recordUpdateLog({
            resourceType: 'RAW_DATA',
            resourceId: registroEliminado._id,
            resourceName: registroEliminado.nombreCarpeta,
            action: 'DELETE',
            changedFields: [],
            updatedBy: req.user?.uid
        });

        return res.status(200).json({
            message: "Estructura eliminada exitosamente",
            data: registroEliminado
        });
    } catch (error) {
        console.error("Error al eliminar: ", error);
        return res.status(500).json({ message: "Error al eliminar el registro" });
    }
};
