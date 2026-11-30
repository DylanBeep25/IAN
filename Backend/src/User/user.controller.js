'use strict';

import User from '../User/user.model.js';
import { checkPassword, encrypt } from '../../utils/encrypt.js';

const ALLOWED_ROLES = ['ADMIN', 'FULL ADMIN'];

export const getUsers = async (req, res) => {
    try {
        const users = await User.find().select('-password').lean();

        return res.status(200).send({
            success: true,
            message: "Usuarios encontrados",
            data: users
        });
    } catch (error) {
        console.error("Error al obtener usuarios: ", error);
        return res.status(500).send({
            success: false,
            message: "Error general al buscar usuarios"
        });
    }
};

export const getUserProfile = async (req, res) => {
    try {
        const id = req.user.uid;

        const user = await User.findById(id).select('-password');
        if (!user) {
            return res.status(404).send({
                success: false,
                message: 'Usuario no encontrado'
            });
        }
        return res.send({
            success: true,
            message: 'Usuario encontrado',
            user
        });
    } catch (error) {
        console.error('Error al obtener perfil:', error);
        return res.status(500).send({ success: false, message: 'Error al encontrar el usuario' });
    }
};

export const createUser = async (req, res) => {
    try {
        const { name, surname, username, email, password, role } = req.body || {};

        if (
            typeof name !== 'string' || !name.trim() ||
            typeof surname !== 'string' || !surname.trim() ||
            typeof username !== 'string' || !username.trim() ||
            typeof email !== 'string' || !email.trim() ||
            typeof password !== 'string' || password.length < 8
        ) {
            return res.status(400).send({
                success: false,
                message: "Todos los campos obligatorios deben ser texto válido y la contraseña debe tener al menos 8 caracteres"
            });
        }

        const normalizedRole = typeof role === 'string' && role.trim()
            ? role.trim().toUpperCase()
            : 'ADMIN';

        if (!ALLOWED_ROLES.includes(normalizedRole)) {
            return res.status(400).send({
                success: false,
                message: "El rol especificado no es válido"
            });
        }

        const encryptedPassword = await encrypt(password);

        const newUser = await User.create({
            name: name.trim(),
            surname: surname.trim(),
            username: username.trim().toLowerCase(),
            email: email.trim().toLowerCase(),
            password: encryptedPassword,
            role: normalizedRole
        });

        return res.status(201).send({
            success: true,
            message: "Usuario creado exitosamente",
            data: newUser
        });
    } catch (error) {
        console.error("Error al crear usuario: ", error);
        if (error.code === 11000) {
            return res.status(400).send({
                success: false,
                message: "El nombre de usuario o correo electrónico ya están en uso"
            });
        }
        return res.status(500).send({
            success: false,
            message: "Error interno al crear el usuario"
        });
    }
};

