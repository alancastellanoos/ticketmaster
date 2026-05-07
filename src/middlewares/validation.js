/**
 * MIDDLEWARES DE VALIDACION
 * Pruebas de Software - Dr. Gabriel Navarro Salcedo
 *
 * CURP Mejorado (20 caracteres):
 * [4 Letras] + [6 Numeros] + [1 Letra] + [2 Letras] + [3 Letras/Numeros] + [2 Letras Estado] + [1 Numero]
 *
 * Password (8 caracteres):
 * Al menos 1 mayuscula, 1 minuscula, 1 numero, 1 especial
 */

// ─────────────────────────────────────────────────────────────────────────────
// REGEX PRECISOS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * CURP mejorado de 20 caracteres (todo mayusculas, sin espacios, sin especiales al inicio/fin)
 * Breakdown:
 *   ^          - inicio de cadena
 *   [A-Z]{4}   - 4 letras mayusculas
 *   [0-9]{6}   - 6 digitos (fecha de nacimiento)
 *   [A-Z]{1}   - 1 letra (sexo)
 *   [A-Z]{2}   - 2 letras (entidad de nacimiento original CURP)
 *   [A-Z0-9]{3} - 3 letras/numeros (consonantes internas)
 *   [A-Z]{2}   - 2 letras del estado (mejora requerida por el profesor)
 *   [0-9]{1}   - 1 digito final
 *   $          - fin de cadena
 */
// Formato 20 chars: 4+6+1+2+3+2+1+1
// [4 letras][6 nums][1 sexo][2 estado][3 alfanum][2 estado mejora][1 alfanum extra][1 digito]
const CURP_REGEX = /^[A-Z]{4}[0-9]{6}[A-Z]{1}[A-Z]{2}[A-Z0-9]{3}[A-Z]{2}[A-Z0-9]{1}[0-9]{1}$/;

/**
 * Password de exactamente 8 caracteres:
 *   (?=.*[A-Z])          - al menos 1 mayuscula
 *   (?=.*[a-z])          - al menos 1 minuscula
 *   (?=.*[0-9])          - al menos 1 numero
 *   (?=.*[@#$%&!*?^()])  - al menos 1 caracter especial
 *   [A-Za-z0-9@#$%&!*?^()]{8} - exactamente 8 caracteres del conjunto permitido
 */
