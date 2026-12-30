# Columna del Hincha

Para publicar una columna, crea un archivo `YYYY-MM-DD-slug.mdx` (o `.md`) en esta carpeta, con este encabezado:

```yaml
---
title: "Título de la columna"
slug: "titulo-de-la-columna"      # minúsculas, números y guiones. Si falta, se toma del nombre del archivo
date: "2026-12-30"                # YYYY-MM-DD. Define el orden (más reciente primero)
periodicity: "semanal"            # diaria | semanal
author: "Nombre del autor"
excerpt: "Resumen breve que se ve en tarjetas y buscadores."
tags: ["Hinchada", "Historia"]    # Hinchada, Historia, Amateurismo, Dirigencia, Leyendas u otros nuevos
featured: false                   # true = aparece en la portada (gana la más reciente entre las destacadas)
---
```

El cuerpo se escribe en Markdown. El HTML y el JSX incrustados no se ejecutan.
Al hacer push y desplegar, la columna aparece sin tocar código.
Este README no se publica porque no tiene `title` ni `date`.
