# DiagnostiPC

Aplicación web académica para diagnosticar fallas de hardware y de Windows mediante un enfoque híbrido que combina un sistema experto de reglas, Naive Bayes, un árbol de decisión ID3 y lógica difusa para estimar la causa más probable y recomendar pasos de verificación y solución.

Está construida únicamente con **HTML, CSS y JavaScript**, sin frameworks, sin proceso de compilación, sin dependencias externas y sin conexión a internet. Todos los datos permanecen en el navegador.

> **Nota académica:** el dataset utilizado para entrenar los modelos es sintético. Las métricas describen la coherencia del sistema con ese dataset, no el desempeño que tendría con fallas reales. La aplicación es un prototipo educativo y no sustituye la evaluación de un técnico.

---

## Características

- **58 síntomas** organizados en **9 categorías**: encendido, arranque, rendimiento, pantalla, temperatura, ruidos, almacenamiento, periféricos y seguridad.
- **30 reglas expertas** con causa, componente afectado, gravedad, explicación, prueba de confirmación y soluciones.
- **Dos formas de diagnosticar**:
  - Lista de síntomas con buscador, filtros por categoría y contador de selección.
  - Asistente guiado que recorre el árbol ID3 con preguntas de sí/no.
- **Mediciones opcionales** de temperatura de CPU/GPU y uso de disco/RAM para la capa difusa.
- **Resultado explicable**: confianza global, aporte de cada modelo, consenso, evidencias, explicación, prueba recomendada, soluciones y otras hipótesis.
- **Historial local** de hasta 40 diagnósticos, con opción de recuperar, eliminar o vaciar.
- **Informe imprimible** en formato A4, con síntomas, mediciones, desglose, soluciones y espacio para firma. Puede guardarse como PDF desde el navegador.
- **Interfaz responsive** validada a 390 px de ancho, sin desbordes horizontales.
- **100 % offline**: no hay CDN, API, backend ni telemetría.

---

## Cómo ejecutar

### Opción 1: abrir directamente

