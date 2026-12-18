# DAKARA Entertainment — web corporativa

Sitio estático multipágina de DAKARA Entertainment (videojuegos + ODS): la campaña de Game Jams «Press Start to Change» y la red de arcades «Recicla y Gana / Eco-Arcade».

HTML, CSS y JavaScript sin compilación ni dependencias. Se puede abrir en un navegador sin instalar nada.

## Estructura

```
.
├── index.html              Portada
├── gamejams.html           Campaña principal (calendario, sede, puestos)
├── campanas.html           Resto de campañas + Eco-Arcade
├── ediciones.html          Archivo de ediciones pasadas (piloto 2026)
├── juegos.html             Arcade web: hub, Recicla Match, Cierra el Grifo, Reto Verde, Elige Verde y Ruta Verde
├── ods.html                Objetivos de Desarrollo Sostenible
├── empresa.html            Empresa, equipo y modelo de negocio
├── colabora.html           Patrocinio y niveles de colaboración
├── noticias.html           Noticias
├── contacto.html           Contacto + bloque legal
├── assets/
│   ├── css/styles.css      Sistema de diseño completo (tema claro/oscuro)
│   ├── css/arcade.css      Hub de juegos, cartas, tanque de agua y juegos (juegos.html y portada)
│   ├── js/main.js          Navegación, tema, formulario, interacciones
│   ├── js/arcade.js        Recicla Match: tablero, marcador y pantalla completa
│   ├── js/grifos.js        Cierra el Grifo: grifos, agua, giroscopio y nivel extremo
│   ├── js/reto-verde.js    Reto Verde: packs de preguntas ODS, curiosidades y récord
│   ├── js/elige-verde.js   Elige Verde: decisiones cotidianas y tres pilares
│   ├── js/ruta-verde.js    Ruta Verde: runner de bicicleta, semillas y árboles
│   └── img/                Logotipo, favicons y fotografía
├── .github/workflows/deploy-pages.yml   Publicación en GitHub Pages
└── odd/tasks/web-dakara.md              Registro de construcción e intenciones
```

## Abrir en local

Opción directa: abrir `index.html` con doble clic.

Opción recomendada (mismas rutas relativas que en producción, sin caché del navegador):

```bash
python -m http.server 8000
```

Y abrir `http://localhost:8000`.

## Publicación en GitHub Pages

El flujo `.github/workflows/deploy-pages.yml` publica el sitio en cada push a `main`:

1. Empaqueta el contenido estático (excluye `.git` y `.github`).
2. Sube el artefacto y lo despliega con `actions/deploy-pages`.

Requisito de una sola vez (ya configurado en este repositorio): en **Settings → Pages → Build and deployment**, la fuente (`Source`) debe ser **GitHub Actions**.

Dirección del sitio: <https://asbj0rn-code.github.io/Dakara/>

> GitHub Pages en repositorios **privados** requiere un plan de pago (Pro, Team o Enterprise); con el repositorio público funciona en el plan gratuito.

El plan de empresa original (`.pdf`) **no se versiona**: está excluido en `.gitignore` porque contiene datos personales del equipo.

## Cómo cambiar el sitio

- **Textos y secciones**: editar el HTML de la página correspondiente.
- **Colores, tipografía y espaciado**: tokens CSS al inicio de `assets/css/styles.css`.
- **Comportamiento**: `assets/js/main.js` (sin dependencias).
- **Juegos**: `assets/js/arcade.js` (niveles en `LEVELS`, residuos y destinos en `RESIDUES`/`STREAMS`), `assets/js/grifos.js` (grifos, agua, inclinación y nivel extremo), `assets/js/reto-verde.js` (9 packs y 48 preguntas ODS con su curiosidad y fuente), `assets/js/elige-verde.js` (decisiones cotidianas y tres pilares), `assets/js/ruta-verde.js` (runner de bicicleta, semillas y árboles) y `assets/css/arcade.css` (hub, tablero, tanque, cuestionario y juegos).
- **Tema**: oscuro por defecto; la elección del usuario se guarda en `localStorage` (`dakara-theme`).
- **Caché**: las hojas de estilo y los scripts se referencian con `?v=YYYYMMDDx`; al publicar cambios de CSS o JS conviene subir ese sufijo para forzar la recarga.

## Créditos

Fotografía de archivo: Wikimedia Commons (CC BY-SA), con créditos en la página de cada edición. El logotipo, el nombre y los textos son del proyecto DAKARA Entertainment.

Licencia del repositorio: MIT (ver `LICENSE`).
