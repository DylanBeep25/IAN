import Dashboard from '../dashboards/dashboard.model.js';
import RawData from '../raw_data/rawdata.model.js';
import { formatDateSpanish } from '../../utils/contextBuilder.js';

const TRACKABLE_MODELS = {
    dashboard: Dashboard,
    rawdata: RawData
};

// ==========================================
// 1. REGISTRAR VISTA / CLIC (PÚBLICO - SIN JWT)
// ==========================================
export const trackResourceView = async (req, res) => {
    try {
        const rawType = req.params.type;
        const { id } = req.params;

        if (typeof rawType !== 'string') {
            return res.status(400).json({ success: false, message: 'Tipo de recurso inválido' });
        }

        const normalizedType = rawType.trim().toLowerCase();
        const TargetModel = TRACKABLE_MODELS[normalizedType];

        if (!TargetModel) {
            return res.status(400).json({
                success: false,
                message: "Tipo de recurso inválido. Debe ser 'dashboard' o 'rawdata'"
            });
        }

        // timestamps: false evita alterar updatedAt cuando un gerente consulta el recurso
        const result = await TargetModel.updateOne(
            { _id: id },
            { $inc: { viewsCount: 1 } },
            { timestamps: false }
        );

        if (result.matchedCount === 0) {
            return res.status(404).json({
                success: false,
                message: 'Recurso no encontrado'
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Uso registrado'
        });
    } catch (error) {
        console.error('Error registrando métrica de uso:', error);
        return res.status(500).json({
            success: false,
            message: 'Error interno al registrar métrica'
        });
    }
};

// ==========================================
// 2. REPORTE DE CONSUMO (SOLO ADMIN / FULL ADMIN)
// ==========================================
export const getConsumptionReport = async (req, res) => {
    try {
        const [dashboards, rawDataList] = await Promise.all([
            Dashboard.find()
                .select('codigo nombre pais area destino actualizacion updatedAt createdAt viewsCount')
                .sort({ viewsCount: -1, nombre: 1 })
                .lean(),
            RawData.find()
                .select('nombreCarpeta descripcion updatedAt createdAt viewsCount')
                .sort({ viewsCount: -1, nombreCarpeta: 1 })
                .lean()
        ]);

        const normalizedDashboards = dashboards.map((d) => ({
            _id: d._id,
            resourceType: 'DASHBOARD',
            codigo: d.codigo || 'S/C',
            nombre: d.nombre || 'Sin título',
            categoria: d.destino || d.area || 'General',
            pais: d.pais || 'Global',
            viewsCount: Number(d.viewsCount || 0),
            actualizacion: d.actualizacion || null,
            updatedAt: d.updatedAt || d.createdAt || null,
            ultimaActualizacion: formatDateSpanish(d.actualizacion, d.updatedAt)
        }));

        const normalizedRawData = rawDataList.map((r) => ({
            _id: r._id,
            resourceType: 'RAW_DATA',
            codigo: 'RAW-DATA',
            nombre: r.nombreCarpeta || 'Sin nombre',
            categoria: 'Carpetas / Raw Data',
            pais: 'General',
            viewsCount: Number(r.viewsCount || 0),
            actualizacion: null,
            updatedAt: r.updatedAt || r.createdAt || null,
            ultimaActualizacion: formatDateSpanish(r.updatedAt, r.createdAt)
        }));

        const totalDashboardViews = normalizedDashboards.reduce((acc, item) => acc + item.viewsCount, 0);
        const totalRawDataViews = normalizedRawData.reduce((acc, item) => acc + item.viewsCount, 0);
        const totalViews = totalDashboardViews + totalRawDataViews;

        const ranking = [...normalizedDashboards, ...normalizedRawData].sort((a, b) => {
            if (b.viewsCount !== a.viewsCount) return b.viewsCount - a.viewsCount;
            return a.nombre.localeCompare(b.nombre, 'es');
        });

        return res.status(200).json({
            success: true,
            message: 'Reporte de consumo obtenido exitosamente',
            data: {
                summary: {
                    totalViews,
                    totalDashboardViews,
                    totalRawDataViews,
                    totalDashboards: normalizedDashboards.length,
                    totalRawData: normalizedRawData.length,
                    topResource: ranking[0] || null,
                    topDashboard: normalizedDashboards[0] || null,
                    topRawData: normalizedRawData[0] || null
                },
                topDashboards: normalizedDashboards,
                topRawData: normalizedRawData,
                ranking
            }
        });
    } catch (error) {
        console.error('Error al generar reporte de consumo:', error);
        return res.status(500).json({
            success: false,
            message: 'Error interno al generar el reporte de consumo'
        });
    }
};
