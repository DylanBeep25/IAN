import React, { useState, useEffect, useCallback } from 'react';
import { BarChart3, LayoutDashboard, FolderArchive, Trophy, RefreshCw, Search, ArrowUpDown, Eye } from 'lucide-react';
import { getMetricsReport } from '../../services/api.js';
import toast from 'react-hot-toast';

export const AdminMetrics = () => {
    const [report, setReport] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [typeFilter, setTypeFilter] = useState('ALL');
    const [searchTerm, setSearchTerm] = useState('');
    const [sortBy, setSortBy] = useState('views_desc');

    const fetchReport = useCallback(async () => {
        setIsLoading(true);
        const res = await getMetricsReport();
        if (!res.error && res.data) {
            setReport(res.data);
        } else {
            toast.error(res.message || 'Error al cargar el reporte de consumo');
        }
        setIsLoading(false);
    }, []);

    useEffect(() => {
        fetchReport();
    }, [fetchReport]);

    const summary = report?.summary || {
        totalViews: 0,
        totalDashboardViews: 0,
        totalRawDataViews: 0,
        totalDashboards: 0,
        totalRawData: 0,
        topResource: null
    };

    const ranking = report?.ranking || [];
    const maxViews = Math.max(1, ...ranking.map((r) => Number(r.viewsCount || 0)));

    const filteredRanking = ranking
        .filter((item) => {
            if (typeFilter !== 'ALL' && item.resourceType !== typeFilter) return false;
            const term = searchTerm.toLowerCase().trim();
            if (!term) return true;
            return (
                item.nombre?.toLowerCase().includes(term) ||
                item.codigo?.toLowerCase().includes(term) ||
                item.categoria?.toLowerCase().includes(term) ||
                item.pais?.toLowerCase().includes(term)
            );
        })
        .sort((a, b) => {
            if (sortBy === 'views_asc') {
                return Number(a.viewsCount || 0) - Number(b.viewsCount || 0);
            }
            if (sortBy === 'name_asc') {
                return (a.nombre || '').localeCompare(b.nombre || '', 'es');
            }
            if (sortBy === 'updated_desc') {
                const tsA = new Date(a.updatedAt || 0).getTime();
                const tsB = new Date(b.updatedAt || 0).getTime();
                return tsB - tsA;
            }
            // 'views_desc'
            const diff = Number(b.viewsCount || 0) - Number(a.viewsCount || 0);
            return diff !== 0 ? diff : (a.nombre || '').localeCompare(b.nombre || '', 'es');
        });

    return (
        <div className="max-w-7xl mx-auto space-y-6">

            {/* CABECERA */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-white p-6 rounded-2xl shadow-sm border border-admosa-dark/10 gap-4">
                <div className="flex items-center gap-4">
                    <div className="p-3 bg-admosa-dark text-white rounded-xl shadow-md">
                        <BarChart3 className="w-6 h-6" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-black text-admosa-dark">Reporte de Consumo</h1>
                        <p className="text-sm font-medium text-admosa-dark/60">
                            Monitorea los tableros y carpetas de datos más consultados por la organización.
                        </p>
                    </div>
                </div>

                <button
                    onClick={fetchReport}
                    disabled={isLoading}
                    className="flex items-center gap-2 bg-admosa-dark text-white px-5 py-2.5 rounded-xl font-bold hover:bg-black transition-all shadow-lg shadow-admosa-dark/20 disabled:opacity-50"
                >
                    <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
                    <span>Actualizar</span>
                </button>
            </div>

            {/* TARJETAS DE RESUMEN */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-admosa-dark/10 shadow-sm space-y-2">
                    <div className="flex items-center justify-between text-admosa-dark/50">
                        <span className="text-xs font-bold uppercase tracking-wider">Consultas Totales</span>
                        <Eye className="w-5 h-5 text-admosa-blue" />
                    </div>
                    <p className="text-3xl font-black text-admosa-dark">{summary.totalViews.toLocaleString('es-GT')}</p>
                    <p className="text-xs text-admosa-dark/50">
                        {summary.totalDashboards + summary.totalRawData} recursos publicados
                    </p>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-admosa-dark/10 shadow-sm space-y-2">
                    <div className="flex items-center justify-between text-admosa-dark/50">
                        <span className="text-xs font-bold uppercase tracking-wider">Tableros</span>
                        <LayoutDashboard className="w-5 h-5 text-admosa-purple" />
                    </div>
                    <p className="text-3xl font-black text-admosa-dark">{summary.totalDashboardViews.toLocaleString('es-GT')}</p>
                    <p className="text-xs text-admosa-dark/50">
                        {summary.totalDashboards} tableros activos
                    </p>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-admosa-dark/10 shadow-sm space-y-2">
                    <div className="flex items-center justify-between text-admosa-dark/50">
                        <span className="text-xs font-bold uppercase tracking-wider">Carpetas Raw Data</span>
                        <FolderArchive className="w-5 h-5 text-emerald-600" />
                    </div>
                    <p className="text-3xl font-black text-admosa-dark">{summary.totalRawDataViews.toLocaleString('es-GT')}</p>
                    <p className="text-xs text-admosa-dark/50">
                        {summary.totalRawData} colecciones activas
                    </p>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-admosa-dark/10 shadow-sm space-y-2">
                    <div className="flex items-center justify-between text-admosa-dark/50">
                        <span className="text-xs font-bold uppercase tracking-wider">Recurso Top #1</span>
                        <Trophy className="w-5 h-5 text-amber-500" />
                    </div>
                    <p className="text-sm font-black text-admosa-dark line-clamp-1" title={summary.topResource?.nombre}>
                        {summary.topResource?.nombre || 'Sin registros'}
                    </p>
                    <p className="text-xs font-bold text-admosa-blue">
                        {summary.topResource ? `${summary.topResource.viewsCount} consultas` : '0 consultas'}
                    </p>
                </div>
            </div>

            {/* BARRA DE FILTROS Y ORDENAMIENTO */}
            <div className="bg-white p-4 rounded-2xl shadow-sm border border-admosa-dark/10 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
                <div className="flex flex-wrap gap-2">
                    {[
                        { id: 'ALL', label: 'Todos' },
                        { id: 'DASHBOARD', label: 'Tableros' },
                        { id: 'RAW_DATA', label: 'Raw Data' }
                    ].map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setTypeFilter(tab.id)}
                            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                                typeFilter === tab.id
                                    ? 'bg-admosa-dark text-white shadow-sm'
                                    : 'bg-admosa-gray/60 text-admosa-dark/70 hover:bg-admosa-gray'
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                <div className="flex flex-col sm:flex-row gap-2.5 flex-1 lg:max-w-xl justify-end">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-admosa-dark/40" />
                        <input
                            type="text"
                            placeholder="Buscar recurso, código o país..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-9 pr-4 py-2 bg-admosa-gray/30 border border-admosa-dark/10 rounded-xl text-sm text-admosa-dark focus:outline-none focus:border-admosa-dark focus:bg-white"
                        />
                    </div>

                    <div className="relative sm:w-52 shrink-0">
                        <ArrowUpDown className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-admosa-dark/40 pointer-events-none" />
                        <select
                            aria-label="Ordenar ranking"
                            value={sortBy}
                            onChange={(e) => setSortBy(e.target.value)}
                            className="w-full pl-9 pr-3 py-2 bg-admosa-gray/30 border border-admosa-dark/10 rounded-xl text-sm font-medium text-admosa-dark focus:outline-none focus:border-admosa-dark focus:bg-white cursor-pointer"
                        >
                            <option value="views_desc">Más consultados</option>
                            <option value="views_asc">Menos consultados</option>
                            <option value="updated_desc">Últimos actualizados</option>
                            <option value="name_asc">Nombre (A - Z)</option>
                        </select>
                    </div>
                </div>
            </div>

            {/* TABLA RANKING */}
            <div className="bg-white rounded-2xl shadow-sm border border-admosa-dark/10 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-admosa-gray/50 border-b border-admosa-dark/10 text-xs font-bold text-admosa-dark/60 uppercase tracking-wider">
                                <th className="p-4 pl-6 w-16">#</th>
                                <th className="p-4">Recurso</th>
                                <th className="p-4">Tipo</th>
                                <th className="p-4">Categoría / País</th>
                                <th className="p-4">Última Actualización</th>
                                <th className="p-4 pr-6 w-52">Consultas</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-admosa-dark/5">
                            {isLoading ? (
                                <tr>
                                    <td colSpan="6" className="p-10 text-center text-admosa-dark/50 font-medium">
                                        Cargando métricas de consumo...
                                    </td>
                                </tr>
                            ) : filteredRanking.length === 0 ? (
                                <tr>
                                    <td colSpan="6" className="p-10 text-center text-admosa-dark/50 font-medium">
                                        No hay recursos que coincidan con los filtros actuales.
                                    </td>
                                </tr>
                            ) : (
                                filteredRanking.map((item, idx) => {
                                    const barPercent = Math.round((Number(item.viewsCount || 0) / maxViews) * 100);
                                    const isDashboard = item.resourceType === 'DASHBOARD';

                                    return (
                                        <tr key={`${item.resourceType}-${item._id}`} className="hover:bg-admosa-gray/20 transition-colors">
                                            <td className="p-4 pl-6">
                                                <span className={`inline-flex items-center justify-center w-7 h-7 rounded-lg text-xs font-black ${
                                                    idx === 0
                                                        ? 'bg-amber-100 text-amber-700'
                                                        : idx === 1
                                                            ? 'bg-slate-200 text-slate-700'
                                                            : idx === 2
                                                                ? 'bg-orange-100 text-orange-700'
                                                                : 'bg-admosa-gray text-admosa-dark/60'
                                                }`}>
                                                    {idx + 1}
                                                </span>
                                            </td>

                                            <td className="p-4">
                                                <div className="flex flex-col">
                                                    <span className="font-bold text-admosa-dark text-sm">{item.nombre}</span>
                                                    <span className="text-[11px] font-mono text-admosa-dark/50">{item.codigo}</span>
                                                </div>
                                            </td>

                                            <td className="p-4">
                                                <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                                                    isDashboard
                                                        ? 'bg-admosa-purple/10 text-admosa-purple border-admosa-purple/20'
                                                        : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                }`}>
                                                    {isDashboard ? <LayoutDashboard className="w-3 h-3" /> : <FolderArchive className="w-3 h-3" />}
                                                    {isDashboard ? 'Tablero' : 'Raw Data'}
                                                </span>
                                            </td>

                                            <td className="p-4">
                                                <div className="flex flex-col">
                                                    <span className="text-xs font-semibold text-admosa-dark/80 capitalize">{item.categoria}</span>
                                                    <span className="text-[11px] text-admosa-dark/50">{item.pais}</span>
                                                </div>
                                            </td>

                                            <td className="p-4 text-xs font-medium text-admosa-dark/70">
                                                {item.ultimaActualizacion}
                                            </td>

                                            <td className="p-4 pr-6">
                                                <div className="space-y-1.5">
                                                    <div className="flex items-center justify-between text-xs font-black text-admosa-dark">
                                                        <span>{Number(item.viewsCount || 0).toLocaleString('es-GT')}</span>
                                                        <span className="text-[10px] font-medium text-admosa-dark/40">{barPercent}%</span>
                                                    </div>
                                                    <div className="w-full h-2 bg-admosa-gray rounded-full overflow-hidden">
                                                        <div
                                                            className={`h-full rounded-full transition-all ${
                                                                isDashboard ? 'bg-admosa-blue' : 'bg-emerald-500'
                                                            }`}
                                                            style={{ width: `${barPercent}%` }}
                                                        />
                                                    </div>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};