const PASSWORD_REGEX = /^(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9])(?=.*[@#$%&!*?^()])[A-Za-z0-9@#$%&!*?^()]{8}$/;

// ─────────────────────────────────────────────────────────────────────────────
// FUNCIONES DE VALIDACION
// ─────────────────────────────────────────────────────────────────────────────

const validateCURP = (curp) => {
  const errors = [];

  if (!curp) {
    errors.push('El CURP es requerido.');
    return errors;
  }

  if (curp.length !== 20) {
    errors.push(`Longitud incorrecta: se requieren exactamente 20 caracteres. Actual: ${curp.length}.`);
  }

  if (/[a-z]/.test(curp)) {
    errors.push('El CURP debe estar completamente en MAYUSCULAS. No se permiten minusculas.');
  }

  if (/\s/.test(curp)) {
    errors.push('El CURP no puede contener espacios en ninguna posicion.');
  }

  if (/^[^A-Z0-9]/.test(curp) || /[^A-Z0-9]$/.test(curp)) {
    errors.push('El CURP no debe iniciar ni terminar con caracteres especiales.');
  }

  if (errors.length === 0 && !CURP_REGEX.test(curp)) {
    errors.push(
      'El formato del CURP no es valido. Formato esperado: ' +
      '[4 Letras][6 Numeros][1 Letra][2 Letras][3 Letras/Numeros][2 Letras Estado][1 Numero]. ' +
      'Ejemplo valido: ABCD900101HDFRRLJ01'
    );
  }

  return errors;
};

const validatePassword = (password) => {
  const errors = [];

  if (!password) {
    errors.push('La contrasena es requerida.');
    return errors;
  }

  if (password.length !== 8) {
    errors.push(`La contrasena debe tener exactamente 8 caracteres. Actual: ${password.length}.`);
  }

  if (!/[A-Z]/.test(password)) {
    errors.push('La contrasena debe contener al menos una letra MAYUSCULA.');
  }

  if (!/[a-z]/.test(password)) {
    errors.push('La contrasena debe contener al menos una letra minuscula.');
  }

  if (!/[0-9]/.test(password)) {
    errors.push('La contrasena debe contener al menos un numero.');
  }

  if (!/[@#$%&!*?^()]/.test(password)) {
    errors.push('La contrasena debe contener al menos un caracter especial (@, #, $, %, &, !, *, ?, ^, ).');
  }

  return errors;
};

// ─────────────────────────────────────────────────────────────────────────────
// MIDDLEWARES EXPRESS
// ─────────────────────────────────────────────────────────────────────────────

const validateLoginInput = (req, res, next) => {
  const { identifier, password } = req.body;

  if (!identifier || !password) {
    return res.status(400).json({
      success: false,
      error: 'MISSING_FIELDS',
      message: 'Se requieren el identificador (correo o CURP) y la contrasena.',
    });
  }

  const passwordErrors = validatePassword(password);
  if (passwordErrors.length > 0) {
    return res.status(400).json({
      success: false,
      error: 'INVALID_PASSWORD_FORMAT',
      message: 'Formato de contrasena incorrecto.',
      details: passwordErrors,
    });
  }

  // Si el identifier no tiene @ asumimos que es CURP
  const isEmail = identifier.includes('@');
  if (!isEmail) {
    const curpErrors = validateCURP(identifier);
    if (curpErrors.length > 0) {
      return res.status(400).json({
        success: false,
        error: 'INVALID_CURP_FORMAT',
        message: 'El formato del CURP no cumple con las reglas de validacion.',
        details: curpErrors,
      });
    }
  }

  next();
};

const validateRegisterInput = (req, res, next) => {
  const { nombre, correo, password, curp, telefono } = req.body;
  const errors = {};

  if (!nombre || nombre.trim().length < 2) {
    errors.nombre = 'El nombre completo es requerido (minimo 2 caracteres).';
  }

  if (!correo || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
    errors.correo = 'Se requiere un correo electronico valido.';
  }

  const passwordErrors = validatePassword(password);
  if (passwordErrors.length > 0) {
    errors.password = passwordErrors;
  }

  if (curp) {
    const curpErrors = validateCURP(curp);
    if (curpErrors.length > 0) {
      errors.curp = curpErrors;
    }
  }

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({
      success: false,
      error: 'VALIDATION_ERRORS',
      message: 'Los datos proporcionados contienen errores de validacion.',
      details: errors,
    });
  }

  next();
};

const validateCompraInput = (req, res, next) => {
  const { evento_id, cantidad_boletos, metodo_pago, numero_whatsapp } = req.body;
  const errors = {};

  if (!evento_id) {
    errors.evento_id = 'Se requiere el ID del evento.';
  }

  if (!cantidad_boletos || !Number.isInteger(Number(cantidad_boletos)) || Number(cantidad_boletos) < 1) {
    errors.cantidad_boletos = 'La cantidad de boletos debe ser un numero entero mayor a 0.';
  }

  const metodosValidos = ['debito', 'credito', 'paypal'];
  if (!metodo_pago || !metodosValidos.includes(metodo_pago)) {
    errors.metodo_pago = `Metodo de pago invalido. Opciones validas: ${metodosValidos.join(', ')}.`;
  }

  if (numero_whatsapp && !/^\+?[1-9]\d{9,14}$/.test(numero_whatsapp)) {
    errors.numero_whatsapp = 'Formato de numero de WhatsApp invalido. Use formato internacional, ej: +521234567890.';
  }

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({
      success: false,
      error: 'VALIDATION_ERRORS',
      message: 'Los datos de la compra contienen errores.',
      details: errors,
    });
  }

  next();
};

module.exports = {
  validateLoginInput,
  validateRegisterInput,
  validateCompraInput,
  validateCURP,
  validatePassword,
  CURP_REGEX,
  PASSWORD_REGEX,
};