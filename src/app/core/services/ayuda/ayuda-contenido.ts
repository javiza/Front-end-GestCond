/**
 * Contenido del tutorial guiado y de las preguntas frecuentes, por rol.
 * Para cambiar un texto solo hay que editar este archivo; no hace falta tocar pantallas.
 */

/**
 * Versión vigente del tutorial. Debe coincidir con `TUTORIAL_VERSION` del backend
 * (src/common/tutorial.ts). Al subirla, todos vuelven a ver el tutorial una vez.
 */
export const TUTORIAL_VERSION = '1';

export type RolAyuda = 'administrador' | 'guardia' | 'locatario' | 'super_admin' | 'publico';

/** Pantalla principal de cada rol: ahí empieza (y se lanza) el tutorial. */
export const RUTA_INICIO_ROL: Record<Exclude<RolAyuda, 'publico'>, string> = {
  administrador: '/gestion-locatarios',
  guardia: '/registros-guardia',
  locatario: '/locatario',
  super_admin: '/super-admin',
};

export interface PasoTour {
  titulo: string;
  texto: string;
  /** Elemento de la pantalla que se resalta. Sin selector (o si no se ve), el paso se muestra al centro. */
  selector?: string;
  /** Alternativa para pantallas angostas, donde el menú lateral está oculto. */
  selectorMovil?: string;
}

export interface Pregunta {
  categoria: string;
  pregunta: string;
  respuesta: string;
  /** Pasos numerados (opcional) para las preguntas de tipo "cómo hago…". */
  pasos?: string[];
}

export const NOMBRE_AYUDA = 'Ayuda';

const PASO_AYUDA: PasoTour = {
  titulo: 'La ayuda siempre está a mano',
  texto:
    'Este botón «?» aparece en todas las pantallas. Ahí encuentras respuestas a las preguntas de uso, un buscador y la opción de repetir este tutorial cuando quieras.',
  selector: '.ayuda-fab',
};

/* ───────────────────────────── TUTORIALES ───────────────────────────── */

