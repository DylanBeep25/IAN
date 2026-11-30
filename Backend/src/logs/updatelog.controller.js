import UpdateLog from './updatelog.model.js';

const ALLOWED_RESOURCE_TYPES = ['DASHBOARD', 'RAW_DATA'];
const ALLOWED_ACTIONS = ['CREATE', 'UPDATE', 'DELETE'];

export const getUpdateLogs = async (req, res) => {
    try {
        const { resourceType, action } = req.query;
        const filter = {};

        if (typeof resourceType === 'string' && ALLOWED_RESOURCE_TYPES.includes(resourceType.toUpperCase())) {
            filter.resourceType = resourceType.toUpperCase();
        }

        if (typeof action === 'string' && ALLOWED_ACTIONS.includes(action.toUpperCase())) {
            filter.action = action.toUpperCase();
        }

        const logs = await UpdateLog.find(filter)
            .populate('updatedBy', 'name surname username email role')
            .sort({ createdAt: -1 })
            .limit(200)
            .lean();

        return res.status(200).json({
            success: true,
            message: 'Historial de actualizaciones obtenido exitosamente',
            total: logs.length,
            data: logs
        });
    } catch (error) {
        console.error('Error al obtener historial de actualizaciones:', error);
        return res.status(500).json({
            success: false,
            message: 'Error interno al obtener el historial de actualizaciones'
        });
    }
};
