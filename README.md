# TicketMaster — Sistema de Venta de Boletos
**Pruebas de Software — Dr. Gabriel Navarro Salcedo**
Centro Universitario de Tonalá, Universidad de Guadalajara

---

## Stack Tecnico

| Capa       | Tecnologia                          |
|------------|-------------------------------------|
| Backend    | Node.js + Express                   |
| Arquitectura | Model–Service–Controller–Routes  |
| Base de datos | SQLite + Sequelize (ORM)        |
| Autenticacion | JWT + bcryptjs (hashing)        |
| Frontend   | HTML/CSS/JS Vanilla (sin framework) |
| WhatsApp   | Meta Cloud API (axios)              |

---

## Instalacion y Ejecucion

```bash
# 1. Instalar dependencias
npm install

# 2. Configurar variables de entorno
cp .env .env.local   # edita los valores de WhatsApp

# 3. Cargar datos de prueba
npm run seed

# 4. Iniciar servidor
npm start
# o en modo desarrollo con hot-reload:
npm run dev
```

Servidor disponible en: **http://localhost:3000**

---

## Credenciales de Prueba (post-seed)

| Campo      | Valor                        |
|------------|------------------------------|
| Correo     | `alumno@cutonal.udg.mx`      |
| Contrasena | `Test1@bc`                   |
| CURP       | `ABCD900101HDFRRLJ01`        |

---

## Reglas de Validacion Implementadas

### Campo Usuario / CURP (20 caracteres)

```
Formato: [4 Letras][6 Numeros][1 Letra][2 Letras][3 Letras/Nums][2 Letras Estado][1 Numero]
RegEx:   /^[A-Z]{4}[0-9]{6}[A-Z]{1}[A-Z]{2}[A-Z0-9]{3}[A-Z]{2}[0-9]{1}$/

Valido:   ABCD900101HDFRRLJ01
Invalido: abcd900101hdfrl01     (minusculas)
Invalido: ABCD900101HDFRRL 01   (espacio)
Invalido: #ABCD900101HDFRRLJ01  (inicia con especial)
```

### Campo Contrasena (8 caracteres exactos)

```
RegEx: /^(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9])(?=.*[@#$%&!*?^()])[A-Za-z0-9@#$%&!*?^()]{8}$/

Requiere: 1 mayuscula + 1 minuscula + 1 numero + 1 especial
Valido:   Abc123$%  |  QwErTy9!
Invalido: abc12345  (falta mayuscula y especial)
Invalido: ABC123!@  (falta minuscula)
```

---

## Endpoints de la API

### Autenticacion
| Metodo | Ruta              | Descripcion                    |
|--------|-------------------|--------------------------------|
| POST   | /api/auth/register | Registrar nuevo usuario       |
| POST   | /api/auth/login    | Iniciar sesion                |
| GET    | /api/auth/me       | Obtener usuario actual (JWT)  |

### Eventos
| Metodo | Ruta                | Descripcion                       |
|--------|---------------------|-----------------------------------|
| GET    | /api/eventos        | Listar todos (filtro: ?tipo=...)  |
| GET    | /api/eventos/:id    | Detalle de un evento              |

### Compras
| Metodo | Ruta                    | Descripcion              |
|--------|-------------------------|--------------------------|
| POST   | /api/compras            | Realizar compra          |
| GET    | /api/compras/mis-compras | Historial del usuario   |

### Validacion standalone (para pruebas del profesor)
| Metodo | Ruta                  | Body           |
|--------|-----------------------|----------------|
| POST   | /api/validar/curp     | `{ "curp": "..." }` |
| POST   | /api/validar/password | `{ "password": "..." }` |

---

## Configuracion de WhatsApp (Meta Cloud API)

Edita el archivo `.env`:

```env
WHATSAPP_ACCESS_TOKEN=EAAxxxx...   # Token de la app en Meta Developers
WHATSAPP_PHONE_NUMBER_ID=12345678  # ID del numero de telefono registrado
WHATSAPP_API_VERSION=v18.0
```

