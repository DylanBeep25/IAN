import User from '../User/user.model.js';
import { checkPassword } from '../../utils/encrypt.js';
import { generateJwt } from '../../utils/jwt.js';

export const login = async (req, res) => {
    try {
        const { userLoggin, password } = req.body || {};

        if (typeof userLoggin !== 'string' || typeof password !== 'string') {
            return res.status(400).send({ message: 'Credenciales inválidas' });
        }

        const identifier = userLoggin.trim();
        if (!identifier || !password) {
            return res.status(400).send({ message: 'Debes ingresar usuario y contraseña' });
        }

        const identifierLower = identifier.toLowerCase();

        const user = await User.findOne({
            $or: [
                { email: identifier },
                { email: identifierLower },
                { username: identifierLower }
            ]
        }).select('+password');

        if (user && await checkPassword(user.password, password)) {
            const loggedUser = {
                uid: user._id.toString(),
                name: user.name,
                surname: user.surname,
                email: user.email,
                username: user.username,
                role: user.role
            };

            const token = await generateJwt(loggedUser);
            return res.send({
                message: `Bienvenido ${user.name}`,
                loggedUser,
                token
            });
        }

        return res.status(400).send({ message: 'Credenciales inválidas' });
    } catch (error) {
        console.error('Error en login:', error);
        return res.status(500).send({ message: 'Error general con la función Login' });
    }
};
