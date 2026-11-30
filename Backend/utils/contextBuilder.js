// utils/contextBuilder.js

const MAX_HISTORY_MESSAGES = 6;
const MAX_MESSAGE_LENGTH = 500;

const SPANISH_MONTHS = [
    'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
    'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'
];

export function formatDateSpanish(rawDate, fallbackDate = null) {
    const tryFormat = (input) => {
        if (!input) return null;

        if (typeof input === 'string') {
            const trimmed = input.trim();
            if (!trimmed) return null;

            // Formato DD/MM/AAAA
            const dmyMatch = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
            if (dmyMatch) {
                const day = parseInt(dmyMatch[1], 10);
                const monthIdx = parseInt(dmyMatch[2], 10) - 1;
                const year = parseInt(dmyMatch[3], 10);
                if (monthIdx >= 0 && monthIdx <= 11 && day >= 1 && day <= 31) {
                    return `${day} de ${SPANISH_MONTHS[monthIdx]} de ${year}`;
                }
            }

            // Formato ISO YYYY-MM-DD
            const ymdMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
            if (ymdMatch) {
                const year = parseInt(ymdMatch[1], 10);
                const monthIdx = parseInt(ymdMatch[2], 10) - 1;
                const day = parseInt(ymdMatch[3], 10);
                if (monthIdx >= 0 && monthIdx <= 11 && day >= 1 && day <= 31) {
                    return `${day} de ${SPANISH_MONTHS[monthIdx]} de ${year}`;
                }
            }
        }

        const parsed = input instanceof Date ? input : new Date(input);
        if (!Number.isNaN(parsed.getTime())) {
            const day = parsed.getUTCDate();
            const month = SPANISH_MONTHS[parsed.getUTCMonth()];
            const year = parsed.getUTCFullYear();
            return `${day} de ${month} de ${year}`;
        }

        return null;
    };

    return tryFormat(rawDate) || tryFormat(fallbackDate) || 'Sin fecha registrada';
}

export function buildLightweightCatalog(dbTableros, dbRawData) {
    const catalog = [];

    dbTableros.forEach((tab) => {
        catalog.push({
            id_referencia: tab.codigo || tab._id.toString(),
            tipo: "dashboard",
            nombre: tab.nombre,
            pais: tab.pais || "Global",
            ultima_actualizacion: formatDateSpanish(tab.actualizacion, tab.updatedAt),
            descripcion_corta: tab.descripcion?.substring(0, 150) || "",
            keywords: tab.keywords || []
        });
    });

    dbRawData.forEach((raw) => {
        catalog.push({
            id_referencia: raw._id.toString(),
            tipo: "raw_data",
            nombre: raw.nombreCarpeta,
            ultima_actualizacion: formatDateSpanish(raw.updatedAt, raw.createdAt),
            descripcion_corta: raw.resumenIA || raw.descripcion?.substring(0, 150) || ""
        });
    });

    return catalog;
}

export function formatChatHistoryForGemini(chatHistory) {
    if (!Array.isArray(chatHistory) || chatHistory.length === 0) return [];

    return chatHistory
        .filter((msg) => msg && typeof msg === 'object')
        .slice(-MAX_HISTORY_MESSAGES)
        .map((msg) => {
            const rawText = typeof msg.content === 'string'
                ? msg.content
                : (typeof msg.text === 'string' ? msg.text : '');
            const cleanText = rawText
                .replace(/<[^>]*>/g, '')
                .trim()
                .slice(0, MAX_MESSAGE_LENGTH);

            return {
                role: msg.role === 'user' ? 'user' : 'model',
                parts: [{ text: cleanText }]
            };
        })
        .filter((msg) => msg.parts[0].text.length > 0);
}
