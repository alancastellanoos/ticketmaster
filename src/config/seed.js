'use strict';
const bcrypt = require('bcryptjs');
const { sequelize, User, Evento, Funcion } = require('../models');

const RECINTOS = {
  cineteca:   'Cineteca CUTonala',
  auditorio1: 'Auditorio 1 — CUTonala',
  auditorio2: 'Auditorio 2 — CUTonala',
  auditorio3: 'Auditorio 3 — CUTonala',
  aula4:      'Aula Amplia 4 — CUTonala',
  aula5:      'Aula Amplia 5 — CUTonala',
  explanada:  'Explanada de Aulas Amplias — CUTonala',
  oasis:      'Oasis CUTonala',
};

// Dias laborales proximos (lunes a viernes, sin festivos)
const FESTIVOS_2026 = [
  '2026-01-01','2026-02-02','2026-03-16','2026-04-02','2026-04-03',
  '2026-05-01','2026-09-16','2026-11-02','2026-11-16','2026-12-25',
];

function esDiaLaboral(fecha) {
  const d = new Date(fecha);
  const dia = d.getDay();
  const ds  = d.toISOString().slice(0, 10);
  return dia !== 0 && dia !== 6 && !FESTIVOS_2026.includes(ds);
}

function proximoLaborable(diasDesdeHoy) {
  const d = new Date();
  d.setHours(10, 0, 0, 0);
  let count = 0;
  while (count < diasDesdeHoy) {
    d.setDate(d.getDate() + 1);
    if (esDiaLaboral(d)) count++;
  }
  return new Date(d);
}