export const TOURS: Record<Exclude<RolAyuda, 'publico'>, PasoTour[]> = {
  administrador: [
    {
      titulo: 'Bienvenido a REGISTERIA',
      texto:
        'Este recorrido de un minuto te muestra dónde está cada cosa en el panel del administrador. Puedes salir cuando quieras y repetirlo desde el botón «?».',
    },
    {
      titulo: 'Menú de gestión',
      texto:
        'Todo está agrupado por tema: Comunidad (casas, residentes, vehículos), Equipo y seguridad (guardias, porterías, personal, empresas, trabajos), Seguimiento e informes, y Administración (usuarios, configuración y plan).',
      selector: '.sidebar-menu',
      selectorMovil: '.mobile-menu-btn',
    },
    {
      titulo: 'Por dónde empezar',
      texto:
        'Un buen orden para dejar el condominio funcionando: 1) registra las casas o unidades, 2) agrega a los residentes, 3) crea las porterías y registra a los guardias, 4) revisa los Protocolos de acceso, 5) configura las Comunicaciones.',
    },
    {
      titulo: 'Tu sesión',
      texto:
        'Arriba ves el condominio y la persona con la sesión iniciada. Si administras más de un condominio, desde aquí cambias de uno a otro.',
      selector: 'app-session-info',
    },
    {
      titulo: 'Zona de trabajo',
      texto:
        'Al elegir una opción del menú, el formulario o la lista aparece en esta zona. El título de arriba te recuerda en qué sección estás.',
      selector: '.content-wrapper',
    },
    {
      titulo: 'Tu cuenta y tus datos',
      texto:
        'Abajo del menú están «Derechos de datos» (solicitudes de los titulares), «Mi cuenta» (tus datos y contraseña) y «Cerrar sesión».',
      selector: '.sidebar-footer',
      selectorMovil: '.mobile-menu-btn',
    },
    PASO_AYUDA,
  ],

  guardia: [
    {
      titulo: 'Bienvenido a REGISTERIA',
      texto:
        'Este recorrido te muestra lo que haces en la portería: iniciar tu turno, registrar visitas, hacer rondas y consultar protocolos. Puedes repetirlo desde el botón «?».',
    },
    {
      titulo: 'Menú del guardia',
      texto:
        'Acceso (registrar visitas y ver la lista de visitas), Mi turno (turno actual, observaciones e historial), Rondas y Consulta (protocolos y servicios de comunidad).',
      selector: '.sidebar-menu',
      selectorMovil: '.mobile-menu-btn',
    },
    {
      titulo: 'Primero, inicia tu turno',
      texto:
        'Antes de registrar visitas debes iniciar turno desde «Mi turno › Turno actual». Si tu condominio usa varias porterías, elige la tuya. Al terminar, cierras el turno desde la misma sección.',
    },
    {
      titulo: 'Registrar una visita',
      texto:
        'En «Registrar visita» anotas quién entra. Si la persona trae un código QR de su residente, usa el lector de QR: el sistema valida el horario y registra el ingreso.',
      selector: '.menu-button.destacado',
      selectorMovil: '.mobile-menu-btn',
    },
    {
      titulo: 'Tu sesión',
      texto: 'Aquí ves el condominio y tu usuario. Desde «Mi cuenta» (abajo del menú) cambias tu contraseña.',
      selector: 'app-session-info',
    },
    PASO_AYUDA,
  ],

  locatario: [
    {
      titulo: 'Bienvenido a REGISTERIA',
      texto:
        'Desde aquí autorizas visitas, revisas quién entró a tu casa y administras a tu familia y vehículos. Este recorrido dura menos de un minuto.',
    },
    {
      titulo: 'Tus opciones',
      texto:
        'Cada botón es una tarea: «Visitas e ingresos» para autorizar una visita con código QR, y según tu perfil, los integrantes y vehículos de tu casa, los servicios del condominio y tu cuenta.',
      selector: '.quick-grid',
    },
    {
      titulo: 'Tu sesión',
      texto: 'Arriba ves tu nombre y el condominio. «Mi cuenta» te deja cambiar tus datos y tu contraseña; «Salir» cierra tu sesión.',
      selector: '.topbar',
    },
    {
      titulo: 'Cómo autorizar una visita',
      texto:
        'Entra a «Visitas e ingresos», completa el nombre, el día y la hora de llegada, y se genera un código QR. Envíaselo a tu visita: el guardia lo escanea y el ingreso queda registrado.',
    },
    PASO_AYUDA,
  ],

  super_admin: [
    {
      titulo: 'Bienvenido a REGISTERIA',
      texto: 'Este es el panel de plataforma del super administrador. Desde aquí se gestionará la plataforma completa.',
    },
    {
      titulo: 'Tu cuenta',
      texto: 'Con «Mi cuenta» cambias tus datos y contraseña; con «Salir» cierras la sesión.',
      selector: '.topbar-account',
    },
    PASO_AYUDA,
  ],
};

/* ─────────────────────────── PREGUNTAS FRECUENTES ─────────────────────────── */

const CUENTA: Pregunta[] = [
  {
    categoria: 'Mi cuenta',
    pregunta: '¿Cómo cambio mi contraseña o mis datos?',
    respuesta: 'Desde «Mi cuenta» puedes editar tu nombre y correo, y cambiar tu contraseña.',
    pasos: ['Abre «Mi cuenta» (en el menú o en la barra superior).', 'En «Mis datos» edita lo que necesites, o abre «Cambiar contraseña».', 'Guarda. Se renueva tu sesión automáticamente.'],
  },
  {
    categoria: 'Mi cuenta',
    pregunta: 'Olvidé mi contraseña, ¿qué hago?',
    respuesta:
      'En la pantalla de inicio de sesión usa «Recuperar contraseña». Te enviamos un código de verificación al correo y con él defines una contraseña nueva.',
  },
  {
    categoria: 'Mi cuenta',
    pregunta: '¿Cómo cierro mi sesión?',
    respuesta: 'Usa «Cerrar sesión» (o «Salir» en la versión de locatario). Hazlo siempre que uses un equipo compartido.',
  },
  {
    categoria: 'Mi cuenta',
    pregunta: '¿Cómo repito el tutorial?',
    respuesta: 'Pulsa «Ver tutorial guiado» en la parte superior de esta ventana de ayuda. Puedes hacerlo las veces que quieras.',
  },
  {
    categoria: 'Mi cuenta',
    pregunta: '¿Pueden verme otras personas con mi sesión abierta en otro equipo?',
    respuesta:
      'Tu sesión es personal. Si sospechas que alguien más la usa, cambia tu contraseña en «Mi cuenta»: las sesiones abiertas anteriormente dejan de ser válidas.',
  },
];