**Sin token configurado:** el sistema funciona en modo simulacion — el mensaje que se enviaria se imprime en la consola del servidor.

### Pasos para obtener credenciales:
1. Ir a https://developers.facebook.com
2. Crear una App → Agregar producto: WhatsApp
3. En WhatsApp > Getting Started, copiar el Access Token temporal
4. Copiar el Phone Number ID del numero de prueba
5. Agregar tu numero como numero de prueba autorizado

---

## Tabla de Errores y Soluciones (para entrega)

| Error Code              | Causa                                   | Solucion                              | HTTP |
|-------------------------|-----------------------------------------|---------------------------------------|------|
| MISSING_FIELDS          | Faltan campos en el request             | Enviar identifier y password          | 400  |
| INVALID_CURP_FORMAT     | CURP no cumple el regex                 | Verificar formato de 20 caracteres    | 400  |
| INVALID_PASSWORD_FORMAT | Contrasena no cumple las reglas         | Cumplir todos los requisitos          | 400  |
| VALIDATION_ERRORS       | Errores multiples en el body            | Ver campo "details" del response      | 400  |
| USER_NOT_FOUND          | Correo/CURP no registrado               | Verificar datos o registrarse         | 401  |
| INVALID_CREDENTIALS     | Contrasena incorrecta                   | Verificar contrasena                  | 401  |
| ACCOUNT_LOCKED          | Demasiados intentos fallidos            | Esperar 15 minutos                    | 423  |
| TOKEN_EXPIRED           | JWT vencido                             | Hacer login nuevamente                | 401  |
| INVALID_TOKEN           | JWT malformado                          | Hacer login nuevamente                | 401  |
| EMAIL_ALREADY_EXISTS    | Correo ya registrado                    | Usar otro correo o hacer login        | 409  |
| CURP_ALREADY_EXISTS     | CURP ya registrado                      | Verificar CURP o hacer login          | 409  |
| EVENT_NOT_FOUND         | Evento no existe o inactivo             | Verificar ID del evento               | 404  |
| EVENT_EXPIRED           | Evento ya paso                          | Seleccionar evento futuro             | 400  |
| INSUFFICIENT_TICKETS    | No hay boletos suficientes              | Reducir cantidad o elegir otro evento | 409  |
| MAX_TICKETS_EXCEEDED    | Se supera el limite por usuario         | Reducir cantidad de boletos           | 400  |
| RATE_LIMIT_EXCEEDED     | Demasiados intentos de login por IP     | Esperar 15 minutos                    | 429  |
| SERVER_ERROR            | Error interno del servidor              | Ver logs del servidor                 | 500  |
| WHATSAPP_SEND_ERROR     | Fallo al enviar WhatsApp                | Verificar token y numero en .env      | -    |

---

## Estructura del Proyecto

```
ticketmaster/
├── src/
│   ├── app.js                  # Entry point Express
│   ├── config/
│   │   ├── database.js         # Sequelize + SQLite
│   │   └── seed.js             # Datos de prueba
│   ├── models/
│   │   ├── index.js            # Asociaciones + sync
│   │   ├── User.js
│   │   ├── Evento.js
│   │   └── Transaccion.js
│   ├── controllers/
│   │   ├── authController.js   # Login, Register, Me
│   │   ├── eventosController.js
│   │   └── ticketsController.js # Compra + historial
│   ├── middlewares/
│   │   ├── validation.js       # CURP regex, password regex, middlewares
│   │   └── auth.js             # JWT verification
│   ├── routes/
│   │   └── index.js            # Todas las rutas
│   └── services/
│       └── whatsappService.js  # Meta Cloud API + modo simulacion
├── public/
│   ├── index.html              # Login / Registro
│   ├── css/styles.css          # Estilos minimalistas B&N
│   └── pages/dashboard.html   # App principal
├── .env                        # Variables de entorno
├── package.json
└── README.md
```
