import React, { useState, useEffect, useCallback } from 'react';
import { History, LayoutDashboard, FolderArchive, RefreshCw, Search, UserCheck } from 'lucide-react';
import { getUpdateLogs } from '../../services/api.js';
import toast from 'react-hot-toast';

const ACTION_BADGES = {
    CREATE: { label: 'Creación', classes: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    UPDATE: { label: 'Actualización', classes: 'bg-blue-50 text-blue-700 border-blue-200' },
    DELETE: { label: 'Eliminación', classes: 'bg-red-50 text-red-700 border-red-200' }
};

const FIELD_LABELS = {
    codigo: 'Código',
    nombre: 'Nombre',
    pais: 'País',
    area: 'Área',
    descripcion: 'Descripción',
    url: 'URL',
    responsable: 'Responsable',
    frecuencia: 'Frecuencia',
    preguntas: 'Preguntas',
    cuandoUsar: 'Cuándo usar',
    cuandoNoUsar: 'Cuándo no usar',
    keywords: 'Palabras clave',
    kpis: 'KPIs',
    resumenIA: 'Resumen IA',
    destino: 'Destino',
    actualizacion: 'Fecha actualización',
    nombreCarpeta: 'Nombre carpeta',
    contenido: 'Estructura archivos'
};

const formatDateTimeSpanish = (isoDate) => {
    if (!isoDate) return 'Fecha desconocida';
    const parsed = new Date(isoDate);
    if (Number.isNaN(parsed.getTime())) return 'Fecha desconocida';

    return new Intl.DateTimeFormat('es-GT', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    }).format(parsed);
};

