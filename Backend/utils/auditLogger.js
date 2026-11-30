import UpdateLog from '../src/logs/updatelog.model.js';

const normalizeForCompare = (value) => {
    if (value === undefined || value === null) return '';
    if (Array.isArray(value) || typeof value === 'object') {
        try {
            return JSON.stringify(value);
        } catch {
            return String(value);
        }
    }
    return String(value);
};

export const detectChangedFields = (existingDoc, updates = {}) => {
    if (!existingDoc || typeof updates !== 'object') return [];

    const changed = [];
    for (const [key, newValue] of Object.entries(updates)) {
        const oldValue = existingDoc[key];

        // Normalización especial para subdocumentos de Mongoose (quitar _id internos al comparar)
        if (key === 'kpis' && Array.isArray(oldValue) && Array.isArray(newValue)) {
            const cleanOld = oldValue.map((k) => ({ name: k?.name || '', definition: k?.definition || '' }));
            const cleanNew = newValue.map((k) => ({ name: k?.name || '', definition: k?.definition || '' }));
            if (JSON.stringify(cleanOld) !== JSON.stringify(cleanNew)) {
                changed.push(key);
            }
            continue;
        }

        if (key === 'contenido' && Array.isArray(oldValue) && Array.isArray(newValue)) {
            const stripIds = (nodes) =>
                (nodes || []).map((n) => ({
                    name: n?.name || '',
                    type: n?.type || '',
                    extension: n?.extension || '',
                    url: n?.url || '',
                    tablero: n?.tablero || '',
                    children: stripIds(n?.children)
                }));
            if (JSON.stringify(stripIds(oldValue)) !== JSON.stringify(stripIds(newValue))) {
                changed.push(key);
            }
            continue;
        }

        if (normalizeForCompare(oldValue) !== normalizeForCompare(newValue)) {
            changed.push(key);
        }
    }

    return changed;
};

export const recordUpdateLog = async ({
    resourceType,
    resourceId,
    resourceName,
    action,
    changedFields = [],
    updatedBy
}) => {
    try {
        if (!updatedBy || !resourceId || !resourceType || !action) return;

        await UpdateLog.create({
            resourceType,
            resourceId,
            resourceName: String(resourceName || 'Sin nombre').trim(),
            action,
            changedFields: Array.isArray(changedFields) ? changedFields : [],
            updatedBy
        });
    } catch (error) {
        console.error('Error registrando bitácora UpdateLog:', error.message);
    }
};