const COMUNIDAD: Pregunta[] = [
  {
    categoria: 'Servicios de comunidad',
    pregunta: '¿Qué puedo hacer en «Servicios de comunidad»?',
    respuesta:
      'Es el espacio de convivencia del condominio: Encomiendas, Incidentes, Reservas de espacios comunes, Mantenciones y Emergencias. Cada tipo tiene su historial y recibes tus notificaciones en el mismo lugar.',
  },
];

export const FAQ: Record<RolAyuda, Pregunta[]> = {
  publico: [
    {
      categoria: 'Ingreso',
      pregunta: '¿Cómo inicio sesión?',
      respuesta: 'Escribe el correo y la contraseña que te entregó tu administrador y pulsa «Ingresar». Cada persona ve solo las opciones de su rol.',
    },
    {
      categoria: 'Ingreso',
      pregunta: 'Olvidé mi contraseña',
      respuesta: 'Usa «Recuperar contraseña»: te enviamos un código al correo para definir una nueva.',
    },
    {
      categoria: 'Ingreso',
      pregunta: '¿Cómo registro mi condominio?',
      respuesta:
        'Si administras un condominio nuevo, usa la opción de registro: cargas los datos del condominio y los tuyos como administrador, aceptas el tratamiento de datos y comienzas con tu plan.',
    },
    {
      categoria: 'Ingreso',
      pregunta: 'No tengo usuario',
      respuesta: 'Tu usuario lo crea el administrador de tu condominio. Pídele que te registre y te entregue tus datos de acceso.',
    },
  ],

  administrador: [
    {
      categoria: 'Primeros pasos',
      pregunta: '¿Por dónde empiezo a configurar el condominio?',
      respuesta: 'Sigue este orden para que todo funcione desde el primer día:',
      pasos: [
        'Comunidad › Casas: registra las propiedades.',
        'Comunidad › Residentes: agrega a las personas y asócialas a su casa.',
        'Equipo y seguridad › Guardias: crea las porterías y registra a los guardias.',
        'Configuración › Protocolos de acceso: define las instrucciones y emergencias que verán los guardias.',
        'Configuración › Comunicaciones: conecta correo y WhatsApp, y haz una prueba.',
      ],
    },
    {
      categoria: 'Primeros pasos',
      pregunta: '¿Cómo cambio cómo se llaman las unidades (casas, departamentos…)?',
      respuesta: 'En Comunidad › «Tipo de propiedad» eliges el nombre que usa tu condominio. Todos los textos de la aplicación se adaptan a ese nombre.',
    },
    {
      categoria: 'Casas y residentes',
      pregunta: '¿Cómo agrego una casa?',
      respuesta: 'Menú Comunidad › Casas › «Agregar casa».',
      pasos: ['Completa la identificación de la propiedad.', 'Guarda.', 'Aparecerá en «Lista casas», donde puedes editarla o eliminarla.'],
    },
    {
      categoria: 'Casas y residentes',
      pregunta: '¿Cómo agrego un residente y lo asocio a una casa?',
      respuesta: 'Menú Comunidad › Residentes › «Agregar residente».',
      pasos: ['Escribe nombre, RUT y datos de contacto.', 'Elige la casa a la que pertenece.', 'Indica si es el dueño de la casa: solo el dueño podrá administrar a su familia y vehículos desde su sesión.', 'Guarda.'],
    },
    {
      categoria: 'Casas y residentes',
      pregunta: '¿Cómo registro familiares y vehículos?',
      respuesta:
        'Los familiares se gestionan en Comunidad › Residentes › «Familiares». Los vehículos en Comunidad › Vehículos › «Agregar vehículo». También el dueño de cada casa puede hacerlo desde su propia sesión.',
    },
    {
      categoria: 'Casas y residentes',
      pregunta: '¿Cómo busco, edito o elimino un registro?',
      respuesta:
        'Cada sección tiene una «Lista» con buscador y paginación. En la fila del registro están las acciones de editar y eliminar. Eliminar pide confirmación.',
    },
    {
      categoria: 'Equipo y seguridad',
      pregunta: '¿Cómo registro a un guardia?',
      respuesta: 'Menú Equipo y seguridad › Guardias › «Agregar guardia».',
      pasos: ['Completa sus datos y asígnale una cuenta de acceso.', 'Guarda.', 'El guardia inicia sesión con ese usuario y desde su panel inicia su turno.'],
    },
    {
      categoria: 'Equipo y seguridad',
      pregunta: '¿Qué son las porterías?',
      respuesta:
        'Son los puntos de control del condominio (por ejemplo, portería principal y portería norte). Al crearlas, cada guardia inicia turno en la suya. En «Porterías» también ves el análisis por portería.',
    },
    {
      categoria: 'Equipo y seguridad',
      pregunta: '¿Cómo registro personal interno, empresas contratistas y trabajos?',
      respuesta:
        'En Equipo y seguridad: «Personal» para trabajadores del condominio, «Empresas» para contratistas y «Trabajos» para asignar tareas con hora de inicio y término. El avance de cada trabajo queda visible en «Lista trabajos».',
    },
    {
      categoria: 'Seguimiento e informes',
      pregunta: '¿Dónde veo quién entró al condominio?',
      respuesta:
        'En Seguimiento e informes › «Registros de ingresos». Puedes buscar por nombre, RUT, patente, fecha y tipo de visita.',
    },
    {
      categoria: 'Seguimiento e informes',
      pregunta: '¿Dónde veo lo que anotaron los guardias en turnos y rondas?',
      respuesta: 'En «Bitácora de guardias» › «Observaciones de turnos» y «Observaciones de rondas». Son un registro de auditoría: solo se agregan, no se editan.',
    },
    {
      categoria: 'Seguimiento e informes',
      pregunta: '¿Cómo descargo la información en Excel?',
      respuesta: 'Seguimiento e informes › «Descargar Excel». Elige qué datos necesitas y descarga el archivo.',
    },
    {
      categoria: 'Administración',
      pregunta: '¿Cómo creo usuarios y qué rol les doy?',
      respuesta: 'Administración › Usuarios y accesos › «Agregar usuario». El rol define lo que cada persona ve: administrador, guardia o locatario.',
    },
    {
      categoria: 'Administración',
      pregunta: '¿Para qué sirven las «Sesiones de acceso»?',
      respuesta: 'Muestra las sesiones abiertas y te permite cerrar una si sospechas de un acceso indebido o un equipo perdido.',
    },
    {
      categoria: 'Administración',
      pregunta: '¿Qué configuro en «Protocolos de acceso» y «Comunicaciones»?',
      respuesta:
        'Protocolos: las instrucciones generales y de emergencia que consultan los guardias. Comunicaciones: el correo (SMTP/IMAP) y el WhatsApp con el que el sistema envía avisos; usa «Probar» antes de depender de ellos.',
    },
    {
      categoria: 'Administración',
      pregunta: '¿Cómo veo o cambio mi plan y mi suscripción?',
      respuesta: 'Administración › «Plan y suscripción». Ahí ves el estado, los pagos y la tarjeta registrada, y puedes cancelar la suscripción.',
    },
    {
      categoria: 'Administración',
      pregunta: '¿Qué es «Derechos de datos»?',
      respuesta:
        'Es donde gestionas las solicitudes de las personas sobre sus datos personales (acceso, rectificación, supresión, etc.) que llegan al condominio.',
    },
    ...COMUNIDAD,
    ...CUENTA,
  ],

  guardia: [
    {
      categoria: 'Mi turno',
      pregunta: '¿Cómo inicio mi turno?',
      respuesta: 'Menú Mi turno › «Turno actual». Debes hacerlo antes de registrar visitas.',
      pasos: [
        'Confirma el guardia a cargo (quien hace los registros del turno).',
        'Agrega a los guardias que te acompañan, si los hay.',
        'Elige tu portería si el condominio tiene varias.',
        'Escribe la observación de inicio y pulsa registrar.',
      ],
    },
    {
      categoria: 'Mi turno',
      pregunta: 'Me aparece como guardia de apoyo y yo soy el responsable de mi portería',
      respuesta:
        'En la pantalla de espera usa «Soy el responsable: iniciar turno». El sistema te avisa antes de sacar del turno a quien ya lo había iniciado en esa portería.',
    },
    {
      categoria: 'Mi turno',
      pregunta: '¿Cómo dejo una observación durante el turno?',
      respuesta: 'Menú Mi turno › «Observaciones del turno». Cada observación queda con fecha y hora y no se puede editar ni borrar (es un registro de auditoría).',
    },
    {
      categoria: 'Mi turno',
      pregunta: 'Un guardia llegó tarde o no asistió, ¿cómo lo registro?',
      respuesta: 'Después de iniciar el turno, en la misma pantalla de «Turno actual» queda el registro de asistencia (llegadas tardías y salidas anticipadas), que no se puede alterar.',
    },
    {
      categoria: 'Mi turno',
      pregunta: '¿Cómo termino mi turno?',
      respuesta: 'En «Turno actual», con el turno activo, escribe la observación de término y ciérralo.',
    },
    {
      categoria: 'Visitas',
      pregunta: '¿Cómo registro una visita que llega sin código?',
      respuesta: 'Menú Acceso › «Registrar visita».',
      pasos: [
        'Escribe nombre y RUT (el sistema sugiere datos de visitas anteriores).',
        'Indica tipo de visita, vehículo y patente si corresponde.',
        'Anota quién autoriza el ingreso y el lugar de destino.',
        'Pulsa registrar. Todo se puede editar antes de registrar.',
      ],
    },
    {
      categoria: 'Visitas',
      pregunta: '¿Cómo valido a una visita con código QR?',
      respuesta: 'Usa el lector «Escanear código QR».',
      pasos: [
        'Pulsa «Iniciar escáner» y permite el uso de la cámara.',
        'Apunta al código que muestra la visita.',
        'Revisa los datos y la cantidad de personas, y confirma el ingreso.',
      ],
    },
    {
      categoria: 'Visitas',
      pregunta: 'El QR fue rechazado, ¿por qué?',
      respuesta:
        'Solo se acepta dentro del horario que definió el residente. Si llegó antes o después, el aviso lo indica. En ese caso puedes registrarla como visita normal consultando al residente.',
    },
    {
      categoria: 'Visitas',
      pregunta: '¿Qué son las «visitas esperadas»?',
      respuesta: 'Es la lista de visitas programadas para hoy que aún no ingresan. Las que están dentro de su horario aparecen destacadas.',
    },
    {
      categoria: 'Visitas',
      pregunta: '¿Cómo registro la salida de una visita o de un delivery?',
      respuesta:
        'Desde «Lista de visitas» (Acceso) registras la salida de cada persona. Si un delivery pasa más tiempo del esperado dentro, aparece la campana de alertas: desde ahí registras su salida o la marcas como leída.',
    },
    {
      categoria: 'Visitas',
      pregunta: '¿Dónde veo los ingresos registrados?',
      respuesta: 'Menú Acceso › «Lista de visitas». Puedes buscar por nombre, RUT, patente, fecha o tipo.',
    },
    {
      categoria: 'Rondas',
      pregunta: '¿Cómo hago una ronda?',
      respuesta: 'Menú Rondas › «Registrar ronda» (y «Lista de rondas» para consultarlas).',
      pasos: ['Elige quién hace la ronda (el guardia a cargo o uno de apoyo).', 'Escribe la observación de inicio y registra.', 'Al volver, escribe la observación de término y pulsa «Cerrar ronda».'],
    },
    {
      categoria: 'Rondas',
      pregunta: '¿Cómo comparto mi ubicación con otros guardias?',
      respuesta: 'Menú Rondas › «Ubicaciones».',
      pasos: [
        'Marca los guardias en turno que pueden ver tu ubicación.',
        'Pulsa «Enviar mi ubicación ahora» para un envío puntual, o activa «Compartir mi recorrido en vivo».',
        'El recorrido se actualiza cada 30 segundos mientras la app esté abierta y la pantalla encendida.',
      ],
    },
    {
      categoria: 'Consulta',
      pregunta: '¿Dónde consulto los protocolos y las emergencias?',
      respuesta: 'Menú Consulta › «Protocolos». Son las instrucciones que definió el administrador.',
    },
    ...COMUNIDAD,
    ...CUENTA,
  ],

  locatario: [
    {
      categoria: 'Visitas',
      pregunta: '¿Cómo autorizo la visita de alguien?',
      respuesta: 'Entra a «Visitas e ingresos» y completa el formulario «Autorizar ingreso de una visita».',
      pasos: [
        'Escribe el nombre y RUT de la visita.',
        'Elige el tipo de visita y, si trae vehículo, su tipo y patente.',
        'Indica el día y la hora de llegada. La hora límite es opcional: si no la pones, el código vale 3 horas desde la hora de llegada.',
        'Genera el código QR y envíaselo a tu visita.',
      ],
    },
    {
      categoria: 'Visitas',
      pregunta: '¿Qué hace el guardia con el código?',
      respuesta: 'Lo escanea al llegar. Solo lo acepta dentro del horario que definiste y el ingreso queda registrado a tu nombre.',
    },
    {
      categoria: 'Visitas',
      pregunta: '¿Dónde veo mis códigos pendientes?',
      respuesta: 'En «Visitas programadas», dentro de «Visitas e ingresos». Filtra por Pendientes, Ya ingresaron o Todas, y puedes editar los que sigan pendientes.',
    },
    {
      categoria: 'Visitas',
      pregunta: '¿Cómo veo quién entró a mi casa?',
      respuesta: 'En «Ingresos de visitas» (misma sección). Busca por nombre, RUT o patente, y filtra por fecha, hora o tipo de visita.',
    },
    {
      categoria: 'Mi casa',
      pregunta: '¿Cómo agrego o elimino residentes y familiares?',
      respuesta: 'Solo el dueño de la casa ve «Integrantes de mi casa».',
      pasos: ['Abre «Integrantes de mi casa».', 'Pulsa «+ Residente» (o el botón de familiar) y completa los datos.', 'Para cambiar o quitar a alguien, usa Editar o Eliminar en su fila.'],
    },
    {
      categoria: 'Mi casa',
      pregunta: '¿Cómo registro un vehículo?',
      respuesta: 'Abre «Mis vehículos» (solo el dueño) y pulsa el botón para agregar. Indica patente, marca, modelo y color. Puedes Editar o Eliminar desde la lista.',
    },
    {
      categoria: 'Mi casa',
      pregunta: 'No veo «Integrantes de mi casa» ni «Mis vehículos»',
      respuesta: 'Esas opciones son solo para el dueño de la casa. Si lo eres y no aparecen, pide al administrador que verifique tu registro.',
    },
    ...COMUNIDAD,
    ...CUENTA,
  ],

  super_admin: [
    {
      categoria: 'Plataforma',
      pregunta: '¿Qué puedo hacer en el panel de plataforma?',
      respuesta: 'Está pensado para gestionar condominios, planes y suscripciones. Estas operaciones se irán habilitando a medida que el servidor las exponga.',
    },
    ...CUENTA,
  ],
};
