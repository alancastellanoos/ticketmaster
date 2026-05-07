const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User } = require('../models');
const { Op } = require('sequelize');

const MAX_INTENTOS = 5;
const BLOQUEO_MINUTOS = 15;

const register = async (req, res) => {
  try {
    const { nombre, correo, password, curp, telefono } = req.body;

    // Verificar si el correo ya existe
    const existeCorreo = await User.findOne({ where: { correo: correo.toLowerCase() } });
    if (existeCorreo) {
      return res.status(409).json({
        success: false,
        error: 'EMAIL_ALREADY_EXISTS',
        message: 'El correo electronico ya esta registrado.',
      });
    }

    // Verificar si el CURP ya existe
    if (curp) {
      const existeCURP = await User.findOne({ where: { curp } });
      if (existeCURP) {
        return res.status(409).json({
          success: false,
          error: 'CURP_ALREADY_EXISTS',
          message: 'El CURP ya esta registrado en el sistema.',
        });
      }
    }

    // Hash de la contrasena (bcrypt, salt rounds 12)
    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await User.create({
      nombre: nombre.trim(),
      correo: correo.toLowerCase().trim(),
      password: hashedPassword,
      curp: curp || null,
      telefono: telefono || null,
    });

    const token = jwt.sign(
      { id: user.id, correo: user.correo },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
    );

    return res.status(201).json({
      success: true,
      message: 'Usuario registrado exitosamente.',
      data: {
        token,
        user: {
          id: user.id,
          nombre: user.nombre,
          correo: user.correo,
          curp: user.curp,
          telefono: user.telefono,
        },
      },
    });
  } catch (error) {
    console.error('[Auth] Error en registro:', error);
    return res.status(500).json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'Error interno del servidor al procesar el registro.',
    });
  }
};

const login = async (req, res) => {
  try {
    const { identifier, password } = req.body;

    // Determinar si es correo o CURP
    const isEmail = identifier.includes('@');
    const whereClause = isEmail
      ? { correo: identifier.toLowerCase().trim() }
      : { curp: identifier.trim() };

    const user = await User.findOne({ where: whereClause });

    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'USER_NOT_FOUND',
        message: 'No existe una cuenta con ese correo o CURP.',
      });
    }

    // Verificar si la cuenta esta bloqueada
    if (user.bloqueado_hasta && new Date() < new Date(user.bloqueado_hasta)) {
      const minutos = Math.ceil((new Date(user.bloqueado_hasta) - new Date()) / 60000);
      return res.status(423).json({
        success: false,
        error: 'ACCOUNT_LOCKED',
        message: `Cuenta bloqueada temporalmente. Intente en ${minutos} minuto(s).`,
      });
    }

    // Verificar contrasena
    const passwordValida = await bcrypt.compare(password, user.password);

    if (!passwordValida) {
      // Incrementar intentos fallidos
      const nuevosIntentos = user.intentos_fallidos + 1;
      const updateData = { intentos_fallidos: nuevosIntentos };

      if (nuevosIntentos >= MAX_INTENTOS) {
        updateData.bloqueado_hasta = new Date(Date.now() + BLOQUEO_MINUTOS * 60 * 1000);
        updateData.intentos_fallidos = 0;
      }

      await user.update(updateData);

      const intentosRestantes = MAX_INTENTOS - nuevosIntentos;
      return res.status(401).json({
        success: false,
        error: 'INVALID_CREDENTIALS',
        message: 'Credenciales incorrectas.',
        intentos_restantes: intentosRestantes > 0 ? intentosRestantes : 0,
        advertencia: intentosRestantes <= 2 && intentosRestantes > 0
          ? `Advertencia: ${intentosRestantes} intento(s) restante(s) antes del bloqueo temporal.`
          : undefined,
      });
    }

    // Login exitoso - resetear intentos
    await user.update({ intentos_fallidos: 0, bloqueado_hasta: null });

    const token = jwt.sign(
      { id: user.id, correo: user.correo },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
    );

    return res.status(200).json({
      success: true,
      message: 'Inicio de sesion exitoso.',
      data: {
        token,
        user: {
          id: user.id,
          nombre: user.nombre,
          correo: user.correo,
          curp: user.curp,
          telefono: user.telefono,
        },
      },
    });
  } catch (error) {
    console.error('[Auth] Error en login:', error);
    return res.status(500).json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'Error interno del servidor.',
    });
  }
};

const getMe = async (req, res) => {
  return res.status(200).json({
    success: true,
    data: {
      user: req.user,
    },
  });
};

module.exports = { register, login, getMe };
