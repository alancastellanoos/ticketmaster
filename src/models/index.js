const sequelize = require('../config/database');
const User = require('./User');
const Evento = require('./Evento');
const Funcion = require('./Funcion');
const Transaccion = require('./Transaccion');

// Associations
User.hasMany(Transaccion, { foreignKey: 'user_id', as: 'transacciones' });
Transaccion.belongsTo(User, { foreignKey: 'user_id', as: 'usuario' });

Evento.hasMany(Transaccion, { foreignKey: 'evento_id', as: 'transacciones' });
Transaccion.belongsTo(Evento, { foreignKey: 'evento_id', as: 'evento' });

Evento.hasMany(Funcion, { foreignKey: 'evento_id', as: 'funciones' });
Funcion.belongsTo(Evento, { foreignKey: 'evento_id', as: 'evento' });

Funcion.hasMany(Transaccion, { foreignKey: 'funcion_id', as: 'transacciones' });
Transaccion.belongsTo(Funcion, { foreignKey: 'funcion_id', as: 'funcion' });

const syncDatabase = async () => {
  await sequelize.sync({ alter: false });
  console.log('[DB] Base de datos sincronizada correctamente.');
};

module.exports = { sequelize, User, Evento, Funcion, Transaccion, syncDatabase };