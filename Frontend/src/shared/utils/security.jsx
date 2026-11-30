import React from 'react';

export const getSafeUrl = (rawUrl) => {
    if (typeof rawUrl !== 'string') return null;
    const trimmed = rawUrl.trim();
    if (!trimmed) return null;
    try {
        const parsed = new URL(trimmed);
        if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
            return parsed.href;
        }
        return null;
    } catch {
        return null;
    }
};

export const SafeFormattedText = ({ text }) => {
    const safeText = typeof text === 'string' ? text : String(text || '');
    const parts = safeText.split(/(\*\*.*?\*\*)/g);

    return (
        <>
            {parts.map((part, index) => {
                if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
                    return <strong key={index}>{part.slice(2, -2)}</strong>;
                }
                return <React.Fragment key={index}>{part}</React.Fragment>;
            })}
        </>
    );
};
