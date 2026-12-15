/* Contenido del portafolio: proyectos y metadatos.
   Editá este archivo para cambiar textos; la lógica vive en app.js y cada demo en demos/<id>/. */
window.PORTFOLIO = {
  email: 'mathvazq023@gmail.com',
  github: 'https://github.com/MathiasVazquez',
  linkedin: 'https://www.linkedin.com/in/mathias-aar%C3%B3n-v%C3%A1zquez-n%C3%BA%C3%B1ez-82022a271/',
  cv: 'assets/CV-Mathias-Vazquez.pdf',
  projects: [
    {
      id: 'bolpar', name: 'Bolpar OT', subtitle: 'Gestión de producción industrial',
      category: 'empresarial', categoryLabel: 'Software empresarial', hue: 86,
      tags: ['Python', 'Django', 'Vue.js', 'Quasar', 'Zoho CRM'],
      description: 'Aplicación para gestionar y dar seguimiento a órdenes de trabajo de producción industrial, incluyendo operaciones por máquina, consumo de materiales, tiempos de producción e integración con Zoho CRM.',
      features: ['Órdenes de trabajo', 'Control por máquina', 'Consumo de materiales', 'Integración con CRM'],
      technical: [
        'Backend en Django que modela órdenes, máquinas, empleados asignados y registros de estado por máquina.',
        'Frontend en Vue 3 con Quasar: listado de OT, estados por máquina (iniciado, producción, pausa, finalizado), consumos por turno e historial.',
        'Los cambios de estado de máquina se notifican a Zoho CRM mediante webhooks.'
      ],
      demoNote: 'Réplica de la interfaz Quasar con OT ficticias. Los webhooks a Zoho CRM y las exportaciones Excel/Word no se ejecutan.',
      gallery: [['img:assets/gallery/bolpar-1.webp', 'Listado de órdenes (captura real, datos difuminados)'], ['img:assets/gallery/bolpar-2.webp', 'Estados de las OT por máquina (demo)'], ['img:assets/gallery/bolpar-3.webp', 'Detalle de producción y consumos (demo)']],
      links: []
    },
    {
      id: 'routekind', name: 'RouteKind', subtitle: 'Gestión comercial y logística',
      category: 'empresarial', categoryLabel: 'Logística · Integraciones', hue: 200,
      tags: ['Quasar', 'Flask', 'Zoho Catalyst', 'Zoho Books', 'APIs REST'],
      description: 'Plataforma de gestión comercial y logística con administración de pedidos, facturación, rutas de distribución y seguimiento de entregas, integrada con Zoho Books.',
      features: ['Gestión de pedidos', 'Seguimiento de entregas', 'Visualización de rutas', 'Integración con Zoho Books'],
      technical: [
        'Frontend en Quasar que se ejecuta como pestaña web dentro de Zoho Books.',
        'Backend Flask en Zoho Catalyst: clientes, productos, pedidos y facturas se leen de Zoho Books; usuarios, visitas y dispositivos GPS se guardan en Catalyst.',
        'Pedidos con estado de ruta (Pendiente, En ruta, Entregado), visitas por chofer y roles admin, supervisor, vendedor y móvil. Una versión anterior usaba Django.'
      ],
      demoNote: 'Réplica de la interfaz con datos ficticios. Facturación es de solo lectura como en el original; el mapa es esquemático y no usa GPS real.',
      gallery: [['img:assets/gallery/routekind-1.webp', 'Dashboard (captura real, datos ocultos)'], ['img:assets/gallery/routekind-3.webp', 'Pedidos y estado de ruta (demo)'], ['img:assets/gallery/routekind-4.webp', 'Facturación desde Zoho Books (demo)'], ['img:assets/gallery/routekind-5.webp', 'Visitas: mapa operativo y choferes (demo, plano esquemático)'], ['img:assets/gallery/routekind-6.webp', 'Viajes y entregas (demo)']],
      links: []
    },
    {
      id: 'cobranza', name: 'Sistema de Cobranza', subtitle: 'Clientes, préstamos y cuotas',
      category: 'web', categoryLabel: 'Aplicación web', hue: 150,
      tags: ['Python', 'Flask', 'SQLAlchemy', 'PDF'],
      description: 'Aplicación web para administrar clientes, préstamos, cuotas, pagos y saldos pendientes. Incluye seguimiento de operaciones y generación de reportes en PDF.',
      features: ['Registro de clientes', 'Gestión de préstamos', 'Seguimiento de cuotas', 'Exportación de PDF'],
      technical: [
        'Aplicación Flask con modelos SQLAlchemy para clientes, préstamos, cuotas y pagos.',
        'Cuotas de igual valor (monto total / cantidad), sin interés; el saldo se recalcula al marcar cada cuota como pagada o pendiente.',
        'Ficha del cliente exportable a PDF con ReportLab.'
      ],
      demoNote: 'Réplica de las pantallas Flask con clientes ficticios. Usuario demo / clave demo1234. El PDF se genera en el navegador.',
      gallery: [['img:assets/gallery/cobranza-1.webp', 'Listado de clientes (captura real, datos difuminados)'], ['img:assets/gallery/cobranza-2.webp', 'Ficha del cliente (captura real)'], ['img:assets/gallery/cobranza-3.webp', 'Préstamo y cuotas del cliente (demo)']],
      links: []
    },
    {
      id: 'catalogo', name: 'Catálogo de Productos', subtitle: 'Precios, categorías y rentabilidad',
      category: 'web', categoryLabel: 'Aplicación web', hue: 30,
      tags: ['Flask', 'PostgreSQL', 'Supabase', 'Vercel'],
      description: 'Aplicación web para administrar productos por categorías, precios de compra y reventa y cálculos de rentabilidad, utilizando PostgreSQL y Supabase.',
      features: ['Categorías personalizables', 'Registro de productos', 'Comparación de precios', 'Cálculo de rentabilidad'],
      technical: [
        'Backend en Flask con base de datos PostgreSQL alojada en Supabase.',
        'Cálculo de margen y ganancia a partir de precio de compra y de reventa.',
        'Despliegue en Vercel.'
      ],
      demoNote: 'Réplica de la interfaz con productos ficticios guardados en tu navegador. La aplicación real está publicada en Vercel.',
      gallery: [['img:assets/gallery/catalogo-1.webp', 'Categorías (captura real)'], ['img:assets/gallery/catalogo-2.webp', 'Formulario de producto (demo)'], ['img:assets/gallery/catalogo-3.webp', 'Productos registrados con ganancia (demo)'], ['img:assets/gallery/catalogo-4.webp', 'Gestión de categorías (demo)']],
      links: [{ label: 'Ver aplicación', url: 'https://catalogo-rho-two.vercel.app' }]
    },
    {
      id: 'church', name: 'Church Web', subtitle: 'Sitio institucional y recursos digitales',
      category: 'personal', categoryLabel: 'Frontend · Web', hue: 265,
      tags: ['React', 'TypeScript', 'Material UI', 'Vite', 'Vercel'],
      description: 'Sitio web institucional con contenido multimedia, biblioteca digital, catálogo de sermones y componentes interactivos, desarrollado con React y TypeScript.',
      features: ['Sitio responsive', 'Biblioteca digital', 'Catálogo de sermones', 'Contenido multimedia'],
      technical: [
        'SPA en React 18 con TypeScript, Vite, Material UI y React Router.',
        'Secciones de biblioteca, sermones, recursos y multimedia.',
        'Despliegue en Vercel; código disponible en GitHub.'
      ],
      demoNote: 'Réplica navegable del sitio. Videos, audios y mapas se muestran como marcadores, sin servicios externos. El sitio real está en el enlace publicado.',
      gallery: [['img:assets/gallery/church-1.webp', 'Portada con serie actual de sermones (demo)'], ['img:assets/gallery/church-2.webp', 'Biblioteca: libros recomendados (demo)'], ['img:assets/gallery/church-3.webp', 'Series temáticas de sermones (demo)'], ['img:assets/gallery/church-4.webp', 'Catecismo interactivo (demo)']],
      links: [{ label: 'Ver sitio', url: 'https://church-web-six.vercel.app' }, { label: 'GitHub', url: 'https://github.com/MathiasVazquez/Church_Web' }]
    },
    {
      id: 'chess', name: 'ChessTournament', subtitle: 'Torneos, emparejamientos y resultados',
      category: 'personal', categoryLabel: 'Python · Algoritmos', hue: 45,
      tags: ['Python', 'Flask', 'Bootstrap', 'ReportLab'],
      description: 'Aplicación web para administrar torneos de ajedrez: registro de jugadores, generación de enfrentamientos, resultados, puntuaciones, desempates y exportación en PDF.',
      features: ['Registro de jugadores', 'Enfrentamientos', 'Ranking y desempates', 'Reportes PDF'],
      technical: [
        'Aplicación Flask de una sola página con Bootstrap; el estado se guarda en un archivo JSON.',
        'Enfrentamientos todos contra todos, ida y vuelta, con puntaje acumulado (1, ½, 0).',
        'Clasificación con puestos compartidos, aviso de empates, partidas de desempate y ranking en PDF con ReportLab.'
      ],
      demoNote: 'Réplica de la aplicación con jugadores ficticios. Reproduce las reglas originales, incluido el comportamiento del botón de desempate.',
      gallery: [['img:assets/gallery/chess-1.webp', 'Jugadores y clasificación (demo)'], ['img:assets/gallery/chess-2.webp', 'Enfrentamientos pendientes (demo)'], ['img:assets/gallery/chess-3.webp', 'Resultados finalizados (demo)']],
      links: [{ label: 'GitHub', url: 'https://github.com/MathiasVazquez/ChessTournament' }]
    },
    {
      id: 'iglesia', name: 'Inventario para Iglesia', subtitle: 'Registro de ofrendas con historial',
      category: 'personal', categoryLabel: 'Gestión · Registro', hue: 330,
      tags: ['Python', 'Flask', 'SQLite', 'Quasar', 'Supabase'],
      description: 'Sistema interno de la iglesia para registrar ofrendas: carga de montos por usuario, listado, eliminación protegida con código de seguridad e historial de auditoría.',
      features: ['Inicio de sesión', 'Registro de ofrendas', 'Eliminación con código', 'Historial de cambios'],
      technical: [
        'Aplicación Flask con SQLite: sesión con expiración por inactividad y cada usuario solo puede eliminar sus propios registros.',
        'Historial de auditoría de altas y bajas (INSERT / DELETE) con usuario y fecha.',
        'Versión migrada a Quasar con Supabase para web, escritorio y Android.'
      ],
      demoNote: 'Réplica de la versión Flask con montos ficticios. Usuario tesorero_demo / clave demo1234; el código de eliminación 1234 se muestra en pantalla como en el original.',
      gallery: [['img:assets/gallery/iglesia-1.webp', 'Registro de ofrenda (demo)'], ['img:assets/gallery/iglesia-2.webp', 'Listado de ofrendas (demo)'], ['img:assets/gallery/iglesia-3.webp', 'Historial de movimientos (demo)']],
      links: []
    }
  ]
};
