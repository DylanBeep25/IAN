import { isValidObjectId } from 'mongoose';

export const validateObjectId = (paramName = 'id') => {
    return (req, res, next) => {
        const id = req.params[paramName];
        if (!id || !isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: 'El identificador proporcionado no tiene un formato válido'
            });
        }
        next();
    };
};
