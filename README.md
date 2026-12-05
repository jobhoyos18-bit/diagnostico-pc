# DiagnostiPC

Aplicación web académica para diagnosticar fallas de hardware y de Windows mediante un **árbol de decisión ID3**. El usuario marca síntomas (o responde un cuestionario de sí/no) y el árbol estima la causa más probable, muestra el recorrido que siguió y recomienda cómo confirmar el diagnóstico y qué pasos seguir.

Está construida únicamente con **HTML, CSS y JavaScript**, sin frameworks, sin proceso de compilación, sin dependencias externas y sin conexión a internet. Todos los datos permanecen en el navegador.

**Demo:** <https://jobhoyos18-bit.github.io/diagnostico-pc/>

> **Nota académica:** el dataset utilizado para entrenar el árbol es sintético. Las métricas describen la coherencia del modelo con ese dataset, no el desempeño que tendría con fallas reales. La aplicación es un prototipo educativo y no sustituye la evaluación de un técnico.

---

## Características

- **58 síntomas** organizados en **9 categorías**: encendido, arranque, rendimiento, pantalla, temperatura, ruidos, almacenamiento, periféricos y seguridad.
- **30 causas posibles**, cada una con componente afectado, gravedad, explicación, prueba de confirmación y plan de acción.
- **Un único motor de diagnóstico:** un árbol ID3 entrenado con 1 800 casos sintéticos.
- **Dos formas de diagnosticar**:
  - Lista de síntomas con buscador, filtros por categoría y contador de selección.
  - Cuestionario guiado que recorre el árbol con preguntas de sí/no.
- **Resultado explicable**: causa, confianza dentro de la hoja, número de casos de la hoja, profundidad, recorrido completo, evidencias, explicación, prueba recomendada, soluciones y otras causas de la misma hoja.
- **Historial local** de hasta 40 diagnósticos, con opción de recuperar, eliminar o vaciar.
- **Informe imprimible** en formato A4, con síntomas, datos del análisis, recorrido del árbol, distribución de la hoja, soluciones y espacio para firma. Puede guardarse como PDF desde el navegador.
- **Interfaz responsive** validada a 390 px de ancho, sin desbordes horizontales.
- **100 % offline**: no hay CDN, API, backend ni telemetría.
- **Tema claro** en blanco y grises neutros; el rojo y el ámbar se reservan para gravedad y alertas.

---

## Cómo ejecutar

### Opción 1: abrir directamente

Abre `index.html` con un navegador moderno (Chrome, Edge, Firefox u Opera). El árbol se entrena al cargar la página y tarda menos de un segundo.

### Opción 2: servidor estático

Desde la carpeta `diagnostico-pc`:

```bash
python -m http.server 8000
```

Luego abre `http://localhost:8000/`.

También funciona con cualquier servidor estático, por ejemplo la extensión Live Server de VS Code. No se necesita Node.js ni instalar paquetes.

---

## Estructura del proyecto

```text
diagnostico-pc/
├── index.html              Interfaz: inicio, resultado, historial, árbol ID3 y acerca de
├── css/
│   ├── estilos.css         Tema claro, componentes y responsive
│   └── impresion.css       Reglas del informe imprimible
├── js/
│   ├── datos.js            Base de conocimiento: categorías, 58 síntomas y 30 causas
│   ├── dataset.js          Generador determinista del dataset sintético
│   ├── arbol-decision.js   Árbol ID3: entrenamiento, predicción, evaluación y vista
│   └── app.js              Estado, eventos, vistas, historial e informe
└── README.md
```

Los scripts se cargan en orden desde `index.html`; cada archivo expone un objeto global (`Dataset`, `ArbolDeDecision`, etc.). No se usan módulos ES ni herramientas de build para que el proyecto pueda abrirse con doble clic.

---

## Arquitectura del sistema

| Componente | Técnica | Papel |
|---|---|---|
| Árbol de decisión | ID3 con entropía y ganancia de información | Único clasificador |
| Base de conocimiento | Catálogo de síntomas, causas y recomendaciones | Textos y dataset |
| Interfaz | HTML, CSS y JavaScript sin frameworks | Lista, cuestionario, historial e informe |

### Árbol de decisión ID3

El árbol elige en cada nodo el síntoma con mayor ganancia de información:

```text
H(S) = −Σ p_i · log2(p_i)
Ganancia(S, A) = H(S) − Σ (|S_v| / |S|) · H(S_v)
```

Configuración de pre-poda: profundidad máxima **16**, mínimo **8 muestras por nodo** y ganancia mínima 0.005. El árbol resultante tiene **115 nodos internos, 116 hojas y 16 niveles**.

Cada nodo es una pregunta de sí o no: la rama derecha corresponde a “Sí” y la izquierda a “No”. El mismo árbol se usa para clasificar y para generar las preguntas del cuestionario guiado.

### Cómo se calcula la confianza

Cada hoja guarda la proporción de casos de entrenamiento de cada causa. La confianza que muestra la interfaz es el porcentaje de la causa ganadora **dentro de esa hoja**, acompañado siempre por el número de casos que llegaron a ella y la profundidad. Una hoja con pocos casos produce una estimación menos estable; por eso se muestran esos datos y no solo el porcentaje.

---

## Base de conocimiento

Toda la knowledge base vive en `js/datos.js`:

- `CATEGORIAS`: 9 grupos usados por los filtros.
- `SINTOMAS`: 58 síntomas con id, categoría y texto.
- `REGLAS`: 30 causas con componente, gravedad, síntomas ponderados, explicación, prueba y soluciones.

Distribución de gravedad: 3 causas críticas, 7 altas, 16 medias y 4 bajas.

