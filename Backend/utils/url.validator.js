export const isValidHttpUrl = (value) => {
    if (typeof value !== 'string') return false;
    const trimmed = value.trim();
    if (!trimmed) return false;
    try {
        const parsed = new URL(trimmed);
        return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
        return false;
    }
};

export const validateRawDataNodes = (nodes) => {
    if (!Array.isArray(nodes)) return false;

    for (const node of nodes) {
        if (!node || typeof node !== 'object' || Array.isArray(node)) return false;
        if (typeof node.name !== 'string' || !node.name.trim()) return false;
        if (node.type !== 'folder' && node.type !== 'file') return false;

        if (node.url !== undefined && node.url !== null && node.url !== '') {
            if (!isValidHttpUrl(node.url)) return false;
        }

        if (node.children !== undefined) {
            if (!validateRawDataNodes(node.children)) return false;
        }
    }

    return true;
};

export const sanitizeRawDataNodes = (nodes) => {
    if (!Array.isArray(nodes)) return [];

    return nodes.map((node) => ({
        name: String(node.name).trim(),
        type: node.type,
        ...(typeof node.extension === 'string' && node.extension.trim()
            ? { extension: node.extension.trim() }
            : {}),
        ...(typeof node.url === 'string' && node.url.trim()
            ? { url: node.url.trim() }
            : { url: '' }),
        ...(typeof node.tablero === 'string' && node.tablero.trim()
            ? { tablero: node.tablero.trim() }
            : {}),
        children: Array.isArray(node.children) ? sanitizeRawDataNodes(node.children) : []
    }));
};