export const AdminUpdateLogs = () => {
    const [logs, setLogs] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [resourceType, setResourceType] = useState('ALL');
    const [actionFilter, setActionFilter] = useState('ALL');
    const [searchTerm, setSearchTerm] = useState('');

    const fetchLogs = useCallback(async () => {
        setIsLoading(true);
        const params = {};
        if (resourceType !== 'ALL') params.resourceType = resourceType;
        if (actionFilter !== 'ALL') params.action = actionFilter;

        const res = await getUpdateLogs(params);
        if (!res.error && res.data) {
            setLogs(res.data);
        } else {
            toast.error(res.message || 'Error al cargar el historial de actualizaciones');
        }
        setIsLoading(false);
    }, [resourceType, actionFilter]);

    useEffect(() => {
        fetchLogs();
    }, [fetchLogs]);

    const filteredLogs = logs.filter((log) => {
        const term = searchTerm.toLowerCase().trim();
        if (!term) return true;
        const userName = `${log.updatedBy?.name || ''} ${log.updatedBy?.surname || ''}`.toLowerCase();
        const username = (log.updatedBy?.username || '').toLowerCase();
        return (
            (log.resourceName || '').toLowerCase().includes(term) ||
            userName.includes(term) ||
            username.includes(term)
        );
    });

    return (
        <div className="max-w-7xl mx-auto space-y-6">

            {/* CABECERA */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-white p-6 rounded-2xl shadow-sm border border-admosa-dark/10 gap-4">
                <div className="flex items-center gap-4">
                    <div className="p-3 bg-admosa-dark text-white rounded-xl shadow-md">
                        <History className="w-6 h-6" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-black text-admosa-dark">Historial de Actualizaciones</h1>
                        <p className="text-sm font-medium text-admosa-dark/60">
                            Bitácora de creación, edición y eliminación de tableros y carpetas Raw Data.
                        </p>
                    </div>
                </div>

                <button
                    onClick={fetchLogs}
                    disabled={isLoading}
                    className="flex items-center gap-2 bg-admosa-dark text-white px-5 py-2.5 rounded-xl font-bold hover:bg-black transition-all shadow-lg shadow-admosa-dark/20 disabled:opacity-50"
                >
                    <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
                    <span>Actualizar</span>
                </button>
            </div>

            {/* FILTROS */}
            <div className="bg-white p-4 rounded-2xl shadow-sm border border-admosa-dark/10 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
                <div className="flex flex-wrap gap-2">
                    {[
                        { id: 'ALL', label: 'Todos los recursos' },
                        { id: 'DASHBOARD', label: 'Tableros' },
                        { id: 'RAW_DATA', label: 'Raw Data' }
                    ].map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setResourceType(tab.id)}
                            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                                resourceType === tab.id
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
                            placeholder="Buscar recurso o administrador..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-9 pr-4 py-2 bg-admosa-gray/30 border border-admosa-dark/10 rounded-xl text-sm text-admosa-dark focus:outline-none focus:border-admosa-dark focus:bg-white"
                        />
                    </div>

                    <select
                        aria-label="Filtrar por acción"
                        value={actionFilter}
                        onChange={(e) => setActionFilter(e.target.value)}
                        className="sm:w-44 px-3 py-2 bg-admosa-gray/30 border border-admosa-dark/10 rounded-xl text-sm font-medium text-admosa-dark focus:outline-none focus:border-admosa-dark focus:bg-white cursor-pointer"
                    >
                        <option value="ALL">Todas las acciones</option>
                        <option value="CREATE">Creaciones</option>
                        <option value="UPDATE">Actualizaciones</option>
                        <option value="DELETE">Eliminaciones</option>
                    </select>
                </div>
            </div>

            {/* TABLA DE BITÁCORA */}
            <div className="bg-white rounded-2xl shadow-sm border border-admosa-dark/10 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-admosa-gray/50 border-b border-admosa-dark/10 text-xs font-bold text-admosa-dark/60 uppercase tracking-wider">
                                <th className="p-4 pl-6">Fecha y Hora</th>
                                <th className="p-4">Recurso</th>
                                <th className="p-4">Acción</th>
                                <th className="p-4">Campos Modificados</th>
                                <th className="p-4 pr-6">Responsable</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-admosa-dark/5">
                            {isLoading ? (
                                <tr>
                                    <td colSpan="5" className="p-10 text-center text-admosa-dark/50 font-medium">
                                        Cargando bitácora de cambios...
                                    </td>
                                </tr>
                            ) : filteredLogs.length === 0 ? (
                                <tr>
                                    <td colSpan="5" className="p-10 text-center text-admosa-dark/50 font-medium">
                                        No hay registros en el historial todavía.
                                    </td>
                                </tr>
                            ) : (
                                filteredLogs.map((log) => {
                                    const badge = ACTION_BADGES[log.action] || { label: log.action, classes: 'bg-gray-100 text-gray-700 border-gray-200' };
                                    const isDashboard = log.resourceType === 'DASHBOARD';
                                    const actor = log.updatedBy;
                                    const actorFullName = actor
                                        ? `${actor.name || ''} ${actor.surname || ''}`.trim() || actor.username
                                        : 'Usuario eliminado';

                                    return (
                                        <tr key={log._id} className="hover:bg-admosa-gray/20 transition-colors">
                                            <td className="p-4 pl-6 text-xs font-semibold text-admosa-dark/70 whitespace-nowrap">
                                                {formatDateTimeSpanish(log.createdAt)}
                                            </td>

                                            <td className="p-4">
                                                <div className="flex flex-col gap-1">
                                                    <span className="font-bold text-admosa-dark text-sm">
                                                        {log.resourceName}
                                                    </span>
                                                    <span className={`w-fit inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                                                        isDashboard
                                                            ? 'bg-admosa-purple/10 text-admosa-purple border-admosa-purple/20'
                                                            : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                    }`}>
                                                        {isDashboard ? <LayoutDashboard className="w-2.5 h-2.5" /> : <FolderArchive className="w-2.5 h-2.5" />}
                                                        {isDashboard ? 'Tablero' : 'Raw Data'}
                                                    </span>
                                                </div>
                                            </td>

                                            <td className="p-4">
                                                <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-bold border ${badge.classes}`}>
                                                    {badge.label}
                                                </span>
                                            </td>

                                            <td className="p-4">
                                                {Array.isArray(log.changedFields) && log.changedFields.length > 0 ? (
                                                    <div className="flex flex-wrap gap-1 max-w-xs">
                                                        {log.changedFields.map((field, idx) => (
                                                            <span
                                                                key={idx}
                                                                className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-admosa-gray text-admosa-dark/70 border border-admosa-dark/10"
                                                            >
                                                                {FIELD_LABELS[field] || field}
                                                            </span>
                                                        ))}
                                                    </div>
                                                ) : (
                                                    <span className="text-xs text-admosa-dark/40 italic">
                                                        {log.action === 'DELETE' ? 'Recurso eliminado' : 'Sin cambios detectados'}
                                                    </span>
                                                )}
                                            </td>

                                            <td className="p-4 pr-6">
                                                <div className="flex items-center gap-2.5">
                                                    <div className="w-8 h-8 rounded-lg bg-admosa-dark/5 border border-admosa-dark/10 flex items-center justify-center shrink-0 text-admosa-dark/70">
                                                        <UserCheck className="w-4 h-4" />
                                                    </div>
                                                    <div className="flex flex-col min-w-0">
                                                        <span className="text-xs font-bold text-admosa-dark truncate">
                                                            {actorFullName}
                                                        </span>
                                                        <div className="flex items-center gap-1.5 text-[10px] text-admosa-dark/50">
                                                            {actor?.username && <span>@{actor.username}</span>}
                                                            {actor?.role && (
                                                                <span className="px-1.5 py-0.2 rounded bg-admosa-blue/10 text-admosa-blue font-bold">
                                                                    {actor.role}
                                                                </span>
                                                            )}
                                                        </div>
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
