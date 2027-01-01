---
layout: default
title: Resumen de actualización
---

## Resumen de actualización
- **Desde:** 1.8.3
- **Hasta:** 1.8.4
- **Fecha:** 2027-01-01
- **Cambios automatizados:** 36
- **Pasos manuales:** 1

## Cambios automatizados aplicados

### Configuración (6 archivos)

- [x] Se actualizó package.json
- [x] Se actualizó package-lock.json
- [x] Se actualizó _data/languages/en.yml
- [x] Se actualizó _data/languages/es.yml
- [x] Se actualizó _data/glossary_kinds.yml
- [x] Se actualizó _data/glossary_icons.yml

### Layouts (3 archivos)

- [x] Se actualizó _layouts/story.html
- [x] Se actualizó _layouts/default.html
- [x] Se actualizó _layouts/index.html

### Includes (3 archivos)

- [x] Se actualizó _includes/next-story-card.html
- [x] Se actualizó _includes/widgets/glossary.html
- [x] Se actualizó _includes/glossary-kind-icons.html

### Estilos (4 archivos)

- [x] Se actualizó _sass/_story.scss
- [x] Se actualizó _sass/_responsive.scss
- [x] Se actualizó _sass/_share.scss
- [x] Se actualizó _sass/_panels.scss

### Scripts (17 archivos)

- [x] Se actualizó assets/js/telar-story.js
- [x] Se actualizó assets/js/telar-story.js.map
- [x] Se actualizó assets/js/telar-story/next-card.js
- [x] Se actualizó assets/js/telar-story/state.js
- [x] Se actualizó assets/js/telar-story/navigation.js
- [x] Se actualizó assets/js/telar-story/scroll-engine.js
- [x] Se actualizó assets/js/telar-story/card-pool.js
- [x] Se actualizó assets/js/telar-story/deep-link.js
- [x] Se actualizó assets/js/telar-story/plates/video-plate.js
- [x] Se actualizó assets/js/telar-story/iiif-manifest.js
- [x] Se actualizó assets/js/object-image.js
- [x] Se actualizó assets/js/object-image.js.map
- [x] Se actualizó scripts/telar/glossary.py
- [x] Se actualizó scripts/telar/glossary_kinds.py
- [x] Se actualizó scripts/telar/demo.py
- [x] Se actualizó scripts/telar/iiif_metadata.py
- [x] Se actualizó scripts/telar/processors/objects/remote.py

### Documentación (3 archivos)

- [x] Se actualizó README.md
- [x] Se actualizó CHANGELOG.md
- [x] Se actualizó NOTICE

## Pasos manuales necesarios

Por favor completa estos pasos:

1. **No se requiere ninguna acción.** La versión 1.8.4 agrega, al final de cada historia, una tarjeta que lleva a la siguiente. Solo aparece en los sitios que tienen `story_interface.read_in_order: true` en `_config.yml`. Los enlaces a las entradas del glosario ahora muestran un ícono según el tipo de entrada: un separador de libros para las palabras clave, una hoja de papel para las fuentes primarias, una silueta para las personas y entidades, y un marcador de mapa para los lugares. Los tipos de entrada que hayas creado solo llevan ícono si eliges uno para ellos. Si en la configuración del sitio ocultaste las historias o el enlace a la colección en la página de inicio, ya no aparecen en esa página; por una falla, las versiones anteriores los seguían mostrando. Para que vuelvan a aparecer, activa en el Compositor «Mostrar historias en la página de inicio» o «Mostrar enlace a la colección en la página de inicio» y publica; si editas `_config.yml` a mano, pon `story_interface.show_on_homepage` o `collection_interface.show_link_on_homepage` en `true`. Esta versión también corrige fallas en el desplazamiento, en la vista en teléfonos y en la forma en que se agregan los objetos de demostración a un sitio. La actualización instala los archivos de Telar que cambiaron; el contenido y la configuración del sitio quedan como estaban. ([guía](https://telar.org/guia/configuracion/actualizacion/))

## Recursos

- [Documentación completa](https://telar.org/docs)
- [CHANGELOG](https://github.com/UCSB-AMPLab/telar/blob/main/CHANGELOG.md)
- [Reportar problemas](https://github.com/UCSB-AMPLab/telar/issues)