export const updateProfile = async (req, res) => {
    try {
        const id = req.user.uid;
        const { oldPassword, newPassword, name, surname, username, email } = req.body || {};

        const user = await User.findById(id).select('+password');
        if (!user) {
            return res.status(404).send({ success: false, message: "Usuario no encontrado" });
        }

        const dataToUpdate = {};

        if (name !== undefined) {
            if (typeof name !== 'string' || !name.trim()) {
                return res.status(400).send({ success: false, message: "El nombre no es válido" });
            }
            dataToUpdate.name = name.trim();
        }

        if (surname !== undefined) {
            if (typeof surname !== 'string' || !surname.trim()) {
                return res.status(400).send({ success: false, message: "El apellido no es válido" });
            }
            dataToUpdate.surname = surname.trim();
        }

        if (username !== undefined) {
            if (typeof username !== 'string' || !username.trim()) {
                return res.status(400).send({ success: false, message: "El nombre de usuario no es válido" });
            }
            const usernameLower = username.toLowerCase().trim();
            const existingUsername = await User.findOne({ username: usernameLower, _id: { $ne: id } });
            if (existingUsername) {
                return res.status(400).send({
                    success: false,
                    message: `El nombre de usuario '${username}' ya está en uso por otra persona.`
                });
            }
            dataToUpdate.username = usernameLower;
        }

        if (email !== undefined) {
            if (typeof email !== 'string' || !email.trim()) {
                return res.status(400).send({ success: false, message: "El correo electrónico no es válido" });
            }
            const emailLower = email.toLowerCase().trim();
            const existingEmail = await User.findOne({ email: emailLower, _id: { $ne: id } });
            if (existingEmail) {
                return res.status(400).send({
                    success: false,
                    message: `El correo '${email}' ya pertenece a otra cuenta.`
                });
            }
            dataToUpdate.email = emailLower;
        }

        if (newPassword !== undefined && newPassword !== '') {
            if (typeof newPassword !== 'string' || newPassword.length < 8) {
                return res.status(400).send({
                    success: false,
                    message: "La nueva contraseña debe tener al menos 8 caracteres"
                });
            }

            if (typeof oldPassword !== 'string' || !oldPassword) {
                return res.status(400).send({
                    success: false,
                    message: "Debes ingresar tu contraseña actual para establecer una nueva"
                });
            }

            const isMatch = await checkPassword(user.password, oldPassword);
            if (!isMatch) {
                return res.status(400).send({
                    success: false,
                    message: "La contraseña actual es incorrecta"
                });
            }

            dataToUpdate.password = await encrypt(newPassword);
        }

        if (Object.keys(dataToUpdate).length === 0) {
            return res.status(400).send({
                success: false,
                message: "No se proporcionaron campos válidos para actualizar"
            });
        }

        const updatedUser = await User.findByIdAndUpdate(
            id,
            { $set: dataToUpdate },
            { new: true, runValidators: true }
        ).select('-password');

        return res.status(200).send({
            success: true,
            message: "Perfil actualizado exitosamente",
            user: updatedUser
        });
    } catch (error) {
        console.error("Error al actualizar perfil:", error);
        if (error.code === 11000) {
            return res.status(400).send({
                success: false,
                message: "El nombre de usuario o correo electrónico ya están en uso por otro registro"
            });
        }
        return res.status(500).send({ success: false, message: "Error al actualizar el perfil" });
    }
};

export const adminUpdateUser = async (req, res) => {
    try {
        const { id } = req.params;
        const { role } = req.body || {};

        if (typeof role !== 'string' || !role.trim()) {
            return res.status(400).send({
                success: false,
                message: "El campo 'role' es obligatorio para esta actualización"
            });
        }

        const normalizedRole = role.trim().toUpperCase();
        if (!ALLOWED_ROLES.includes(normalizedRole)) {
            return res.status(400).send({
                success: false,
                message: "El rol especificado no es válido"
            });
        }

        if (id === req.user.uid && normalizedRole !== 'FULL ADMIN') {
            return res.status(400).send({
                success: false,
                message: "No puedes reducir tu propio rol de administrador completo"
            });
        }

        const updatedUser = await User.findByIdAndUpdate(
            id,
            { $set: { role: normalizedRole } },
            { new: true, runValidators: true }
        ).select('-password');

        if (!updatedUser) {
            return res.status(404).send({ success: false, message: "Usuario no encontrado" });
        }

        return res.status(200).send({
            success: true,
            message: "Rol de usuario actualizado correctamente",
            data: updatedUser
        });
    } catch (error) {
        console.error("Error en adminUpdateUser:", error);
        return res.status(500).send({
            success: false,
            message: "Error al actualizar rol de usuario"
        });
    }
};

export const deleteUser = async (req, res) => {
    try {
        const { id } = req.params;

        if (id === req.user.uid) {
            return res.status(400).send({
                success: false,
                message: "No puedes eliminar tu propia cuenta"
            });
        }

        const deletedUser = await User.findByIdAndDelete(id).select('-password');

        if (!deletedUser) {
            return res.status(404).send({
                success: false,
                message: "Usuario no encontrado para eliminar"
            });
        }

        return res.status(200).send({
            success: true,
            message: "Usuario eliminado exitosamente",
            data: deletedUser
        });
    } catch (error) {
        console.error("Error al eliminar usuario: ", error);
        return res.status(500).send({
            success: false,
            message: "Error interno al intentar eliminar el usuario"
        });
    }
};
