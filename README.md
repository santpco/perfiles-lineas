# Perfiles de vías ferroviarias

Web para hacer perfiles de altitud de líneas de ferrocarril en España.

- Web publicada: https://santpco.github.io/perfiles-lineas/ (GitHub Pages)
- Proyecto personal y extraoficial. Los datos son orientativos.

## Qué hace

- **Modo manual:** pulsas puntos en el mapa y la web dibuja el perfil.
- **Modo línea:** escribes el número de una línea (ej. `100`) y la web hace el perfil completo.
- **Modo entre estaciones:** eliges origen y destino. El perfil puede ir por una línea o unir varias.
- Exporta PNG y CSV. Importa CSV.

## Fuentes de datos

- Trazado, túneles, puentes, estaciones y velocidad: OpenStreetMap (servidores Overpass).
- Altitud: Open-Meteo, modelo Copernicus DEM GLO-90 (celdas de 90 m).
- Comprobación de longitud: Catálogo de líneas de la RFIG, Orden FOM/710/2015 (BOE-A-2015-4382).

## Carpetas

| Carpeta | Contenido |
|---|---|
| `web/` | Lo que se publica: `index.html` (toda la web) y `perfiles-adif.json` (perfiles ya calculados). |
| `tests/` | Pruebas automáticas. |
| `docs/` | Registro de cambios. |

## Publicar

GitHub Pages publica la rama `gh-pages`, que solo lleva el contenido de `web/`.

Después de cada cambio en `main`:

```
git subtree split --prefix web -b gh-pages
git push -f origin gh-pages
```

La web se actualiza en uno o dos minutos. (Netlify dejó de publicar el 03/12/2026 por falta de créditos.)

## Preparar las líneas (fichero precalculado)

1. Abre la web con `?preparar` al final de la dirección.
2. Pulsa «▶ Empezar / continuar». Se puede cerrar y seguir otro día.
3. Pulsa «📥 Descargar fichero». Salen `perfiles-adif.json` y `comprobacion-lineas.csv`.
4. Pon `perfiles-adif.json` en `web/` y súbelo.

Límite de Open-Meteo: unos 10.000 puntos al día. Si se pasa, la web espera y sigue sola.

## Pruebas

```
npm install
npx playwright install chromium
npm test
```

- Sin Playwright, solo se hacen las pruebas de lógica.
- Las pruebas no usan internet: OpenStreetMap y Open-Meteo están simulados.
