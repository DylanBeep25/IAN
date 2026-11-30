'use strict'

import jwt from 'jsonwebtoken'
import {findUser} from '../utils/db.validators.js'

// Middleware para validar el JWT
export const validateJwt = async(req, res, next) => {
    try {
        const secretKey = process.env.SECRET_KEY
        if (!secretKey) {
            console.error('SECRET_KEY no está configurada')
            return res.status(500).send({ message: 'Error de configuración de autenticación' })
        }

        const { authorization } = req.headers
        
        if (!authorization) return res.status(401).send({ message: 'No estás autorizado, permisos de administrador necesarios' })
        
        const token = authorization.replace(/^Bearer\s+/i, "").trim()
        if (!token) return res.status(401).send({ message: 'Token no proporcionado' })

        const decoded = jwt.verify(token, secretKey, { algorithms: ['HS256'] })

        const validateUser = await findUser(decoded.uid)
        
        if (!validateUser) return res.status(401).send({
            success: false,
            message: 'Usuario no encontrado - No autorizado'
        })
        
        req.user = {
            uid: validateUser._id.toString(),
            name: validateUser.name,
            surname: validateUser.surname,
            email: validateUser.email,
            username: validateUser.username,
            role: validateUser.role
        }
        next()
    } catch (err) {
        console.error('Error validando JWT:', err.message)
        return res.status(401).send({ message: 'Credenciales inválidas o sesión expirada' })
    }
}

// Middleware para verificar si el usuario es administrador
export const isFullAdmin = async(req, res, next) => {
    try {
        const { user } = req
        if (!user || user.role !== 'FULL ADMIN') return res.status(403).send({
            success: false,
            message: 'Necesitas permisos de administrador completo para realizar está acción'
        })
        next()
    } catch (err) {
        console.error(err)
        return res.status(403).send({
            success: false,
            message: 'Error con la autorización'
        })
    }
}

// Middleware para verificar si el usuario es administrador
export const isAdmin = async(req, res, next) => {
    try {
        const { role } = req.user || {}
        if (!role || (role !== 'ADMIN' && role !== 'FULL ADMIN')) return res.status(403).send({
            success: false,
            message: 'No tienes acceso | Solo para administradores'
        })
        next()
    } catch (err) {
        console.error(err)
        return res.status(401).send({ message: 'Rol no autorizado' })
    }
}


// Verifica que sea Usuario o Admin
export const hasRole = (...allowedRoles) => {
  return (req, res, next) => {
    try {
      const user = req.user
      if (!user || !allowedRoles.includes(user.role)) {
        return res.status(403).send({
          success: false,
          message: `No tienes acceso - Rol requerido: ${allowedRoles.join(' o ')}`
        })
      }
      next()
    } catch (err) {
      console.error(err)
      return res.status(403).send({
        success: false,
        message: 'Error con la autorización'
      })
    }
  }
}