Abre `index.html` con un navegador moderno (Chrome, Edge, Firefox u Opera). El entrenamiento de los modelos se ejecuta al cargar la página y tarda menos de un segundo.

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
├── index.html              Interfaz: inicio, resultado, historial, modelos y acerca de
├── css/
│   ├── estilos.css         Estilos generales, componentes y responsive
│   └── impresion.css       Reglas del informe imprimible
├── js/
│   ├── datos.js            Base de conocimiento: categorías, 58 síntomas y 30 reglas
│   ├── motor-reglas.js     Sistema experto con encadenamiento hacia adelante
│   ├── dataset.js          Generador determinista del dataset sintético
│   ├── naive-bayes.js      Clasificador Bernoulli con suavizado de Laplace
│   ├── arbol-decision.js   Árbol ID3 con pre-poda y recorrido guiado
│   ├── logica-difusa.js    Variables, conjuntos y reglas difusas
│   ├── ensamble.js         Combinación ponderada y cálculo de consenso
│   └── app.js              Estado, eventos, vistas, historial e informe
└── README.md
```

Los scripts se cargan en orden desde `index.html`; cada archivo expone un objeto global (`MotorReglas`, `NaiveBayes`, `ArbolDeDecision`, etc.). No se usan módulos ES ni herramientas de build para que el proyecto pueda abrirse con doble clic.

---

## Arquitectura del sistema

| Componente | Técnica | Peso en el resultado |
|---|---|---|
| Motor de reglas | Sistema experto, forward chaining, factores de certeza | 50 % |
| Naive Bayes | Clasificador probabilístico Bernoulli | 30 % |
| Árbol de decisión | ID3 con entropía y ganancia de información | 20 % |
| Lógica difusa | Inferencia tipo Sugeno de orden 0 | Hasta +12 puntos |

### Motor de reglas

Cada regla define un conjunto de síntomas con pesos de 1 a 4. La confianza se calcula por cobertura:

```text
cobertura  = peso de los síntomas marcados / peso total de la regla
confianza  = base × (0.30 + 0.70 × cobertura)
```

Si no coincide ningún síntoma clave (peso ≥ 3), la confianza se reduce a la mitad. El resultado se limita a 97 %. El motor también devuelve la explicación, la prueba de confirmación y las soluciones de la regla.

### Naive Bayes

Modelo Bernoulli con suavizado de Laplace:

```text
P(causa | síntomas) ∝ P(causa) · Π P(síntoma_i | causa)
```

Se usan log-probabilidades para evitar desbordamientos y una función softmax para normalizar las probabilidades. El modelo se entrena con el 80 % del dataset y se evalúa con el 20 % reservado.

### Árbol de decisión ID3

El árbol elige en cada nodo el síntoma con mayor ganancia de información:

```text
H(S) = −Σ p_i · log2(p_i)
Ganancia(S, A) = H(S) − Σ (|S_v| / |S|) · H(S_v)
```

Configuración de pre-poda: profundidad máxima 16, mínimo 8 muestras por nodo y ganancia mínima 0.005. El árbol resultante tiene 115 nodos, 116 hojas y 16 niveles. Además de votar en el ensamble, se usa para generar las preguntas del asistente guiado: la rama derecha corresponde a “Sí” y la izquierda a “No”.

### Lógica difusa

Convierte mediciones numéricas en etiquetas lingüísticas mediante funciones triangulares y trapezoidales:

| Variable | Rango | Conjuntos |
|---|---|---|
| Temperatura CPU | 0–100 °C | fría, normal, alta, crítica |
| Temperatura GPU | 0–100 °C | fría, normal, alta, crítica |
| Uso del disco | 0–100 % | bajo, medio, alto, saturado |
| Uso de RAM | 0–100 % | baja, media, alta, saturada |

Ocho reglas difusas refuerzan causas concretas (sobrecalentamiento, GPU, HDD, disco lleno y RAM insuficiente). El refuerzo máximo es de 12 puntos. Si el usuario no introduce mediciones, la capa difusa no participa.

### Ensamble

```text
puntaje = 0.50 · reglas + 0.30 · Bayes + 0.20 · árbol + refuerzo_difuso
```

El puntaje final se limita a 98 y se muestran las seis hipótesis con al menos 8 puntos. Para cada causa se calcula el **consenso**: en cuántos de los tres modelos aparece dentro del top 3. La interfaz muestra ese desglose para que el diagnóstico sea explicable.

---

## Base de conocimiento

Toda la knowledge base vive en `js/datos.js`:

- `CATEGORIAS`: 9 grupos usados por los filtros.
- `SINTOMAS`: 58 síntomas con id, categoría y texto.
- `REGLAS`: 30 reglas con causa, componente, gravedad, base, síntomas ponderados, explicación, prueba y soluciones.

Distribución de gravedad: 3 reglas críticas, 7 altas, 16 medias y 4 bajas.

### Agregar un síntoma o una regla

1. Añade el síntoma a `SINTOMAS` con un `id` único y una categoría existente.
2. Crea o amplía una regla en `REGLAS` usando ese `id` en `sintomas`.
3. Recarga la página. El dataset, Naive Bayes y el árbol se regeneran automáticamente.
4. Verifica la consola: `MotorReglas.validarBase()` reporta síntomas duplicados, categorías inexistentes, reglas sin soluciones o referencias rotas.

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

La generación combina los síntomas propios de cada regla según su peso, garantiza al menos un síntoma clave y agrega ruido controlado. La división es estratificada por causa.

### Resultados en el conjunto de prueba (360 casos)

| Modelo | Accuracy | Macro-F1 | Top-3 |
|---|---:|---:|---:|
| Naive Bayes | 95.83 % | 95.81 % | 100 % |
| Árbol ID3 | 72.22 % | 74.92 % | 77.22 % |

Validación de la base: 30/30 reglas reconocidas (con todos sus síntomas y solo con los clave), 58/58 síntomas referenciados y 0 errores de integridad.

**Interpretación:** Naive Bayes aprende muy bien la distribución del generador sintético. El árbol obtiene métricas menores por su naturaleza greedy, el ruido añadido y la pre-poda, pero sigue siendo valioso porque produce preguntas interpretables para el modo guiado. Estas cifras no deben presentarse como desempeño en casos reales.

---

## Modo guiado

1. En la pantalla de inicio se elige **Asistente guiado**.
2. El árbol pregunta por el síntoma que más reduce la incertidumbre en el nodo actual.
3. El usuario responde **Sí** o **No**. Cada respuesta se guarda y se muestra como un chip del recorrido.
4. **Atrás** permite corregir la última respuesta.
5. **No estoy seguro, terminar** genera un resumen parcial con la distribución del nodo actual.
6. Al llegar a una hoja, o al terminar antes, se muestra la hipótesis del árbol y se habilita **Ver diagnóstico completo**.
7. El ensamble final usa los síntomas confirmados con “Sí”. El resultado, el historial y el informe se etiquetan como **Cuestionario guiado**.

Si no se confirmó ningún síntoma, el sistema avisa y no permite cerrar el diagnóstico: el ensamble necesita al menos una evidencia positiva.

---

## Historial e informe

- Clave de almacenamiento: `diagnosticopc_historial_v1`.
- Máximo: 40 entradas; las más antiguas se descartan.
- Cada entrada guarda fecha, síntomas, mediciones, método y resultado principal.
- Desde el historial se puede abrir el detalle, eliminar una entrada o vaciar todo.
- **Imprimir / PDF** genera un informe A4 con encabezado, datos del análisis, síntomas, mediciones, desglose por modelo, soluciones, otras hipótesis y líneas de firma. El navegador permite guardarlo como PDF.

---

## Privacidad

La aplicación no envía información a ningún servidor. No usa cookies, analítica ni servicios externos. El historial y las mediciones se guardan en `localStorage` del navegador y desaparecen si se borran los datos del sitio. Al abrir el archivo directamente, todo el procesamiento ocurre en el equipo.

---

## Pruebas realizadas

- Validación de integridad de la base: 30 reglas, 58 síntomas, 0 errores.
- Análisis manual con tres síntomas de fuente: PSU 81 %, consenso 3/3.
- Recorrido guiado completo hasta la hoja de PSU: 100 % en la hoja y 75 % en el ensamble final con dos síntomas confirmados.
- Resumen parcial con un solo síntoma: sobrecalentamiento 45 %, etiqueta “Posible”.
- Retroceso, corrección de la última respuesta y terminación anticipada.
- Historial: guardar, abrir, eliminar y vaciar.
- Informe imprimible: origen “Cuestionario guiado”, tablas y saltos de página.
- Responsive a 390 px: selector, preguntas, botones, resumen, resultado e historial sin desbordes.
- Consola del navegador sin errores durante los flujos probados.

---

## Limitaciones

- **Dataset sintético:** no proviene de fallas reales; las métricas no generalizan automáticamente.
- **Cobertura finita:** 30 causas y 58 síntomas no agotan todos los problemas posibles.
- **Entrada manual:** no se leen sensores reales; las mediciones las introduce el usuario.
- **Confianza, no probabilidad:** el porcentaje del ensamble es un índice explicable, no una probabilidad estadística calibrada.
- **Almacenamiento local:** el historial vive en el navegador y no se sincroniza entre equipos.
- **Prototipo académico:** no sustituye a un técnico, especialmente ante olor a quemado, chispas, riesgo eléctrico o pérdida de datos.

---

## Documentación

- `README.md`: esta guía técnica.
- `Informe-DiagnostiPC.docx`: informe académico con portada, marco teórico, arquitectura, resultados, pruebas, conclusiones y anexos.

---

## Contexto académico

Proyecto desarrollado para un curso académico. El objetivo es demostrar, con una implementación funcional y explicable, cómo se combinan técnicas simbólicas (reglas), probabilísticas (Naive Bayes), de aprendizaje supervisado (árbol ID3) y de razonamiento aproximado (lógica difusa) en un mismo sistema.

Uso académico y educativo.
