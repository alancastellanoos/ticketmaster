const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Transaccion = sequelize.define('Transaccion', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  user_id: {
    type: DataTypes.UUID,
    allowNull: false,
  },
  evento_id: {
    type: DataTypes.UUID,
    allowNull: false,
  },
  cantidad_boletos: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  metodo_pago: {
    type: DataTypes.ENUM('debito', 'credito', 'paypal'),
    allowNull: false,
  },
  total_pagado: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
  },
  codigo_confirmacion: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
  },
  funcion_id: {
    type: DataTypes.UUID,
    allowNull: true,  // null para teatro donde no aplica funcion
  },
  estado: {
    type: DataTypes.ENUM('pendiente', 'completada', 'cancelada', 'error'),
    defaultValue: 'pendiente',
  },
  whatsapp_enviado: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  numero_whatsapp: {
    type: DataTypes.STRING(15),
    allowNull: true,
  },
}, {
  tableName: 'transacciones',
});

module.exports = Transaccion;