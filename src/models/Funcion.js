const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Funcion = sequelize.define('Funcion', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  evento_id: {
    type: DataTypes.UUID,
    allowNull: false,
  },
  fecha_hora: {
    type: DataTypes.DATE,
    allowNull: false,
  },
  capacidad_total: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  boletos_disponibles: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  activo: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
}, {
  tableName: 'funciones',
});

module.exports = Funcion;