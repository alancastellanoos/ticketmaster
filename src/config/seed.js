require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const { syncDatabase, Evento, Funcion, User } = require('../models');
const bcrypt = require('bcryptjs');

const seed = async () => {
  await syncDatabase();
  console.log('[Seed] Iniciando carga de datos de prueba...');


  const existeUser = await User.findOne({ where: { correo: 'alumno@cutonal.udg.mx' } });
  if (!existeUser) {
    const hashedPwd = await bcrypt.hash('Test1@bc', 12);
    await User.create({
      nombre: 'Alumno Prueba',
      correo: 'alumno@cutonal.udg.mx',
      password: hashedPwd,
      curp: 'ABCD900101HDFRRLJ01',
      telefono: '+521234567890',
    });
    console.log('[Seed] Usuario de prueba creado: alumno@cutonal.udg.mx / Test1@bc');
  }

  // Eventos
  const eventos = [
    // TEATRO
    {
      nombre: 'El Fantasma de la Opera',
      tipo: 'teatro',
      descripcion: 'El clasico musical de Andrew Lloyd Webber en una produccion impactante.',
      ubicacion: 'Teatro Diana, Guadalajara',
      fecha_hora: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      capacidad_total: 800,
      boletos_disponibles: 342,
      precio: 850.00,
      max_boletos_por_usuario: 4,
    },
    {
      nombre: 'Hamlet - Compania Nacional de Teatro',
      tipo: 'teatro',
      descripcion: 'La tragedia de Shakespeare interpretada por la Compania Nacional.',
      ubicacion: 'Teatro Degollado, Guadalajara',
      fecha_hora: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      capacidad_total: 1200,
      boletos_disponibles: 890,
      precio: 650.00,
      max_boletos_por_usuario: 6,
    },
    // CINE
    {
      nombre: 'Estreno: Arquitectura del Tiempo',
      tipo: 'cine',
      descripcion: 'El nuevo thriller de ciencia ficcion del director premiado en Cannes.',
      ubicacion: 'Cinemex VIP Andares, Zapopan',
      fecha_hora: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      capacidad_total: 120,
      boletos_disponibles: 47,
      precio: 180.00,
      max_boletos_por_usuario: 8,
    },
    {
      nombre: 'Funcion Especial: 2001 Odisea del Espacio',
      tipo: 'cine',
      descripcion: 'Proyeccion remasterizada 4K del clasico de Stanley Kubrick.',
      ubicacion: 'Cineforo Universidad de Guadalajara',
      fecha_hora: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
      capacidad_total: 200,
      boletos_disponibles: 134,
      precio: 95.00,
      max_boletos_por_usuario: 4,
    },
    // MUSEO
    {
      nombre: 'Exposicion: Frida Kahlo - El Universo',
      tipo: 'museo',
      descripcion: 'La exposicion itinerante mas completa sobre la obra y vida de Frida Kahlo.',
      ubicacion: 'Museo de Arte de Zapopan (MAZ)',
      fecha_hora: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
      capacidad_total: 300,
      boletos_disponibles: 215,
      precio: 120.00,
      max_boletos_por_usuario: 10,
    },
    {
      nombre: 'Noche de Museos: Arte Contemporaneo',
      tipo: 'museo',
      descripcion: 'Visita nocturna guiada por las colecciones permanentes y temporales.',
      ubicacion: 'Instituto Cultural Cabanas, Guadalajara',
      fecha_hora: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
      capacidad_total: 150,
      boletos_disponibles: 89,
      precio: 75.00,
      max_boletos_por_usuario: 6,
    },
    // TEATRO - adicionales
    {
      nombre: 'Chicago: El Musical',
      tipo: 'teatro',
      descripcion: 'El icónico musical de Broadway llega a Guadalajara con un elenco de primer nivel.',
      ubicacion: 'Teatro Diana, Guadalajara',
      fecha_hora: new Date(Date.now() + 9 * 24 * 60 * 60 * 1000),
      capacidad_total: 900,
      boletos_disponibles: 520,
      precio: 950.00,
      max_boletos_por_usuario: 4,
    },
    {
      nombre: 'La Casa de Bernarda Alba',
      tipo: 'teatro',
      descripcion: 'La obra cumbre de Federico Garcia Lorca en montaje de la Compania de Teatro UdeG.',
      ubicacion: 'Teatro Experimental, CUTonala',
      fecha_hora: new Date(Date.now() + 6 * 24 * 60 * 60 * 1000),
      capacidad_total: 200,
      boletos_disponibles: 143,
      precio: 120.00,
      max_boletos_por_usuario: 6,
    },
    {
      nombre: 'Wicked: La Historia No Contada',
      tipo: 'teatro',
      descripcion: 'El espectacular musical sobre las brujas de Oz en una produccion internacional.',
      ubicacion: 'Auditorio Telmex, Guadalajara',
      fecha_hora: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000),
      capacidad_total: 3500,
      boletos_disponibles: 1240,
      precio: 1200.00,
      max_boletos_por_usuario: 4,
    },
    // CINE - adicionales
    {
      nombre: 'Ciclo Kubrick: El Resplandor',
      tipo: 'cine',
      descripcion: 'Proyeccion especial restaurada del clasico de terror psicologico.',
      ubicacion: 'Cineforo Universidad de Guadalajara',
      fecha_hora: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000),
      capacidad_total: 180,
      boletos_disponibles: 95,
      precio: 80.00,
      max_boletos_por_usuario: 6,
    },
    {
      nombre: 'Premiere: Marea Roja',
      tipo: 'cine',
      descripcion: 'Premiere regional del thriller de suspenso mas esperado del año.',
      ubicacion: 'Cinepolis VIP Galerías, Guadalajara',
      fecha_hora: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
      capacidad_total: 80,
      boletos_disponibles: 22,
      precio: 220.00,
      max_boletos_por_usuario: 2,
    },
    {
      nombre: 'Animacion Japonesa: Studio Ghibli Fest',
      tipo: 'cine',
      descripcion: 'Maraton de las mejores peliculas del Studio Ghibli en pantalla grande.',
      ubicacion: 'Cinemex Patria, Guadalajara',
      fecha_hora: new Date(Date.now() + 8 * 24 * 60 * 60 * 1000),
      capacidad_total: 250,
      boletos_disponibles: 188,
      precio: 140.00,
      max_boletos_por_usuario: 8,
    },
    {
      nombre: 'Cine al Aire Libre: Roma',
      tipo: 'cine',
      descripcion: 'Proyeccion gratuita de la pelicula ganadora del Oscar bajo las estrellas.',
      ubicacion: 'Plaza Fundadores, Tonala',
      fecha_hora: new Date(Date.now() + 12 * 24 * 60 * 60 * 1000),
      capacidad_total: 500,
      boletos_disponibles: 412,
      precio: 50.00,
      max_boletos_por_usuario: 10,
    },
    // MUSEO - adicionales
    {
      nombre: 'Dinosaurios: La Era Mesozoica',
      tipo: 'museo',
      descripcion: 'Exposicion interactiva con replicas a escala real de dinosaurios del Jurasico.',
      ubicacion: 'Museo Regional de Guadalajara',
      fecha_hora: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      capacidad_total: 400,
      boletos_disponibles: 267,
      precio: 90.00,
      max_boletos_por_usuario: 10,
    },
    {
      nombre: 'El Arte de Diego Rivera',
      tipo: 'museo',
      descripcion: 'Coleccion privada de murales y obras de caballete del muralista mexicano.',
      ubicacion: 'Museo de las Artes UdeG, Guadalajara',
      fecha_hora: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
      capacidad_total: 200,
      boletos_disponibles: 175,
      precio: 85.00,
      max_boletos_por_usuario: 8,
    },
    {
      nombre: 'Cosmos: Una Odisea del Universo',
      tipo: 'museo',
      descripcion: 'Exposicion inmersiva sobre el universo, los planetas y la exploracion espacial.',
      ubicacion: 'Planetario de Guadalajara',
      fecha_hora: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
      capacidad_total: 120,
      boletos_disponibles: 98,
      precio: 110.00,
      max_boletos_por_usuario: 6,
    },
    {
      nombre: 'Fotografia Urbana: Miradas de Mexico',
      tipo: 'museo',
      descripcion: 'Exposicion colectiva de 40 fotografos mexicanos sobre la vida urbana contemporanea.',
      ubicacion: 'Centro Cultural de Tonala',
      fecha_hora: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      capacidad_total: 180,
      boletos_disponibles: 155,
      precio: 60.00,
      max_boletos_por_usuario: 10,
    },
  ];

  // Dias festivos 2026 (para no generar funciones en estos dias)
  const FESTIVOS_2026 = ['2026-01-01','2026-02-02','2026-03-16','2026-04-02','2026-04-03',
    '2026-05-01','2026-09-16','2026-11-02','2026-11-16','2026-12-25'];

  const esDiaValido = (fecha) => {
    const d = new Date(fecha);
    const dia = d.getDay();
    const str = d.toISOString().slice(0, 10);
    return dia !== 0 && dia !== 6 && !FESTIVOS_2026.includes(str);
  };


  const generarFunciones = (diasDesdeHoy, horarios, capacidadPorFuncion, cantDias = 14) => {
    const funciones = [];
    let diasContados = 0;
    let offset = diasDesdeHoy;
    while (diasContados < cantDias) {
      const base = new Date();
      base.setDate(base.getDate() + offset);
      if (esDiaValido(base)) {
        for (const hora of horarios) {
          const [h, m] = hora.split(':');
          const dt = new Date(base);
          dt.setHours(parseInt(h), parseInt(m), 0, 0);
          if (dt > new Date()) {
            funciones.push({ fecha_hora: dt, capacidad_total: capacidadPorFuncion, boletos_disponibles: capacidadPorFuncion });
          }
        }
        diasContados++;
      }
      offset++;
      if (offset > 120) break;
    }
    return funciones;
  };

  for (const eventoData of eventos) {
    const existe = await Evento.findOne({ where: { nombre: eventoData.nombre } });
    if (!existe) {
      const evento = await Evento.create(eventoData);
      console.log(`[Seed] Evento creado: ${eventoData.nombre}`);

      // Generar funciones para cine y museo
      let horariosFunciones = [];
      let diasInicio = 1;
      let capFuncion = 60;
      let numDias = 14;

      if (eventoData.tipo === 'cine') {
        horariosFunciones = ['13:30', '16:00', '18:30', '21:00'];
        capFuncion = Math.floor(eventoData.capacidad_total / 4);
        numDias = 14;
      } else if (eventoData.tipo === 'museo') {
        horariosFunciones = ['10:00', '12:00', '14:00', '16:00', '18:00'];
        capFuncion = Math.floor(eventoData.capacidad_total / 5);
        numDias = 21;
      }

      if (horariosFunciones.length > 0) {
        const funciones = generarFunciones(diasInicio, horariosFunciones, capFuncion, numDias);
        for (const f of funciones) {
          await Funcion.create({ evento_id: evento.id, ...f });
        }
        console.log(`[Seed]   -> ${funciones.length} funciones generadas para ${eventoData.nombre}`);
      }
    }
  }

  console.log('[Seed] Carga de datos completada exitosamente.');
  process.exit(0);
};

seed().catch((err) => {
  console.error('[Seed] Error:', err);
  process.exit(1);
});