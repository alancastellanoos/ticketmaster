const { v4: uuidv4 } = require('uuid');
const { Transaccion, Evento, Funcion, User } = require('../models');
const { sendTicket } = require('../services/whatsappService');
const sequelize = require('../config/database');

const generarCodigoConfirmacion = () => {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 7).toUpperCase();
  return `TKT-${timestamp}-${random}`;
};

const comprar = async (req, res) => {
  const transaction = await sequelize.transaction();

  try {
    const { evento_id, funcion_id, cantidad_boletos, metodo_pago, numero_whatsapp } = req.body;
    const userId = req.user.id;
    const cantidad = parseInt(cantidad_boletos);

    // Obtener evento
    const evento = await Evento.findByPk(evento_id, { transaction, lock: true });
    if (!evento || !evento.activo) {
      await transaction.rollback();
      return res.status(404).json({ success: false, error: 'EVENT_NOT_FOUND', message: 'El evento no existe o no esta disponible.' });
    }

    // Determinar fecha_hora: si viene funcion_id usar la funcion, si no usar el evento
    let funcion = null;
    let fechaHoraCompra = new Date(evento.fecha_hora);
    let disponiblesCompra = evento.boletos_disponibles;

    if (funcion_id) {
      funcion = await Funcion.findByPk(funcion_id, { transaction, lock: true });
      if (!funcion || !funcion.activo || funcion.evento_id !== evento_id) {
        await transaction.rollback();
        return res.status(404).json({ success: false, error: 'FUNCION_NOT_FOUND', message: 'La funcion seleccionada no existe o no esta disponible.' });
      }
      fechaHoraCompra = new Date(funcion.fecha_hora);
      disponiblesCompra = funcion.boletos_disponibles;
    }

    // Verificar que no haya pasado
    if (fechaHoraCompra < new Date()) {
      await transaction.rollback();
      return res.status(400).json({ success: false, error: 'EVENT_EXPIRED', message: 'No se pueden comprar boletos para funciones ya realizadas.' });
    }

    // Verificar dia no laboral
    const diaEvento = fechaHoraCompra.getDay();
    if (diaEvento === 0 || diaEvento === 6) {
      await transaction.rollback();
      const dia = diaEvento === 0 ? 'domingo' : 'sabado';
      return res.status(400).json({ success: false, error: 'NON_WORKING_DAY', message: `Esta funcion cae en ${dia}. Solo se procesan compras para dias laborales (lunes a viernes).` });
    }

    // Verificar dia festivo Mexico 2026
    const FESTIVOS_2026 = ['2026-01-01','2026-02-02','2026-03-16','2026-04-02','2026-04-03',
      '2026-05-01','2026-09-16','2026-11-02','2026-11-16','2026-12-25'];
    const fechaStr = fechaHoraCompra.toISOString().slice(0, 10);
    if (FESTIVOS_2026.includes(fechaStr)) {
      await transaction.rollback();
      return res.status(400).json({ success: false, error: 'HOLIDAY', message: `El ${fechaStr} es dia festivo oficial. No se realizan funciones en dias festivos.` });
    }

    // Verificar horario de atencion (8:00 - 22:00)
    const horaActual = new Date().getHours();
    if (horaActual < 8 || horaActual >= 22) {
      await transaction.rollback();
      return res.status(400).json({ success: false, error: 'OUT_OF_HOURS', message: 'El sistema esta disponible de 8:00 a 22:00 hrs.' });
    }

    // Verificar disponibilidad
    if (disponiblesCompra < cantidad) {
      await transaction.rollback();
      return res.status(409).json({ success: false, error: 'INSUFFICIENT_TICKETS', message: `Solo hay ${disponiblesCompra} boleto(s) disponible(s) para esta funcion.`, disponibles: disponiblesCompra });
    }

    // Verificar maximo por usuario
    if (cantidad > evento.max_boletos_por_usuario) {
      await transaction.rollback();
      return res.status(400).json({ success: false, error: 'MAX_TICKETS_EXCEEDED', message: `El maximo de boletos por usuario es ${evento.max_boletos_por_usuario}.` });
    }

    const whereCompras = { user_id: userId, evento_id, estado: 'completada' };
    if (funcion_id) whereCompras.funcion_id = funcion_id;
    const comprasPrevias = await Transaccion.sum('cantidad_boletos', { where: whereCompras, transaction });
    const totalConNueva = (comprasPrevias || 0) + cantidad;
    if (totalConNueva > evento.max_boletos_por_usuario) {
      await transaction.rollback();
      return res.status(400).json({ success: false, error: 'MAX_TICKETS_EXCEEDED', message: `Ya tienes ${comprasPrevias || 0} boleto(s) para esta funcion. Maximo: ${evento.max_boletos_por_usuario}.` });
    }

    // Calcular total
    const total = parseFloat(evento.precio) * cantidad;
    const codigo_confirmacion = generarCodigoConfirmacion();

    // Crear transaccion
    const compra = await Transaccion.create({
      user_id: userId,
      evento_id,
      funcion_id: funcion_id || null,
      cantidad_boletos: cantidad,
      metodo_pago,
      total_pagado: total,
      codigo_confirmacion,
      estado: 'completada',
      numero_whatsapp: numero_whatsapp || req.user.telefono || null,
    }, { transaction });

    // Actualizar disponibilidad — si hay funcion, descontar de la funcion; siempre descontar del evento
    if (funcion) {
      await funcion.update({ boletos_disponibles: funcion.boletos_disponibles - cantidad }, { transaction });
    }
    await evento.update({ boletos_disponibles: evento.boletos_disponibles - cantidad }, { transaction });

    await transaction.commit();

    // fecha_hora final para el boleto
    const fechaHoraFinal = funcion ? funcion.fecha_hora : evento.fecha_hora;

    // Enviar WhatsApp
    let whatsappResult = { success: false, message: 'Numero de WhatsApp no proporcionado.' };
    const telefonoDestino = numero_whatsapp || req.user.telefono;

    if (telefonoDestino) {
      whatsappResult = await sendTicket({
        telefono: telefonoDestino,
        nombre: req.user.nombre,
        evento_nombre: evento.nombre,
        evento_tipo: evento.tipo,
        ubicacion: evento.ubicacion,
        fecha_hora: fechaHoraFinal,
        cantidad,
        metodo_pago,
        total,
        codigo_confirmacion,
      });
      if (whatsappResult.success) {
        await compra.update({ whatsapp_enviado: true });
      }
    }

    return res.status(201).json({
      success: true,
      message: 'Compra realizada exitosamente.',
      data: {
        transaccion: {
          id: compra.id,
          codigo_confirmacion,
          evento: {
            nombre: evento.nombre,
            tipo: evento.tipo,
            ubicacion: evento.ubicacion,
            fecha_hora: fechaHoraFinal,
          },
          cantidad_boletos: cantidad,
          metodo_pago,
          total_pagado: total,
          estado: 'completada',
        },
        whatsapp: whatsappResult,
      },
    });
  } catch (error) {
    await transaction.rollback();
    console.error('[Compra] Error en compra:', error);
    return res.status(500).json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'Error interno al procesar la compra. La transaccion fue revertida.',
    });
  }
};

const getMisCompras = async (req, res) => {
  try {
    const compras = await Transaccion.findAll({
      where: { user_id: req.user.id },
      include: [{ model: Evento, as: 'evento' }],
      order: [['created_at', 'DESC']],
    });

    return res.status(200).json({
      success: true,
      data: { compras },
    });
  } catch (error) {
    console.error('[Compras] Error al obtener compras:', error);
    return res.status(500).json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'Error al obtener el historial de compras.',
    });
  }
};

module.exports = { comprar, getMisCompras };