const { Evento } = require('../models');
const { Op } = require('sequelize');

const getAll = async (req, res) => {
  try {
    const { tipo } = req.query;
    const where = { activo: true };

    if (tipo && ['teatro', 'cine', 'museo'].includes(tipo)) {
      where.tipo = tipo;
    }

    const eventos = await Evento.findAll({
      where,
      order: [['fecha_hora', 'ASC']],
    });

    return res.status(200).json({
      success: true,
      data: { eventos },
    });
  } catch (error) {
    console.error('[Eventos] Error al obtener eventos:', error);
    return res.status(500).json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'Error al obtener los eventos.',
    });
  }
};

const getById = async (req, res) => {
  try {
    const evento = await Evento.findByPk(req.params.id);

    if (!evento || !evento.activo) {
      return res.status(404).json({
        success: false,
        error: 'EVENT_NOT_FOUND',
        message: 'El evento no existe o no esta disponible.',
      });
    }

    return res.status(200).json({
      success: true,
      data: { evento },
    });
  } catch (error) {
    console.error('[Eventos] Error al obtener evento:', error);
    return res.status(500).json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'Error al obtener el evento.',
    });
  }
};

module.exports = { getAll, getById };
