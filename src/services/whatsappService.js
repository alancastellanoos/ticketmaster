/**
 * SERVICIO DE WHATSAPP
 * Integración con Meta Cloud API (WhatsApp Business API)
 *
 * Para activar:
 * 1. Crear una app en https://developers.facebook.com
 * 2. Configurar WhatsApp Business en la app
 * 3. Obtener el Access Token y Phone Number ID
 * 4. Colocar los valores en el archivo .env
 */

const axios = require('axios');
const QRCode = require('qrcode');
const path  = require('path');
const fs    = require('fs');

const WHATSAPP_API_URL = `https://graph.facebook.com/${process.env.WHATSAPP_API_VERSION || 'v18.0'}`;

/**
 * Envía el boleto de confirmación al usuario por WhatsApp
 * @param {Object} data - Datos del boleto
 * @param {string} data.telefono - Número destino (formato internacional: +521234567890)
 * @param {string} data.nombre - Nombre del usuario
 * @param {string} data.evento_nombre - Nombre del evento
 * @param {string} data.evento_tipo - Tipo: teatro, cine, museo
 * @param {string} data.ubicacion - Ubicación del evento
 * @param {string} data.fecha_hora - Fecha y hora del evento
 * @param {number} data.cantidad - Cantidad de boletos
 * @param {string} data.metodo_pago - Método de pago usado
 * @param {number} data.total - Total pagado
 * @param {string} data.codigo_confirmacion - Código único de confirmación
 */
