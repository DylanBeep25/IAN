// src/synonyms/synonyms.controller.js
import Synonyms from '../synonyms/synonyms.model.js';

const buildSynonymWhitelist = (body = {}) => {
    const allowed = {};

    if (body.termino !== undefined) {
        if (typeof body.termino !== 'string' || !body.termino.trim()) {
            return { error: "El campo 'termino' debe ser un texto válido" };
        }
        allowed.termino = body.termino.trim();
    }

    if (body.significado !== undefined) {
        if (typeof body.significado !== 'string' || !body.significado.trim()) {
            return { error: "El campo 'significado' debe ser un texto válido" };
        }
        allowed.significado = body.significado.trim();
    }

    if (body.sinonimos !== undefined) {
        if (!Array.isArray(body.sinonimos) || !body.sinonimos.every((s) => typeof s === 'string')) {
            return { error: "El campo 'sinonimos' debe ser un arreglo de cadenas de texto" };
        }
        allowed.sinonimos = body.sinonimos.map((s) => s.trim()).filter(Boolean);
    }

    return { data: allowed };
};

// ==========================================
// 1. OBTENER TODOS (Listar)
// ==========================================
export const getSynonyms = async (req, res) => {
    try {
        const sinonimos = await Synonyms.find().lean();

        return res.status(200).json({
            message: "Sinónimos obtenidos exitosamente",
            data: sinonimos
        });
    } catch (error) {
        console.error("Error al obtener sinónimos desde MongoDB: ", error);
        return res.status(500).json({ message: "Error interno del servidor al procesar sinónimos" });
    }
};

// ==========================================
// 2. OBTENER POR ID (Buscar uno específico)
// ==========================================
export const getSynonymById = async (req, res) => {
    try {
        const { id } = req.params;
        const sinonimo = await Synonyms.findById(id).lean();

        if (!sinonimo) {
            return res.status(404).json({ message: "Sinónimo no encontrado" });
        }

        return res.status(200).json({
            message: "Sinónimo obtenido exitosamente",
            data: sinonimo
        });
    } catch (error) {
        console.error("Error al buscar sinónimo por ID: ", error);
        return res.status(500).json({ message: "Error al buscar el sinónimo." });
    }
};

// ==========================================
// 3. AGREGAR (Crear)
// ==========================================
export const addSynonym = async (req, res) => {
    try {
        const { data, error } = buildSynonymWhitelist(req.body);
        if (error) {
            return res.status(400).json({ message: error });
        }

        if (!data.termino || !data.significado) {
            return res.status(400).json({ message: "Los campos 'termino' y 'significado' son obligatorios" });
        }

        const nuevoSinonimo = await Synonyms.create({
            termino: data.termino,
            significado: data.significado,
            sinonimos: data.sinonimos || []
        });

        return res.status(201).json({
            message: "Sinónimo creado exitosamente",
            data: nuevoSinonimo
        });
    } catch (error) {
        console.error("Error al crear sinónimo: ", error);
        if (error.code === 11000) {
            return res.status(400).json({ message: "El término ingresado ya existe en la base de datos" });
        }
        return res.status(500).json({ message: "Error al crear el sinónimo" });
    }
};

// ==========================================
// 4. EDITAR (Actualizar)
// ==========================================
export const updateSynonym = async (req, res) => {
    try {
        const { id } = req.params;
        const { data, error } = buildSynonymWhitelist(req.body);

        if (error) {
            return res.status(400).json({ message: error });
        }

        if (Object.keys(data).length === 0) {
            return res.status(400).json({ message: "No se proporcionaron campos válidos para actualizar" });
        }

        const sinonimoActualizado = await Synonyms.findByIdAndUpdate(
            id,
            { $set: data },
            { new: true, runValidators: true }
        );

        if (!sinonimoActualizado) {
            return res.status(404).json({ message: "Sinónimo no encontrado para actualizar" });
        }

        return res.status(200).json({
            message: "Sinónimo actualizado exitosamente",
            data: sinonimoActualizado
        });
    } catch (error) {
        console.error("Error al actualizar sinónimo: ", error);
        if (error.code === 11000) {
            return res.status(400).json({ message: "El término que intentas asignar ya está registrado" });
        }
        return res.status(500).json({ message: "Error al actualizar el sinónimo" });
    }
};

// ==========================================
// 5. ELIMINAR (Borrar)
// ==========================================
export const deleteSynonym = async (req, res) => {
    try {
        const { id } = req.params;

        const sinonimoEliminado = await Synonyms.findByIdAndDelete(id);

        if (!sinonimoEliminado) {
            return res.status(404).json({ message: "Sinónimo no encontrado para eliminar" });
        }

        return res.status(200).json({
            message: "Sinónimo eliminado exitosamente",
            data: sinonimoEliminado
        });
    } catch (error) {
        console.error("Error al eliminar sinónimo: ", error);
        return res.status(500).json({ message: "Error interno al intentar eliminar el sinónimo" });
    }
};