async function seed() {
  await sequelize.sync({ force: true });
  console.log('[Seed] Base de datos sincronizada.');

  // ── USUARIOS ──────────────────────────────────────────────────────
  const hashedPwd   = await bcrypt.hash('Test1@bc', 12);
  const hashedAdmin = await bcrypt.hash('Admin1@bc', 12);

  await User.create({
    nombre: 'Alumno Prueba',
    correo: 'alumno@cutonal.udg.mx',
    password: hashedPwd,
    curp: 'ABCD900101HDFRRJL01',
    telefono: '+523317480989',
  });
  console.log('[Seed] Usuario de prueba: alumno@cutonal.udg.mx / Test1@bc');

  await User.create({
    nombre: 'Administrador',
    correo: 'admin@cutonal.udg.mx',
    password: hashedAdmin,
    es_admin: true,
  });
  console.log('[Seed] Admin: admin@cutonal.udg.mx / Admin1@bc');

  // ── EVENTOS DE TEATRO (Auditorios) ────────────────────────────────
  const eventos = [

    // TEATRO
    {
      nombre: 'Noche de Monologos Universitarios',
      tipo: 'teatro',
      descripcion: 'Estudiantes de Artes Escenicas presentan sus mejores monologos originales. Entrada libre para alumnos CUTonala.',
      ubicacion: RECINTOS.auditorio1,
      fecha_hora: proximoLaborable(5),
      capacidad_total: 150,
      precio: 0,
      max_boletos_por_usuario: 2,
      imagen_url: 'https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?w=800&q=80',
    },
    {
      nombre: 'Festival de Teatro Estudiantil 2026',
      tipo: 'teatro',
      descripcion: 'Tres obras cortas presentadas por los talleres de teatro de CUTonala. Celebrando el dia del teatro universitario.',
      ubicacion: RECINTOS.auditorio2,
      fecha_hora: proximoLaborable(8),
      capacidad_total: 200,
      precio: 30,
      max_boletos_por_usuario: 4,
      imagen_url: 'https://images.unsplash.com/photo-1503095396549-807759245b35?w=800&q=80',
    },
    {
      nombre: 'Obra: La Casa de Bernarda Alba',
      tipo: 'teatro',
      descripcion: 'Clasico de Federico Garcia Lorca interpretado por el grupo de teatro de la carrera de Letras Hispanicas.',
      ubicacion: RECINTOS.auditorio1,
      fecha_hora: proximoLaborable(12),
      capacidad_total: 150,
      precio: 50,
      max_boletos_por_usuario: 4,
      imagen_url: 'https://images.unsplash.com/photo-1460723237483-7a6dc9d0b212?w=800&q=80',
    },
    {
      nombre: 'Conferencia: Inteligencia Artificial en el Arte',
      tipo: 'teatro',
      descripcion: 'Ponencia magistral sobre el impacto de la IA en las artes visuales y escenicas. Ponente: Dr. Jorge Mendoza.',
      ubicacion: RECINTOS.auditorio3,
      fecha_hora: proximoLaborable(6),
      capacidad_total: 300,
      precio: 0,
      max_boletos_por_usuario: 2,
      imagen_url: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=800&q=80',
    },
    {
      nombre: 'Concierto de Musica Electroacustica',
      tipo: 'teatro',
      descripcion: 'Estudiantes de Ingenieria en Computacion y Musica presentan composiciones electroacusticas originales.',
      ubicacion: RECINTOS.explanada,
      fecha_hora: proximoLaborable(15),
      capacidad_total: 500,
      precio: 40,
      max_boletos_por_usuario: 6,
      imagen_url: 'https://images.unsplash.com/photo-1514306191717-452ec28c7814?w=800&q=80',
    },

    // CINE
    {
      nombre: 'Ciclo de Cine: Kubrick Completo',
      tipo: 'cine',
      descripcion: '2001: Odisea del Espacio en formato restaurado 4K. Primera pelicula del ciclo dedicado a Stanley Kubrick.',
      ubicacion: RECINTOS.cineteca,
      fecha_hora: proximoLaborable(3),
      capacidad_total: 80,
      precio: 25,
      max_boletos_por_usuario: 4,
      imagen_url: 'https://images.unsplash.com/photo-1478720568477-152d9b164e26?w=800&q=80',
    },
    {
      nombre: 'Muestra de Cortometrajes CUTonala 2026',
      tipo: 'cine',
      descripcion: 'Proyeccion de los mejores cortometrajes producidos por alumnos de Comunicacion y Artes Audiovisuales este semestre.',
      ubicacion: RECINTOS.cineteca,
      fecha_hora: proximoLaborable(7),
      capacidad_total: 80,
      precio: 0,
      max_boletos_por_usuario: 2,
      imagen_url: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=800&q=80',
    },
    {
      nombre: 'Cine Debate: Roma de Alfonso Cuaron',
      tipo: 'cine',
      descripcion: 'Proyeccion seguida de debate academico. Moderado por el Depto. de Ciencias Sociales y Humanidades.',
      ubicacion: RECINTOS.cineteca,
      fecha_hora: proximoLaborable(10),
      capacidad_total: 80,
      precio: 20,
      max_boletos_por_usuario: 4,
      imagen_url: 'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?w=800&q=80',
    },
    {
      nombre: 'Festival Ghibli: El Viaje de Chihiro',
      tipo: 'cine',
      descripcion: 'Noche de animacion japonesa. Proyeccion especial del clasico de Hayao Miyazaki en version original subtitulada.',
      ubicacion: RECINTOS.cineteca,
      fecha_hora: proximoLaborable(14),
      capacidad_total: 80,
      precio: 35,
      max_boletos_por_usuario: 4,
      imagen_url: 'https://images.unsplash.com/photo-1563089145-599997674d42?w=800&q=80',
    },
    {
      nombre: 'Cine al Aire Libre: Nostalgia del Futuro',
      tipo: 'cine',
      descripcion: 'Proyeccion nocturna en la explanada. Trae tu cobija. Pelicula sorpresa seleccionada por votacion estudiantil.',
      ubicacion: RECINTOS.explanada,
      fecha_hora: proximoLaborable(18),
      capacidad_total: 300,
      precio: 30,
      max_boletos_por_usuario: 6,
      imagen_url: 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=800&q=80',
    },

    // MUSEO / EXPOSICION
    {
      nombre: 'Exposicion: Arte Digital Generativo',
      tipo: 'museo',
      descripcion: 'Muestra de obras creadas con algoritmos e inteligencia artificial por estudiantes de Ing. en Computacion y Multimedia.',
      ubicacion: RECINTOS.aula4,
      fecha_hora: proximoLaborable(4),
      capacidad_total: 60,
      precio: 0,
      max_boletos_por_usuario: 3,
      imagen_url: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=800&q=80',
    },
    {
      nombre: 'Galeria: Fotografia Urbana de Tonala',
      tipo: 'museo',
      descripcion: 'Exposicion fotografica itinerante que documenta la arquitectura y vida cotidiana del municipio de Tonala, Jalisco.',
      ubicacion: RECINTOS.oasis,
      fecha_hora: proximoLaborable(9),
      capacidad_total: 100,
      precio: 15,
      max_boletos_por_usuario: 4,
      imagen_url: 'https://images.unsplash.com/photo-1500051638674-ff996a0ec29e?w=800&q=80',
    },
    {
      nombre: 'Taller: Ceramica Tapatia Contemporanea',
      tipo: 'museo',
      descripcion: 'Taller practico de ceramica con enfoque en tecnicas artesanales de Jalisco. Materiales incluidos. Cupo limitado.',
      ubicacion: RECINTOS.aula5,
      fecha_hora: proximoLaborable(11),
      capacidad_total: 25,
      precio: 80,
      max_boletos_por_usuario: 1,
      imagen_url: 'https://images.unsplash.com/photo-1541961017774-22349e4a1262?w=800&q=80',
    },
    {
      nombre: 'Noche de Museos CUTonala',
      tipo: 'museo',
      descripcion: 'Recorrido nocturno por las instalaciones artisticas del campus. Activaciones, performance y arte interactivo.',
      ubicacion: RECINTOS.explanada,
      fecha_hora: proximoLaborable(16),
      capacidad_total: 400,
      precio: 0,
      max_boletos_por_usuario: 4,
      imagen_url: 'https://images.unsplash.com/photo-1531243269054-5ebf6f34081e?w=800&q=80',
    },
    {
      nombre: 'Cosmos: Exposicion de Astronomia',
      tipo: 'museo',
      descripcion: 'El Departamento de Matematicas y Fisica presenta una exposicion interactiva sobre el universo observable.',
      ubicacion: RECINTOS.auditorio3,
      fecha_hora: proximoLaborable(20),
      capacidad_total: 200,
      precio: 25,
      max_boletos_por_usuario: 4,
      imagen_url: 'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?w=800&q=80',
    },
    {
      nombre: 'Feria del Libro Universitario 2026',
      tipo: 'museo',
      descripcion: 'Presentaciones de libros, firmas de autores y stands editoriales. Acceso libre con boleto de registro.',
      ubicacion: RECINTOS.oasis,
      fecha_hora: proximoLaborable(22),
      capacidad_total: 500,
      precio: 0,
      max_boletos_por_usuario: 2,
      imagen_url: 'https://images.unsplash.com/photo-1519197924294-4ba991a11128?w=800&q=80',
    },
  ];

  // ── CREAR EVENTOS Y FUNCIONES ─────────────────────────────────────
  for (const ev of eventos) {
    const evento = await Evento.create({
      nombre:                 ev.nombre,
      tipo:                   ev.tipo,
      descripcion:            ev.descripcion,
      ubicacion:              ev.ubicacion,
      fecha_hora:             ev.fecha_hora,
      capacidad_total:        ev.capacidad_total,
      boletos_disponibles:    ev.capacidad_total,
      precio:                 ev.precio,
      max_boletos_por_usuario:ev.max_boletos_por_usuario,
      imagen_url:             ev.imagen_url,
      activo:                 true,
    });

    // Funciones para Cine y Museo (multiples horarios)
    if (ev.tipo === 'cine' || ev.tipo === 'museo') {
      const horarios = ev.tipo === 'cine'
        ? [10, 13, 16, 19]  // 4 funciones al dia
        : [10, 12, 15, 17]; // exposicion en 4 turnos

      // Crear funciones para los proximos 30 dias laborales
      let diasContados = 0;
      const fechaBase = new Date();
      fechaBase.setHours(0, 0, 0, 0);

      while (diasContados < 30) {
        fechaBase.setDate(fechaBase.getDate() + 1);
        if (!esDiaLaboral(fechaBase)) continue;
        diasContados++;

        for (const hora of horarios) {
          const fechaFuncion = new Date(fechaBase);
          fechaFuncion.setHours(hora, 0, 0, 0);
          await Funcion.create({
            evento_id:           evento.id,
            fecha_hora:          fechaFuncion,
            capacidad_total:     ev.capacidad_total,
            boletos_disponibles: ev.capacidad_total,
          });
        }
      }

      console.log(`[Seed] ${ev.nombre} — funciones creadas`);
    } else {
      console.log(`[Seed] ${ev.nombre}`);
    }
  }

  console.log('\n[Seed] ✓ Base de datos lista con eventos de CUTonala');
  console.log('[Seed] Usuario: alumno@cutonal.udg.mx / Test1@bc');
  console.log('[Seed] Admin:   admin@cutonal.udg.mx / Admin1@bc');
  process.exit(0);
}

seed().catch(err => {
  console.error('[Seed] Error:', err);
  process.exit(1);
});