`REGLAS` ya no se evalúa con un motor de reglas: se usa para generar el dataset sintético y para aportar los textos de explicación, prueba y soluciones de cada causa.

### Agregar un síntoma o una causa

1. Añade el síntoma a `SINTOMAS` con un `id` único y una categoría existente.
2. Crea o amplía una causa en `REGLAS` usando ese `id` en `sintomas`.
3. Recarga la página. El dataset y el árbol se regeneran automáticamente.
4. Revisa la consola: si el árbol encuentra datos incoherentes, el entrenamiento lo reporta.

---

## Dataset y métricas

El dataset se genera con una semilla fija para que los resultados sean reproducibles:

| Parámetro | Valor |
|---|---|
| Casos | 1 800 |
| Casos por causa | 60 |
| Semilla | `20260214` |
| Entrenamiento | 1 440 (80 %) |
| Prueba | 360 (20 %) |
| Promedio de síntomas por caso | 2.99 |
| Síntomas distintos utilizados | 58 |

La generación combina los síntomas propios de cada causa según su peso, garantiza al menos un síntoma clave y agrega ruido controlado. La división es estratificada por causa.

### Resultados en el conjunto de prueba (360 casos)

| Modelo | Accuracy | Macro-F1 | Top-3 |
|---|---:|---:|---:|
| Árbol ID3 | 72.22 % | 74.92 % | 77.22 % |

**Interpretación:** el árbol obtiene métricas moderadas por su naturaleza greedy, el ruido añadido y la pre-poda. Su valor principal es la **explicabilidad**: cada diagnóstico se puede reconstruir pregunta por pregunta. Estas cifras no deben presentarse como desempeño en casos reales.

---

## Modo guiado

1. En la pantalla de inicio se elige **Cuestionario guiado**.
2. El árbol pregunta por el síntoma que más reduce la incertidumbre en el nodo actual.
3. El usuario responde **Sí** o **No**. Cada respuesta se guarda y se muestra como un chip del recorrido.
4. **Atrás** permite corregir la última respuesta.
5. **No estoy seguro, terminar** genera un resumen parcial con la distribución del nodo actual.
6. Al llegar a una hoja, o al terminar antes, se muestra la hipótesis del árbol y se habilita **Ver diagnóstico completo**.
7. El diagnóstico final usa los síntomas confirmados con “Sí”. El resultado, el historial y el informe se etiquetan como **Cuestionario guiado**.

Si no se confirmó ningún síntoma, el sistema avisa y no permite cerrar el diagnóstico: el árbol necesita al menos una evidencia positiva.

---

## Historial e informe

- Clave de almacenamiento: `diagnosticopc_historial_v2`.
- Máximo: 40 entradas; las más antiguas se descartan.
- Cada entrada guarda fecha, síntomas, método y resultado principal (causa, confianza y gravedad).
- Desde el historial se puede abrir el detalle, eliminar una entrada o vaciar todo.
- **Imprimir / PDF** genera un informe A4 con encabezado, datos del análisis, síntomas, recorrido del árbol, explicación, prueba, plan de acción, otras causas de la hoja, distribución y líneas de firma. El navegador permite guardarlo como PDF.

---

## Privacidad

La aplicación no envía información a ningún servidor. No usa cookies, analítica ni servicios externos. El historial se guarda en `localStorage` del navegador y desaparece si se borran los datos del sitio. Al abrir el archivo directamente, todo el procesamiento ocurre en el equipo.

---

## Pruebas realizadas

- Entrenamiento del árbol: 1 800 casos, 115 nodos internos, 116 hojas, profundidad 16.
- Análisis por lista de síntomas: resultado, confianza, hoja, recorrido y distribución sin errores en consola.
- Cuestionario guiado completo hasta una hoja y generación del diagnóstico final.
- Resumen parcial, retroceso y corrección de la última respuesta.
- Historial: guardar, abrir, eliminar y vaciar con la clave `v2`.
- Informe imprimible: origen “Cuestionario guiado”, tablas, recorrido y distribución.
- Navegación por las cinco vistas: inicio, resultado, historial, árbol ID3 y acerca de.
- Tema claro y responsive a 390 px sin desbordes horizontales.
- Consola del navegador sin errores durante los flujos probados.

---

## Limitaciones

- **Dataset sintético:** no proviene de fallas reales; las métricas no generalizan automáticamente.
- **Cobertura finita:** 30 causas y 58 síntomas no agotan todos los problemas posibles.
- **Entrada manual:** no se leen sensores reales; el usuario declara los síntomas.
- **Confianza, no probabilidad:** el porcentaje es la proporción de la causa dentro de una hoja del árbol, no una probabilidad estadística calibrada.
- **Hojas pequeñas:** una hoja con pocos casos puede dar 100 % con poca evidencia; la interfaz muestra el tamaño de la hoja para que el resultado se interprete con cautela.
- **Almacenamiento local:** el historial vive en el navegador y no se sincroniza entre equipos.
- **Prototipo académico:** no sustituye a un técnico, especialmente ante olor a quemado, chispas, riesgo eléctrico o pérdida de datos.

---

## Documentación

- `README.md`: esta guía técnica.
- `Informe-DiagnostiPC.docx`: informe académico con portada, marco teórico, arquitectura, resultados, pruebas, conclusiones y anexos.

---

## Contexto académico

Proyecto desarrollado para un curso académico. El objetivo es demostrar, con una implementación funcional y explicable, cómo un árbol de decisión ID3 aprende de casos sintéticos, clasifica fallas de computadora y permite auditar cada decisión recorriendo sus preguntas.

Uso académico y educativo.
