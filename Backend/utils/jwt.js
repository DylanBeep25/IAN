'use strict'

import jwt from "jsonwebtoken"

export const generateJwt = async(payload)=>{
    try {
        if (!process.env.SECRET_KEY) {
            throw new Error('SECRET_KEY no está configurada')
        }
        return jwt.sign(
            payload,
            process.env.SECRET_KEY,
            {
                expiresIn: '10h',
                algorithm: 'HS256'
            }
        )
    } catch (err) {
        console.error('Error al generar JWT:', err)
        throw err
    }
}