const sendTicket = async (data) => {
  const {
    telefono,
    nombre,
    evento_nombre,
    evento_tipo,
    ubicacion,
    fecha_hora,
    cantidad,
    metodo_pago,
    total,
    codigo_confirmacion,
  } = data;

  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;

  // Verificar configuracion
  if (!accessToken || accessToken === 'YOUR_META_ACCESS_TOKEN_HERE') {
    console.warn('[WhatsApp] Access Token no configurado. Modo simulacion activado.');
    return simulateSend(data);
  }

  if (!phoneNumberId || phoneNumberId === 'YOUR_PHONE_NUMBER_ID_HERE') {
    console.warn('[WhatsApp] Phone Number ID no configurado. Modo simulacion activado.');
    return simulateSend(data);
  }

  // Formatear fecha legible
  const fechaFormateada = new Date(fecha_hora).toLocaleString('es-MX', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  // Formatear metodo de pago
  const metodoPagoTexto = {
    debito: 'Tarjeta de Debito',
    credito: 'Tarjeta de Credito',
    paypal: 'PayPal',
  }[metodo_pago] || metodo_pago;

  // Construir mensaje
  const mensaje = `
*CONFIRMACION DE COMPRA*
Sistema TicketMaster - CUTonala

Hola, *${nombre}*. Tu compra ha sido confirmada exitosamente.

*DETALLES DEL EVENTO*
Evento: ${evento_nombre}
Tipo: ${evento_tipo.charAt(0).toUpperCase() + evento_tipo.slice(1)}
Ubicacion: ${ubicacion}
Fecha y Hora: ${fechaFormateada}

*DETALLES DE LA COMPRA*
Cantidad de boletos: ${cantidad}
Metodo de pago: ${metodoPagoTexto}
Total pagado: $${parseFloat(total).toFixed(2)} MXN

*CODIGO DE CONFIRMACION*
${codigo_confirmacion}

Presenta este codigo en la entrada del evento como comprobante de compra.

TicketMaster — CUTonala | Pruebas de Software
  `.trim();

  // Formatear numero al estilo wa_id de Mexico
  const formatPhone = (tel) => {
    const digits = tel.replace(/\D/g, '').replace(/^\+/, '');
    if (/^52\d{10}$/.test(digits)) return '521' + digits.slice(2);
    if (/^521\d{10}$/.test(digits)) return digits;
    return digits;
  };
  const toNumber = formatPhone(telefono);

  try {
    // ── PASO 1: Enviar mensaje de texto ──────────────────────────────────────
    const textResponse = await axios.post(
      `${WHATSAPP_API_URL}/${phoneNumberId}/messages`,
      {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: toNumber,
        type: 'text',
        text: { preview_url: false, body: mensaje },
      },
      { headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' } }
    );
    console.log('[WhatsApp] Mensaje de texto enviado:', textResponse.data);

    // ── PASO 2: Generar QR como PNG temporal ─────────────────────────────────
    const qrText = `${codigo_confirmacion}|${evento_nombre}|${cantidad} boleto(s)|$${parseFloat(total).toFixed(2)} MXN`;
    const qrPath = path.join(__dirname, `../../qr_${codigo_confirmacion}.png`);

    await QRCode.toFile(qrPath, qrText, {
      width: 400,
      margin: 2,
      color: { dark: '#0a0a0a', light: '#ffffff' },
    });
    console.log('[WhatsApp] QR generado en:', qrPath);

    // ── PASO 3: Subir imagen QR a Meta ────────────────────────────────────────
    const FormData = require('form-data');
    const form = new FormData();
    form.append('messaging_product', 'whatsapp');
    form.append('type', 'image/png');
    form.append('file', fs.createReadStream(qrPath), {
      filename: `boleto_${codigo_confirmacion}.png`,
      contentType: 'image/png',
    });

    const uploadResponse = await axios.post(
      `${WHATSAPP_API_URL}/${phoneNumberId}/media`,
      form,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          ...form.getHeaders(),
        },
      }
    );

    const mediaId = uploadResponse.data?.id;
    console.log('[WhatsApp] QR subido, media_id:', mediaId);

    // ── PASO 4: Enviar imagen QR como mensaje ─────────────────────────────────
    if (mediaId) {
      await axios.post(
        `${WHATSAPP_API_URL}/${phoneNumberId}/messages`,
        {
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to: toNumber,
          type: 'image',
          image: {
            id: mediaId,
            caption: `Codigo QR de acceso — ${codigo_confirmacion}`,
          },
        },
        { headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' } }
      );
      console.log('[WhatsApp] QR enviado exitosamente.');
    }

    // ── PASO 5: Limpiar archivo temporal ─────────────────────────────────────
    try { fs.unlinkSync(qrPath); } catch (_) {}

    return {
      success: true,
      message_id: textResponse.data?.messages?.[0]?.id,
      provider: 'meta_cloud_api',
      qr_enviado: !!mediaId,
    };

  } catch (error) {
    const errorData = error.response?.data || error.message;
    console.error('[WhatsApp] Error al enviar mensaje:', errorData);
    // Limpiar QR temporal si existe
    const qrPath = path.join(__dirname, `../../qr_${codigo_confirmacion}.png`);
    try { fs.unlinkSync(qrPath); } catch (_) {}
    return {
      success: false,
      error: 'WHATSAPP_SEND_ERROR',
      message: 'No se pudo enviar el mensaje de WhatsApp.',
      details: errorData,
    };
  }
};

/**
 * Modo simulacion: cuando no hay credenciales configuradas
 * Imprime el mensaje en consola para pruebas
 */
const simulateSend = (data) => {
  console.log('\n========================================');
  console.log('[WhatsApp SIMULADO] Mensaje que se enviaria:');
  console.log(`Destinatario: ${data.telefono}`);
  console.log(`Nombre: ${data.nombre}`);
  console.log(`Evento: ${data.evento_nombre} (${data.evento_tipo})`);
  console.log(`Ubicacion: ${data.ubicacion}`);
  console.log(`Fecha: ${data.fecha_hora}`);
  console.log(`Boletos: ${data.cantidad}`);
  console.log(`Pago: ${data.metodo_pago} - $${data.total} MXN`);
  console.log(`Codigo: ${data.codigo_confirmacion}`);
  console.log('========================================\n');

  return {
    success: true,
    simulated: true,
    message: 'Mensaje simulado (configurar WHATSAPP_ACCESS_TOKEN en .env para envio real)',
    provider: 'simulacion',
  };
};

module.exports = { sendTicket };