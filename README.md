# Portafolio de Mathias Vázquez

Portafolio estático (HTML, CSS y JavaScript, sin build ni dependencias). Cada proyecto tiene una **demo**: una réplica de la interfaz original que funciona con datos ficticios.
Las demos corren completamente en el navegador. No tienen backend, credenciales reales ni conexión a sistemas reales, y no hacen peticiones a servicios externos.

## Ejecutar localmente

```bash
cd mathias-portfolio
python -m http.server 8080
# abrir http://localhost:8080
```

## Estructura

```
index.html              Portafolio: perfil, experiencia, stack, contacto
css/site.css            Tokens de diseño (tema claro/oscuro), layout, vista de proyecto, mapa del hero
js/content.js           Datos de los proyectos: descripción, stack, notas técnicas, galería, enlaces
js/core.js              Utilidades: escape, toast, reduced-motion
js/hero.js              Mapa interactivo: tecnologías ↔ proyectos ↔ integraciones
js/app.js               Grilla, filtros, búsqueda, vista de proyecto, Ctrl+K, tema, menú
assets/                 CV en PDF y capturas de la galería (assets/gallery, datos de clientes ocultos)
demos/_shell/           Barra común de las demos: aviso "Demo", Acerca de, Reiniciar datos, Volver al portafolio,
                        persistencia en localStorage (mvdemo:<id>:v1), confirmación y generador de PDF
demos/<id>/             Una aplicación independiente por proyecto (index.html + estilos + lógica)
```

Para agregar un proyecto, sumá una entrada en `js/content.js` y creá `demos/<id>/index.html` usando `DemoShell.init(...)`.

## Mapa del hero

- Cada nodo es un botón, así que funciona con el mouse y con el teclado.
- Al pasar el cursor o enfocar un nodo, se resaltan sus conexiones y se muestra su descripción.
- Clic en una tecnología: muestra los proyectos que la usan.
- Clic en una integración: explica cómo se relacionan las plataformas.
- Clic en un proyecto: abre su detalle.
- Las conexiones salen del stack verificado de cada proyecto. SAP, Odoo y e-Factura figuran como experiencia profesional, sin proyecto público asociado.

## Demos

| Proyecto | Base de la réplica | Acceso demo |
|---|---|---|
| Bolpar OT | Frontend Quasar v0.2.1 y backend Django | `imp101` / `demo1234` (también `tub202`, `fon302`) |
| RouteKind | Frontend Quasar, backend Catalyst y capturas | `admin` / `demo1234` |
| Sistema de Cobranza | App Flask (rutas, plantillas, CSS y cálculos) | `demo` / `demo1234` |
| Catálogo de Productos | App Flask (plantillas, CSS y reglas) | se muestra en el login |
| ChessTournament | `app.py` (reglas, textos, PDF) | sin login, como el original |
| Church Web | SPA React (estructura, estilos, contenido de texto) | sin login |
| Inventario para Iglesia | App Flask de registro de ofrendas | `tesorero_demo` / `demo1234`, código 1234 |

Enlaces: `index.html#p/<id>` abre el detalle de un proyecto, y `#p/<id>/demo` redirige a `demos/<id>/index.html`.

## Desplegar (Vercel / Netlify / GitHub Pages)

- Publicá la carpeta `mathias-portfolio` tal cual.
- Framework: ninguno / Other. Build command: vacío. Output directory: `.`
