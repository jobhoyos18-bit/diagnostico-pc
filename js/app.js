/* =====================================================================
   DIAGNOSTIPC — LÓGICA DE LA INTERFAZ
   ---------------------------------------------------------------------
   Estado, eventos, renderizado de vistas, historial y generación del
   informe imprimible. No usa frameworks ni módulos externos.
   ===================================================================== */

(() => {
  'use strict';

  /* ------------------------------ UTILIDADES ------------------------------ */
  const $ = (selector, contexto = document) => contexto.querySelector(selector);
  const $$ = (selector, contexto = document) => Array.from(contexto.querySelectorAll(selector));

  const escapar = (valor) =>
    String(valor ?? '').replace(/[&<>"']/g, (caracter) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[caracter]));

  const normalizar = (texto) =>
    String(texto ?? '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();

  const porcentaje = (valor) => `${Number(valor || 0).toFixed(1)} %`;

  const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

  const barra = (valor, clase = '') => {
    const ancho = Math.max(0, Math.min(100, Number(valor) || 0));
    return `<div class="barra ${clase}"><span style="width:${ancho}%"></span></div>`;
  };

  const formatearFecha = (fechaIso) => {
    try {
      return new Intl.DateTimeFormat('es-PE', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      }).format(new Date(fechaIso));
    } catch {
      return String(fechaIso);
    }
  };

  const ICONOS = {
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 5 5L20 7"/></svg>',
    cerrar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    basura: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 10v6M14 10v6"/></svg>',
    reloj: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    imprimir: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9V3h12v6M6 18H4a1 1 0 0 1-1-1v-6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6a1 1 0 0 1-1 1h-2"/><rect x="6" y="14" width="12" height="7" rx="1"/></svg>',
    nuevo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    historial: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7M3 4v5h5"/><path d="M12 7v5l3 2"/></svg>',
    alerta: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4M12 17h.01"/></svg>',
    chispa: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3Z"/><path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z"/></svg>',
    cerebro: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 3A3.5 3.5 0 0 0 6 6.5c0 .6.1 1.1.4 1.6A3.5 3.5 0 0 0 4 11.5 3.5 3.5 0 0 0 6.5 15c.2 1.7 1.6 3 3.4 3 .2 1.7 1.6 3 3.1 3V3a3 3 0 0 0-3.5 0Z"/><path d="M14.5 3A3.5 3.5 0 0 1 18 6.5c0 .6-.1 1.1-.4 1.6a3.5 3.5 0 0 1 2.4 3.4 3.5 3.5 0 0 1-2.5 3.5c-.2 1.7-1.6 3-3.4 3"/></svg>',
    arbol: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="2" width="6" height="5" rx="1"/><rect x="2" y="17" width="6" height="5" rx="1"/><rect x="16" y="17" width="6" height="5" rx="1"/><path d="M12 7v5M5 17v-2h14v2"/></svg>',
    reglas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 3H4v5M15 3h5v5M9 21H4v-5M15 21h5v-5"/><rect x="8" y="8" width="8" height="8" rx="1"/></svg>',
    difuso: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 18c3 0 3-12 6-12s3 12 6 12 3-6 6-6"/></svg>',
    buscar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>'
  };

  const CLAVE_HISTORIAL = 'diagnosticopc_historial_v1';
  const MAX_HISTORIAL = 40;

  /* ------------------------------ ESTADO ------------------------------ */
  const estado = {
    vista: 'inicio',
    modo: 'lista',
    seleccionados: new Set(),
    categoria: 'todas',
    busqueda: '',
    mediciones: { tempCPU: null, tempGPU: null, usoDisco: null, usoRAM: null },
    modelos: null,
    listo: false,
    errorIA: false,
    resultado: null,
    ultimoAnalisis: null,
    historial: [],
    guiado: {
      iniciado: false,
      nodo: null,
      respuestas: [],
      sintomas: new Set(),
      resumen: false,
      parcial: false
    }
  };

  let temporizadorToast = null;

  /* ------------------------------ INICIO ------------------------------ */
  function iniciar() {
    const erroresBase = MotorReglas.validarBase();
    if (erroresBase.length > 0) {
      console.warn('[DiagnostiPC] Errores en la base de conocimiento:', erroresBase);
    }

    $('#stat-sintomas').textContent = SINTOMAS.length;
    $('#stat-reglas').textContent = REGLAS.length;

    renderizarFiltros();
    renderizarSintomas();
    cargarHistorial();
    conectarEventos();
    actualizarSeleccion();
    aplicarFiltros();
    renderizarGuiado();
    entrenarModelos();
  }

  /* ------------------------------ MODELOS ------------------------------ */
  function entrenarModelos() {
    const estadoEl = $('#estado-modelos');
    const textoEl = $('#texto-estado-modelos');

    // Dejamos que el navegador pinte la interfaz antes de entrenar.
    setTimeout(() => {
      try {
        const dataset = Dataset.obtener();
        const nb = NaiveBayes.entrenar(dataset.entrenamiento);
        const arbol = ArbolDeDecision.entrenar(dataset.entrenamiento, {
          maxProfundidad: 16,
          minMuestras: 8
        });
        const metricasNB = NaiveBayes.evaluar(nb, dataset.prueba);
        const metricasArbol = ArbolDeDecision.evaluar(arbol, dataset.prueba);

        estado.modelos = { dataset, bayes: nb, arbol, metricasNB, metricasArbol };
        estado.listo = true;

        estadoEl.classList.add('listo');
        textoEl.textContent = 'Modelos listos';
        actualizarSeleccion();
        renderizarGuiado();

        if (estado.vista === 'modelos') renderizarModelos();

        console.info('[DiagnostiPC] Modelos entrenados', {
          casos: dataset.filas.length,
          entrenamiento: dataset.entrenamiento.length,
          prueba: dataset.prueba.length,
          accuracyNB: metricasNB.accuracy,
          accuracyArbol: metricasArbol.accuracy,
          hojasArbol: arbol.hojas
        });
      } catch (error) {
        console.error(error);
        estado.errorIA = true;
        estadoEl.classList.add('error');
        textoEl.textContent = 'Error al entrenar';
        renderizarGuiado();
        mostrarToast('No se pudieron entrenar los modelos. Revisa la consola.', 'error');
      }
    }, 80);
  }

  /* ------------------------------ FILTROS ------------------------------ */
  function renderizarFiltros() {
    const contenedor = $('#filtros');
    const botones = [
      `<button type="button" class="chip-filtro activo" data-categoria="todas">Todas <span class="cuenta">${SINTOMAS.length}</span></button>`
    ];

    for (const categoria of CATEGORIAS) {
      const cantidad = SINTOMAS.filter((s) => s.categoria === categoria.id).length;
      botones.push(
        `<button type="button" class="chip-filtro" data-categoria="${categoria.id}">
          <span aria-hidden="true">${categoria.icono}</span> ${escapar(categoria.nombre)}
          <span class="cuenta">${cantidad}</span>
        </button>`
      );
    }

    contenedor.innerHTML = botones.join('');
  }

  function renderizarSintomas() {
    const contenedor = $('#lista-sintomas');
    const secciones = [];

    for (const categoria of CATEGORIAS) {
      const sintomas = SINTOMAS.filter((s) => s.categoria === categoria.id);
      if (sintomas.length === 0) continue;

      secciones.push(`
        <section class="categoria" data-categoria="${categoria.id}" aria-labelledby="cat-${categoria.id}">
          <div class="categoria-cabecera">
            <span class="categoria-icono" aria-hidden="true">${categoria.icono}</span>
            <span class="categoria-titulo" id="cat-${categoria.id}">${escapar(categoria.nombre)}</span>
            <span class="categoria-cuenta" data-cuenta-categoria="${categoria.id}">0/${sintomas.length}</span>
          </div>
          <div class="grid-sintomas">
            ${sintomas.map((sintoma) => `
              <label class="sintoma" data-id="${sintoma.id}" data-categoria="${categoria.id}" data-busqueda="${normalizar(sintoma.texto)}">
                <input type="checkbox" data-sintoma="${sintoma.id}" ${estado.seleccionados.has(sintoma.id) ? 'checked' : ''}>
                <span class="caja-check" aria-hidden="true">${ICONOS.check}</span>
                <span class="sintoma-texto">${escapar(sintoma.texto)}</span>
              </label>
            `).join('')}
          </div>
        </section>
      `);
    }

    contenedor.innerHTML = secciones.join('');
    actualizarCuentasCategoria();
  }

  function aplicarFiltros() {
    const busqueda = normalizar(estado.busqueda.trim());
    let visibles = 0;

    $$('.categoria').forEach((seccion) => {
      const categoria = seccion.dataset.categoria;
      const coincideCategoria = estado.categoria === 'todas' || estado.categoria === categoria;
      let visiblesCategoria = 0;

      $$('.sintoma', seccion).forEach((etiqueta) => {
        const coincideTexto = !busqueda || etiqueta.dataset.busqueda.includes(busqueda);
        const visible = coincideCategoria && coincideTexto;
        etiqueta.classList.toggle('oculto', !visible);
        if (visible) visiblesCategoria++;
      });

      seccion.classList.toggle('oculto', visiblesCategoria === 0);
      visibles += visiblesCategoria;
    });

    $('#contador-visibles').textContent = `${visibles} síntoma${visibles === 1 ? '' : 's'}`;
    $('#sin-resultados').classList.toggle('oculto', visibles > 0);
    $('#btn-limpiar-busqueda').classList.toggle('oculto', !estado.busqueda);
  }

  function actualizarCuentasCategoria() {
    $$('[data-cuenta-categoria]').forEach((elemento) => {
      const categoria = elemento.dataset.cuentaCategoria;
      const total = SINTOMAS.filter((s) => s.categoria === categoria).length;
      const marcados = SINTOMAS.filter(
        (s) => s.categoria === categoria && estado.seleccionados.has(s.id)
      ).length;
      elemento.textContent = `${marcados}/${total}`;
      elemento.style.color = marcados > 0 ? 'var(--cian)' : '';
    });
  }

  /* ------------------------------ SELECCIÓN ------------------------------ */
  function actualizarSeleccion() {
    const cantidad = estado.seleccionados.size;

    $('#contador-seleccion').textContent = cantidad;
    $('#contador-movil').textContent = cantidad;
    actualizarCuentasCategoria();
    renderizarChips();

    const deshabilitado = cantidad === 0 || !estado.listo;
    $('#btn-analizar').disabled = deshabilitado;
    $('#btn-analizar-movil').disabled = deshabilitado;
  }

  function renderizarChips() {
    const contenedor = $('#chips-seleccion');

    if (estado.seleccionados.size === 0) {
      contenedor.innerHTML = '<p class="texto-suave">Aún no has marcado síntomas.</p>';
      return;
    }

    contenedor.innerHTML = Array.from(estado.seleccionados)
      .map((id) => {
        const sintoma = SINTOMAS_POR_ID[id];
        if (!sintoma) return '';
        return `<span class="chip-seleccion" title="${escapar(sintoma.texto)}">
          <span>${escapar(sintoma.texto)}</span>
          <button type="button" data-quitar="${id}" aria-label="Quitar ${escapar(sintoma.texto)}">${ICONOS.cerrar}</button>
        </span>`;
      })
      .join('');
  }

  function quitarSintoma(id) {
    estado.seleccionados.delete(id);
    const input = $(`input[data-sintoma="${id}"]`);
    if (input) {
      input.checked = false;
      input.closest('.sintoma').classList.remove('activo');
    }
    actualizarSeleccion();
  }

  function limpiarSeleccion() {
    estado.seleccionados.clear();
    $$('input[data-sintoma]').forEach((input) => {
      input.checked = false;
      input.closest('.sintoma').classList.remove('activo');
    });
    actualizarSeleccion();
  }

  /* ------------------------------ MEDICIONES ------------------------------ */
  function actualizarMedicionUI(variable) {
    const variableConfig = LogicaDifusa.VARIABLES[variable];
    const checkbox = $(`input[data-medicion="${variable}"]`);
    const rango = $(`input[data-rango="${variable}"]`);
    const salida = $(`[data-valor="${variable}"]`);
    if (!variableConfig || !checkbox || !rango || !salida) return;

    const activa = checkbox.checked;
    rango.disabled = !activa;
    checkbox.closest('.medicion').classList.toggle('activa', activa);

    const valor = Number(rango.value);
    salida.textContent = `${valor} ${variableConfig.unidad}`;

    estado.mediciones[variable] = activa ? valor : null;
  }

  function limpiarMediciones() {
    for (const variable of Object.keys(LogicaDifusa.VARIABLES)) {
      const variableConfig = LogicaDifusa.VARIABLES[variable];
      const checkbox = $(`input[data-medicion="${variable}"]`);
      const rango = $(`input[data-rango="${variable}"]`);
      const salida = $(`[data-valor="${variable}"]`);
      if (!checkbox || !rango || !salida) continue;

      checkbox.checked = false;
      rango.value = variableConfig.valorPorDefecto;
      rango.disabled = true;
      salida.textContent = `${variableConfig.valorPorDefecto} ${variableConfig.unidad}`;
      checkbox.closest('.medicion').classList.remove('activa');
      estado.mediciones[variable] = null;
    }
  }

  function leerMediciones() {
    const mediciones = {};
    for (const [variable, valor] of Object.entries(estado.mediciones)) {
      if (valor !== null && Number.isFinite(Number(valor))) {
        mediciones[variable] = Number(valor);
      }
    }
    return mediciones;
  }

  /* ------------------------------ ANÁLISIS ------------------------------ */
  function analizar() {
    if (!estado.listo) {
      mostrarToast('Los modelos todavía se están entrenando. Espera un momento.', 'error');
      return;
    }
    if (estado.seleccionados.size === 0) {
      mostrarToast('Marca al menos un síntoma para analizar.');
      return;
    }

    const sintomas = Array.from(estado.seleccionados);
    const mediciones = leerMediciones();
    const fecha = new Date().toISOString();

    try {
      const resultado = Ensamble.analizar({
        sintomas,
        mediciones,
        modelos: estado.modelos
      });

      estado.resultado = resultado;
      guardarEnHistorial(resultado, sintomas, mediciones, fecha, 'lista');
      renderizarResultado(resultado, {
        sintomas,
        mediciones,
        fecha,
        desdeHistorial: false,
        metodo: 'lista'
      });
      cambiarVista('resultado');
    } catch (error) {
      console.error(error);
      mostrarToast('Ocurrió un error al analizar. Revisa la consola.', 'error');
    }
  }

  /* ------------------------------ MODO GUIADO ------------------------------ */
  function crearEstadoGuiado() {
    return {
      iniciado: false,
      nodo: null,
      respuestas: [],
      sintomas: new Set(),
      resumen: false,
      parcial: false
    };
  }

  function cambiarModo(modo, desplazar = false) {
    if (modo !== 'lista' && modo !== 'guiado') return;

    estado.modo = modo;

    $$('.modo-opcion').forEach((boton) => {
      const activo = boton.dataset.modo === modo;
      boton.classList.toggle('activo', activo);
      boton.setAttribute('aria-pressed', activo ? 'true' : 'false');
    });

    $('#vista-inicio').classList.toggle('modo-guiado', modo === 'guiado');
    document.body.classList.toggle('modo-guiado-activo', modo === 'guiado');
    $('#bloque-guiado').classList.toggle('oculto', modo !== 'guiado');

    if (modo === 'guiado') renderizarGuiado();

    if (desplazar) {
      const destino = modo === 'guiado' ? $('#bloque-guiado') : $('.selector-modo');
      if (destino) destino.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function renderizarGuiado() {
    const g = estado.guiado;
    const intro = $('#guiado-intro');
    const pregunta = $('#guiado-pregunta');
    const resumen = $('#guiado-resumen');
    const cabecera = $('#guiado-cabecera');
    const camino = $('#guiado-camino');
    const botonIniciar = $('#btn-iniciar-guiado');

    if (!intro || !pregunta || !resumen) return;

    if (!g.iniciado) {
      intro.classList.remove('oculto');
      pregunta.classList.add('oculto');
      resumen.classList.add('oculto');
      cabecera.classList.add('oculto');
      camino.classList.add('oculto');
      camino.innerHTML = '';

      botonIniciar.disabled = !estado.listo;
      botonIniciar.textContent = estado.listo
        ? 'Comenzar cuestionario'
        : estado.errorIA
          ? 'Modelos no disponibles'
          : 'Entrenando modelos…';

      const aviso = $('#guiado-aviso-seleccion');
      const cantidad = estado.seleccionados.size;
      if (cantidad > 0) {
        aviso.textContent = `Tienes ${cantidad} síntoma${cantidad === 1 ? '' : 's'} marcado${cantidad === 1 ? '' : 's'} en la lista. Al comenzar el cuestionario se limpiará esa selección.`;
        aviso.classList.remove('oculto');
      } else {
        aviso.classList.add('oculto');
      }
      return;
    }

    intro.classList.add('oculto');
    cabecera.classList.remove('oculto');
    renderizarCaminoGuiado();

    if (g.resumen) {
      pregunta.classList.add('oculto');
      resumen.classList.remove('oculto');
      renderizarResumenGuiado();
      return;
    }

    resumen.classList.add('oculto');
    pregunta.classList.remove('oculto');

    const nodo = g.nodo;
    if (!nodo || nodo.tipo !== 'nodo') {
      estado.guiado = crearEstadoGuiado();
      renderizarGuiado();
      return;
    }

    const sintoma = SINTOMAS_POR_ID[nodo.feature];
    const categoria = sintoma ? CATEGORIAS.find((c) => c.id === sintoma.categoria) : null;

    $('#guiado-paso').textContent = `Pregunta ${g.respuestas.length + 1}`;
    $('#guiado-nivel').textContent = `Nivel ${nodo.profundidad + 1}`;
    $('#guiado-categoria').textContent = categoria ? `${categoria.icono} ${categoria.nombre}` : 'Síntoma';
    $('#guiado-texto-pregunta').textContent = sintoma ? sintoma.texto : nodo.feature;
    $('#btn-guiado-atras').disabled = g.respuestas.length === 0;
  }

  function renderizarCaminoGuiado() {
    const g = estado.guiado;
    const camino = $('#guiado-camino');
    if (!camino) return;

    if (g.respuestas.length === 0) {
      camino.innerHTML = '';
      camino.classList.add('oculto');
      return;
    }

    camino.classList.remove('oculto');
    camino.innerHTML = g.respuestas.map((respuesta) => {
      const sintoma = SINTOMAS_POR_ID[respuesta.feature];
      const texto = sintoma ? sintoma.texto : respuesta.feature;
      return `<span class="guiado-chip ${respuesta.respuesta ? 'si' : 'no'}" title="${escapar(texto)}: ${respuesta.respuesta ? 'Sí' : 'No'}">
        <span class="guiado-chip-icono" aria-hidden="true">${respuesta.respuesta ? '✓' : '✕'}</span>
        <span class="guiado-chip-texto">${escapar(texto)}</span>
      </span>`;
    }).join('');
  }

  function renderizarResumenGuiado() {
    const g = estado.guiado;
    const nodo = g.nodo;
    if (!nodo) return;

    const distribucion = Object.entries(nodo.distribucion || {})
      .map(([causa, probabilidad]) => ({ causa, probabilidad: probabilidad * 100 }))
      .sort((a, b) => b.probabilidad - a.probabilidad);
    const top = distribucion[0];
    const esHoja = nodo.tipo === 'hoja';

    $('#guiado-paso').textContent = esHoja ? 'Fin del recorrido' : 'Resumen parcial';
    $('#guiado-nivel').textContent = `Nivel ${nodo.profundidad + 1}`;
    $('#guiado-resumen-eyebrow').textContent = esHoja ? 'Resultado del árbol' : 'Recorrido incompleto';
    $('#guiado-resumen-titulo').textContent = esHoja
      ? 'El árbol llegó a una conclusión'
      : 'Esto es lo que ve el árbol hasta ahora';
    $('#guiado-resumen-texto').textContent = esHoja
      ? 'Con tus respuestas, el árbol de decisión llegó a esta hoja. El ensamble completo contrastará esta hipótesis con el motor de reglas y Naive Bayes.'
      : 'Terminaste antes de llegar a una hoja. Esta es la lectura del nodo actual; puedes completar el diagnóstico con los síntomas que confirmaste.';

    $('#guiado-hipotesis-etiqueta').textContent = esHoja
      ? 'Causa más probable en esta hoja'
      : 'Causa más probable en este punto';
    $('#guiado-causa-hoja').textContent = top ? top.causa : 'Sin datos suficientes';
    $('#guiado-prob-hoja').textContent = top ? `${Math.round(top.probabilidad)}%` : '—';

    $('#guiado-distribucion').innerHTML = distribucion.slice(0, 4).map((item) => `
      <div class="guiado-distribucion-fila">
        <div class="guiado-distribucion-cabecera">
          <span>${escapar(item.causa)}</span>
          <strong>${Math.round(item.probabilidad)} %</strong>
        </div>
        ${barra(item.probabilidad)}
      </div>
    `).join('');

    const sinSintomas = g.sintomas.size === 0;
    const alerta = $('#guiado-alerta');
    if (sinSintomas) {
      alerta.innerHTML = `${ICONOS.alerta}<div><strong>No confirmaste ningún síntoma.</strong> El ensamble necesita al menos una respuesta “Sí” para calcular el diagnóstico. Vuelve a empezar o usa la lista de síntomas.</div>`;
      alerta.classList.remove('oculto');
    } else {
      alerta.innerHTML = '';
      alerta.classList.add('oculto');
    }

    $('#btn-guiado-final').disabled = sinSintomas || !estado.listo;
    $('#btn-guiado-resumen-atras').disabled = g.respuestas.length === 0;
  }

  function iniciarGuiado() {
    if (!estado.listo || !estado.modelos || !estado.modelos.arbol) {
      mostrarToast('Los modelos todavía se están entrenando. Espera un momento.', 'error');
      return;
    }

    limpiarSeleccion();
    limpiarMediciones();

    estado.guiado = {
      iniciado: true,
      nodo: estado.modelos.arbol.raiz,
      respuestas: [],
      sintomas: new Set(),
      resumen: false,
      parcial: false
    };

    if (!estado.guiado.nodo || estado.guiado.nodo.tipo === 'hoja') {
      estado.guiado.resumen = true;
    }

    renderizarGuiado();

    const bloque = $('#bloque-guiado');
    if (bloque) bloque.scrollIntoView({ behavior: 'smooth', block: 'start' });

    const pregunta = $('#guiado-texto-pregunta');
    if (pregunta && !estado.guiado.resumen) pregunta.focus({ preventScroll: true });
  }

  function responderGuiado(respuesta) {
    const g = estado.guiado;
    if (!g.iniciado || g.resumen) return;

    const nodo = g.nodo;
    if (!nodo || nodo.tipo !== 'nodo') return;

    const valor = Boolean(respuesta);
    g.respuestas.push({ feature: nodo.feature, respuesta: valor });
    if (valor) g.sintomas.add(nodo.feature);

    g.nodo = valor ? nodo.der : nodo.izq;

    if (!g.nodo || g.nodo.tipo === 'hoja') {
      g.resumen = true;
      g.parcial = false;
    }

    renderizarGuiado();
  }

  function atrasGuiado() {
    const g = estado.guiado;
    if (!g.iniciado || g.respuestas.length === 0) return;

    const ultima = g.respuestas.pop();
    if (ultima.respuesta) g.sintomas.delete(ultima.feature);

    let nodo = estado.modelos.arbol.raiz;
    for (const respuesta of g.respuestas) {
      nodo = respuesta.respuesta ? nodo.der : nodo.izq;
    }

    if (!nodo) {
      reiniciarGuiado();
      return;
    }

    g.nodo = nodo;
    g.resumen = false;
    g.parcial = false;
    renderizarGuiado();
  }

  function terminarGuiado() {
    const g = estado.guiado;
    if (!g.iniciado) return;

    if (g.respuestas.length === 0) {
      mostrarToast('Responde al menos una pregunta o cambia a la lista de síntomas.');
      return;
    }

    g.resumen = true;
    g.parcial = Boolean(g.nodo && g.nodo.tipo !== 'hoja');
    renderizarGuiado();
  }

  function finalizarGuiado() {
    const g = estado.guiado;
    if (!g.iniciado || !estado.listo) return;

    const sintomas = Array.from(g.sintomas);
    if (sintomas.length === 0) {
      mostrarToast('No hay síntomas confirmados. Responde “Sí” a alguna pregunta o usa la lista.', 'error');
      return;
    }

    try {
      const resultado = Ensamble.analizar({
        sintomas,
        mediciones: {},
        modelos: estado.modelos
      });

      if (!resultado.resultados.length) {
        mostrarToast('Con esos síntomas no hay evidencia suficiente. Prueba con más respuestas o usa la lista.', 'error');
        return;
      }

      const fecha = new Date().toISOString();
      estado.resultado = resultado;
      guardarEnHistorial(resultado, sintomas, {}, fecha, 'guiado');
      renderizarResultado(resultado, {
        sintomas,
        mediciones: {},
        fecha,
        desdeHistorial: false,
        metodo: 'guiado'
      });
      reiniciarGuiado();
      cambiarVista('resultado');
    } catch (error) {
      console.error(error);
      mostrarToast('Ocurrió un error al cerrar el cuestionario. Revisa la consola.', 'error');
    }
  }

  function reiniciarGuiado() {
    estado.guiado = crearEstadoGuiado();
    renderizarGuiado();
  }

  /* ------------------------------ RESULTADO ------------------------------ */
  function renderizarResultado(resultado, opciones = {}) {
    const contenedor = $('#contenido-resultado');
    const top = resultado.resultados[0];
    const fecha = opciones.fecha || new Date().toISOString();
    const sintomas = opciones.sintomas || Array.from(estado.seleccionados);
    const mediciones = opciones.mediciones || leerMediciones();
    const metodo = opciones.metodo || 'lista';

    estado.ultimoAnalisis = { resultado, sintomas, mediciones, fecha, metodo };

    if (!top) {
      contenedor.innerHTML = `
        <div class="estado-vacio" style="margin-top:40px">
          <span class="vacio-icono">🤔</span>
          <h3>No se pudo determinar una causa</h3>
          <p>Los síntomas marcados no coinciden con ninguna regla ni patrón conocido. Prueba agregando más síntomas.</p>
          <button type="button" class="btn btn-primario" data-accion="nuevo">Volver a intentar</button>
        </div>`;
      return;
    }

    const confianza = top.puntaje;
    const nivel = NIVELES_CONFIANZA.find((n) => confianza >= n.min) || NIVELES_CONFIANZA[NIVELES_CONFIANZA.length - 1];
    const gravedad = ETIQUETAS_GRAVEDAD[top.gravedad] || 'Media';
    const circunferencia = 2 * Math.PI * 54;
    const desplazamiento = circunferencia * (1 - confianza / 100);

    const textosConsenso = {
      3: 'Los 3 modelos coinciden',
      2: '2 de 3 modelos coinciden',
      1: 'Solo 1 modelo lo señala',
      0: 'Sin coincidencia entre modelos'
    };
    const textoConsenso = textosConsenso[top.enTop] || textosConsenso[0];
    const insigniaMetodo = metodo === 'guiado'
      ? `<span class="insignia insignia-metodo">${ICONOS.arbol} Cuestionario guiado</span>`
      : '';

    const regla = top.regla;
    const explicacion = regla
      ? regla.explicacion
      : `La hipótesis "${top.causa}" aparece en el resultado combinado de los modelos, aunque no hay una regla experta específica que la respalde.`;
    const prueba = regla
      ? regla.prueba
      : 'Confirma la hipótesis con pruebas de hardware y revisa el Visor de eventos de Windows antes de reemplazar componentes.';
    const pasos = regla
      ? regla.soluciones
      : [
          'Respalda la información importante antes de hacer cambios.',
          'Revisa el Visor de eventos y las temperaturas del equipo.',
          'Prueba los componentes sospechosos uno por uno.',
          'Si no puedes confirmarlo, consulta con un técnico.'
        ];

    const evidencias = regla
      ? regla.coincidencias
          .map((c) => SINTOMAS_POR_ID[c.id]?.texto)
          .filter(Boolean)
      : sintomas.map((id) => SINTOMAS_POR_ID[id]?.texto).filter(Boolean);

    const aportes = [
      { nombre: 'Motor de reglas', valor: top.aportes.reglas, peso: 'peso 50 %', clase: '' },
      { nombre: 'Naive Bayes', valor: top.aportes.bayes, peso: 'peso 30 %', clase: 'verde' },
      { nombre: 'Árbol de decisión', valor: top.aportes.arbol, peso: 'peso 20 %', clase: 'amarilla' },
      {
        nombre: 'Lógica difusa',
        valor: resultado.difuso.activo ? top.aportes.difuso : null,
        peso: resultado.difuso.activo ? 'ajuste al alza' : 'sin mediciones',
        clase: ''
      }
    ];

    const otras = resultado.resultados.slice(1, 5);

    const htmlOtras = otras.length
      ? otras.map((otra) => `
          <div class="otra-causa">
            <div class="otra-causa-info">
              <div class="otra-causa-nombre">
                <span class="punto-gravedad ${otra.gravedad}"></span>${escapar(otra.causa)}
              </div>
            </div>
            <span class="otra-causa-porcentaje">${otra.puntaje} %</span>
            ${barra(otra.puntaje)}
          </div>
        `).join('')
      : '<p class="texto-suave">No hay otras hipótesis con evidencia suficiente.</p>';

    const htmlAportes = aportes.map((aporte) => `
      <div class="aporte">
        <div class="aporte-cabecera">
          <span>${escapar(aporte.nombre)}</span>
          <strong>${aporte.valor === null ? '—' : `${Math.round(aporte.valor)} %`}</strong>
        </div>
        ${barra(aporte.valor || 0, aporte.clase)}
        <small>${escapar(aporte.peso)}</small>
      </div>
    `).join('');

    const htmlEvidencias = evidencias.length
      ? evidencias.map((texto) => `<span class="chip-evidencia">${escapar(texto)}</span>`).join('')
      : '<span class="texto-suave">Sin evidencias registradas.</span>';

    const htmlPasos = pasos.map((paso) => `<li>${escapar(paso)}</li>`).join('');

    const desgloseReglas = resultado.modelosTop.reglas
      .map((r) => `<li><strong>${escapar(r.causa)}</strong><span>${r.confianza} %</span></li>`)
      .join('') || '<li><span>Sin coincidencias</span></li>';

    const desgloseBayes = resultado.modelosTop.bayes
      .map((b) => `<li><strong>${escapar(b.causa)}</strong><span>${porcentaje(b.probabilidad)}</span></li>`)
      .join('');

    const desgloseArbol = resultado.modelosTop.arbol
      .map((a) => `<li><strong>${escapar(a.causa)}</strong><span>${porcentaje(a.probabilidad)}</span></li>`)
      .join('');

    const camino = resultado.arbol.camino
      .map((paso) => {
        const sintoma = SINTOMAS_POR_ID[paso.feature];
        return `${escapar(sintoma ? sintoma.texto : paso.feature)}: <strong>${paso.respuesta ? 'Sí' : 'No'}</strong>`;
      })
      .join(' → ');

    const htmlDifuso = resultado.difuso.activo
      ? `<div class="modelo-col ancho-completo">
          <h4>Lectura difusa de las mediciones</h4>
          <div class="evidencia-chips">
            ${resultado.difuso.resumen.map((r) => `
              <span class="chip-evidencia">${escapar(r.nombre)}: ${r.valor}${escapar(r.unidad)} → ${escapar(r.etiqueta)} (${Math.round(r.grado * 100)} %)</span>
            `).join('')}
          </div>
          ${resultado.difuso.reglasActivadas.length ? `
            <div class="camino-arbol" style="margin-top:10px">
              ${resultado.difuso.reglasActivadas.map((r) => `SI ${escapar(r.nombreVariable)} es ${escapar(r.etiquetaConjunto.toLowerCase())} → refuerza la causa (${r.activacion} %)`).join('<br>')}
            </div>` : ''}
        </div>`
      : '';

    const htmlMediciones = resultado.difuso.activo
      ? `<div class="bloque">
          <div class="bloque-titulo">
            <span class="icono">${ICONOS.difuso}</span>
            <h3>Lectura difusa</h3>
          </div>
          <p>Las mediciones se tradujeron a conjuntos lingüísticos y ajustaron las hipótesis relacionadas.</p>
          <div class="evidencia-chips">
            ${resultado.difuso.resumen.map((r) => `<span class="chip-evidencia">${escapar(r.nombre)}: ${r.valor}${escapar(r.unidad)} → ${escapar(r.etiqueta)}</span>`).join('')}
          </div>
        </div>`
      : '';

    const avisoDiscrepancia = top.enTop < 2
      ? `<div class="aviso-discrepancia">
          ${ICONOS.alerta}
          <div><strong>Los modelos no coinciden del todo.</strong> La causa principal la señala solo una parte del ensamble. Tómalo como una hipótesis a confirmar, no como un hecho.</div>
        </div>`
      : '';

    contenedor.innerHTML = `
      <div class="resultado-encabezado">
        <div>
          <span class="eyebrow">Resultado del análisis</span>
          <h1 id="titulo-resultado">Diagnóstico generado</h1>
          <p class="resultado-fecha">${escapar(formatearFecha(fecha))} · ${sintomas.length} síntoma${sintomas.length === 1 ? '' : 's'} analizado${sintomas.length === 1 ? '' : 's'}${metodo === 'guiado' ? ' · cuestionario guiado' : ''}${opciones.desdeHistorial ? ' · recuperado del historial' : ''}</p>
        </div>
        <div class="acciones-resultado">
          <button type="button" class="btn btn-secundario" data-accion="nuevo">${ICONOS.nuevo} Nuevo análisis</button>
          <button type="button" class="btn btn-secundario" data-accion="historial">${ICONOS.historial} Historial</button>
          <button type="button" class="btn btn-primario" data-accion="imprimir">${ICONOS.imprimir} Imprimir / PDF</button>
        </div>
      </div>

      <div class="resultado-hero">
        <div class="anillo" aria-label="Confianza del diagnóstico: ${confianza} por ciento">
          <svg viewBox="0 0 140 140" aria-hidden="true">
            <defs>
              <linearGradient id="gradAnillo" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#22d3ee"></stop>
                <stop offset="100%" stop-color="#818cf8"></stop>
              </linearGradient>
            </defs>
            <circle class="pista" cx="70" cy="70" r="54"></circle>
            <circle class="progreso" cx="70" cy="70" r="54"
              stroke-dasharray="${circunferencia.toFixed(2)}"
              stroke-dashoffset="${desplazamiento.toFixed(2)}"></circle>
          </svg>
          <div class="anillo-centro">
            <strong>${confianza}%</strong>
            <small>confianza</small>
          </div>
        </div>

        <div class="hero-resultado-texto">
          <div class="fila-insignias">
            <span class="insignia gravedad-${top.gravedad}">Gravedad ${escapar(gravedad)}</span>
            <span class="insignia ${top.enTop >= 2 ? 'consenso' : 'disenso'}">${escapar(textoConsenso)}</span>
            <span class="insignia">${escapar(nivel.etiqueta)}</span>
            ${insigniaMetodo}
          </div>
          <h2>${escapar(top.causa)}</h2>
          <p class="resultado-componente">Componente o área: <strong>${escapar(top.componente)}</strong></p>
          <p class="resultado-resumen">${escapar(resultado.resumen)}</p>

          <div class="grid-aportes">${htmlAportes}</div>
        </div>
      </div>

      <div class="grid-resultado">
        <div class="bloque">
          <div class="bloque-titulo">
            <span class="icono">${ICONOS.cerebro}</span>
            <h3>¿Por qué se llegó a esta conclusión?</h3>
          </div>
          <p>${escapar(explicacion)}</p>
          <div class="evidencia-chips">${htmlEvidencias}</div>
        </div>

        <div class="bloque">
          <div class="bloque-titulo">
            <span class="icono">${ICONOS.reglas}</span>
            <h3>Otras posibles causas</h3>
          </div>
          <div class="otras-causas">${htmlOtras}</div>
        </div>
      </div>

      <div class="grid-resultado">
        <div class="bloque">
          <div class="bloque-titulo">
            <span class="icono">${ICONOS.buscar}</span>
            <h3>Cómo confirmarlo</h3>
          </div>
          <div class="caja-prueba"><strong>Prueba recomendada:</strong> ${escapar(prueba)}</div>
        </div>

        <div class="bloque">
          <div class="bloque-titulo">
            <span class="icono">${ICONOS.check}</span>
            <h3>Plan de acción</h3>
          </div>
          <ol class="lista-pasos">${htmlPasos}</ol>
        </div>
      </div>

      ${htmlMediciones}

      ${avisoDiscrepancia}

      <details class="desglose">
        <summary>
          Ver desglose de los modelos
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="m6 9 6 6 6-6"></path></svg>
        </summary>
        <div class="desglose-cuerpo">
          <div class="modelo-col">
            <h4>Motor de reglas · top 3</h4>
            <ol>${desgloseReglas}</ol>
          </div>
          <div class="modelo-col">
            <h4>Naive Bayes · top 3</h4>
            <ol>${desgloseBayes}</ol>
          </div>
          <div class="modelo-col">
            <h4>Árbol de decisión · top 3</h4>
            <ol>${desgloseArbol}</ol>
            ${camino ? `<div class="camino-arbol"><strong>Rama recorrida:</strong><br>${camino}</div>` : ''}
          </div>
          ${htmlDifuso}
        </div>
      </details>

      <div class="disclaimer">
        Este diagnóstico es orientativo y se basa en los síntomas que marcaste. No reemplaza la revisión de un técnico.
        Antes de abrir el equipo, desconéctalo de la corriente. Si hay olor a quemado, chispas o riesgo eléctrico,
        no lo enciendas y busca ayuda profesional.
      </div>
    `;
  }

  /* ------------------------------ HISTORIAL ------------------------------ */
  function cargarHistorial() {
    try {
      const crudo = localStorage.getItem(CLAVE_HISTORIAL);
      const datos = crudo ? JSON.parse(crudo) : [];
      estado.historial = Array.isArray(datos)
        ? datos.filter((entrada) => entrada && entrada.id && entrada.fecha && Array.isArray(entrada.sintomas))
        : [];
    } catch {
      estado.historial = [];
    }
  }

  function guardarHistorialEnStorage() {
    try {
      localStorage.setItem(CLAVE_HISTORIAL, JSON.stringify(estado.historial));
    } catch (error) {
      console.warn('No se pudo guardar el historial:', error);
    }
  }

  function guardarEnHistorial(resultado, sintomas, mediciones, fecha, metodo = 'lista') {
    const top = resultado.resultados[0];
    if (!top) return;

    const entrada = {
      id: uid(),
      fecha,
      sintomas,
      mediciones,
      metodo,
      principal: {
        causa: top.causa,
        puntaje: top.puntaje,
        gravedad: top.gravedad,
        enTop: top.enTop
      }
    };

    estado.historial.unshift(entrada);
    estado.historial = estado.historial.slice(0, MAX_HISTORIAL);
    guardarHistorialEnStorage();
  }

  function renderizarHistorial() {
    const contenedor = $('#lista-historial');

    if (estado.historial.length === 0) {
      contenedor.innerHTML = `
        <div class="estado-vacio" style="grid-column:1/-1">
          <span class="vacio-icono">🗂️</span>
          <h3>Todavía no hay diagnósticos guardados</h3>
          <p>Cuando analices un equipo, el resultado aparecerá aquí automáticamente.</p>
          <button type="button" class="btn btn-primario" data-ir-inicio>Hacer un diagnóstico</button>
        </div>`;
      return;
    }

    contenedor.innerHTML = estado.historial.map((entrada) => {
      const principal = entrada.principal || { causa: 'Diagnóstico', puntaje: 0, gravedad: 'media', enTop: 0 };
      const gravedad = ETIQUETAS_GRAVEDAD[principal.gravedad] || 'Media';
      const metodo = entrada.metodo === 'guiado'
        ? `<span class="historial-metodo" title="Generado con el cuestionario guiado">${ICONOS.arbol} Guiado</span>`
        : '';
      return `
        <article class="tarjeta-historial">
          <div class="historial-cabecera">
            <div>
              <div class="historial-fecha">${ICONOS.reloj} ${escapar(formatearFecha(entrada.fecha))}</div>
              <div class="historial-causa">${escapar(principal.causa)}</div>
            </div>
            <div class="mini-anillo" style="--p:${principal.puntaje}" aria-label="${principal.puntaje} % de confianza">${principal.puntaje}%</div>
          </div>
          <div class="historial-meta">
            ${metodo}
            <span class="insignia gravedad-${principal.gravedad}" style="font-size:.58rem">${escapar(gravedad)}</span>
            <span>${entrada.sintomas.length} síntoma${entrada.sintomas.length === 1 ? '' : 's'}</span>
            <span>·</span>
            <span>${principal.enTop || 0}/3 modelos</span>
          </div>
          <div class="historial-acciones">
            <button type="button" class="btn btn-secundario" data-ver="${entrada.id}">Ver detalle</button>
            <button type="button" class="btn-eliminar" data-eliminar="${entrada.id}" aria-label="Eliminar este diagnóstico">${ICONOS.basura}</button>
          </div>
        </article>`;
    }).join('');
  }

  function verHistorial(id) {
    if (!estado.listo) {
      mostrarToast('Los modelos todavía se están entrenando. Espera un momento.', 'error');
      return;
    }

    const entrada = estado.historial.find((e) => e.id === id);
    if (!entrada) return;

    const sintomas = entrada.sintomas.filter((sintomaId) => SINTOMAS_POR_ID[sintomaId]);
    if (sintomas.length === 0) {
      mostrarToast('Ese diagnóstico ya no es compatible con la base actual.', 'error');
      return;
    }

    try {
      const resultado = Ensamble.analizar({
        sintomas,
        mediciones: entrada.mediciones || {},
        modelos: estado.modelos
      });
      estado.resultado = resultado;
      renderizarResultado(resultado, {
        sintomas,
        mediciones: entrada.mediciones || {},
        fecha: entrada.fecha,
        desdeHistorial: true,
        metodo: entrada.metodo || 'lista'
      });
      cambiarVista('resultado');
    } catch (error) {
      console.error(error);
      mostrarToast('No se pudo recuperar el diagnóstico.', 'error');
    }
  }

  function eliminarHistorial(id) {
    estado.historial = estado.historial.filter((entrada) => entrada.id !== id);
    guardarHistorialEnStorage();
    renderizarHistorial();
    mostrarToast('Diagnóstico eliminado del historial.', 'exito');
  }

  function vaciarHistorial() {
    if (estado.historial.length === 0) {
      mostrarToast('El historial ya está vacío.');
      return;
    }
    if (!window.confirm('¿Seguro que quieres borrar todo el historial de diagnósticos?')) return;
    estado.historial = [];
    guardarHistorialEnStorage();
    renderizarHistorial();
    mostrarToast('Historial borrado.', 'exito');
  }

  /* ------------------------------ MODELOS ------------------------------ */
  function renderizarModelos() {
    const contenedor = $('#contenido-modelos');

    if (!estado.listo) {
      contenedor.innerHTML = `
        <div class="estado-vacio">
          <span class="vacio-icono">🧠</span>
          <h3>Entrenando los modelos…</h3>
          <p>Se están generando los casos sintéticos y calculando las métricas.</p>
        </div>`;
      return;
    }

    const { dataset, metricasNB, metricasArbol, arbol } = estado.modelos;

    const tarjetasMetricas = [
      { etiqueta: 'Casos generados', valor: dataset.filas.length, detalle: 'dataset sintético' },
      { etiqueta: 'Entrenamiento', valor: dataset.entrenamiento.length, detalle: '80 % de los casos' },
      { etiqueta: 'Prueba', valor: dataset.prueba.length, detalle: '20 % reservado' },
      { etiqueta: 'Reglas expertas', valor: REGLAS.length, detalle: `${SINTOMAS.length} síntomas` }
    ].map((m) => `
      <div class="tarjeta-metrica">
        <span>${escapar(m.etiqueta)}</span>
        <strong>${m.valor}</strong>
        <small>${escapar(m.detalle)}</small>
      </div>`).join('');

    const filasClase = metricasNB.porClase.slice(0, 8).map((clase) => `
      <tr>
        <td>${escapar(clase.causa.length > 44 ? `${clase.causa.slice(0, 44)}…` : clase.causa)}</td>
        <td class="num">${(clase.precision * 100).toFixed(0)} %</td>
        <td class="num">${(clase.recall * 100).toFixed(0)} %</td>
        <td class="num">${(clase.f1 * 100).toFixed(0)} %</td>
        <td class="num">${clase.soporte}</td>
      </tr>`).join('');

    const filasReglas = REGLAS.slice()
      .sort((a, b) => b.base - a.base)
      .slice(0, 6)
      .map((regla) => `
        <tr>
          <td>${escapar(regla.causa)}</td>
          <td>${escapar(regla.componente)}</td>
          <td class="num">${regla.base} %</td>
          <td class="num">${Object.keys(regla.sintomas).length}</td>
        </tr>`).join('');

    const vistaArbol = ArbolDeDecision.vista(arbol.raiz, 3);
    const svgArbol = dibujarArbol(vistaArbol);

    const graficosDifusos = ['tempCPU', 'tempGPU', 'usoDisco', 'usoRAM']
      .map((clave) => dibujarGraficoDifuso(clave))
      .join('');

    const comparativa = `
      <div class="lista-metricas" style="margin-bottom:14px">
        <div class="metrica-fila">
          <span>Naive Bayes</span>
          ${barra(metricasNB.accuracy, 'verde')}
          <strong>${metricasNB.accuracy.toFixed(1)} %</strong>
        </div>
        <div class="metrica-fila">
          <span>Árbol de decisión</span>
          ${barra(metricasArbol.accuracy, 'amarilla')}
          <strong>${metricasArbol.accuracy.toFixed(1)} %</strong>
        </div>
      </div>
      <div class="tabla-envoltura">
        <table class="tabla">
          <thead>
            <tr><th>Modelo</th><th>Accuracy</th><th>Macro-F1</th><th>Top-3</th></tr>
          </thead>
          <tbody>
            <tr>
              <td>Naive Bayes</td>
              <td class="num">${metricasNB.accuracy.toFixed(1)} %</td>
              <td class="num">${metricasNB.macroF1.toFixed(1)} %</td>
              <td class="num">${metricasNB.top3.toFixed(1)} %</td>
            </tr>
            <tr>
              <td>Árbol de decisión</td>
              <td class="num">${metricasArbol.accuracy.toFixed(1)} %</td>
              <td class="num">${metricasArbol.macroF1.toFixed(1)} %</td>
              <td class="num">${metricasArbol.top3.toFixed(1)} %</td>
            </tr>
          </tbody>
        </table>
      </div>`;

    contenedor.innerHTML = `
      <div class="grid-metricas">${tarjetasMetricas}</div>

      <div class="grid-modelos">
        <article class="tarjeta-modelo">
          <h2><span class="icono">${ICONOS.cerebro}</span> Naive Bayes</h2>
          <p>
            Probabilidad de cada causa dado el conjunto de síntomas. Usa suavizado de Laplace
            y log-probabilidades para evitar ceros y desbordamientos.
          </p>
          <div class="lista-metricas">
            <div class="metrica-fila">
              <span>Accuracy</span>${barra(metricasNB.accuracy, 'verde')}<strong>${metricasNB.accuracy.toFixed(1)} %</strong>
            </div>
            <div class="metrica-fila">
              <span>Macro-F1</span>${barra(metricasNB.macroF1, 'verde')}<strong>${metricasNB.macroF1.toFixed(1)} %</strong>
            </div>
            <div class="metrica-fila">
              <span>Top-3</span>${barra(metricasNB.top3, 'verde')}<strong>${metricasNB.top3.toFixed(1)} %</strong>
            </div>
          </div>
          <h3 style="font-size:.72rem;text-transform:uppercase;letter-spacing:.07em;color:var(--texto-3);margin:16px 0 8px">Mejores clases</h3>
          <div class="tabla-envoltura">
            <table class="tabla">
              <thead><tr><th>Causa</th><th>Prec.</th><th>Recall</th><th>F1</th><th>Casos</th></tr></thead>
              <tbody>${filasClase}</tbody>
            </table>
          </div>
        </article>

        <article class="tarjeta-modelo">
          <h2><span class="icono">${ICONOS.reglas}</span> Motor de reglas</h2>
          <p>
            El conocimiento del especialista, escrito como reglas <code>SI … ENTONCES</code>.
            La confianza se calcula por cobertura del antecedente y se reduce si no hay
            ningún síntoma clave.
          </p>
          <div class="tabla-envoltura">
            <table class="tabla">
              <thead><tr><th>Causa</th><th>Componente</th><th>Base</th><th>Síntomas</th></tr></thead>
              <tbody>${filasReglas}</tbody>
            </table>
          </div>
          <p style="margin-top:12px;font-size:.72rem;color:var(--texto-3)">
            ${REGLAS.length} reglas cubren ${new Set(REGLAS.map((r) => r.componente)).size} componentes distintos.
          </p>
        </article>
      </div>

      <article class="tarjeta-modelo">
        <h2><span class="icono">${ICONOS.arbol}</span> Árbol de decisión (ID3)</h2>
        <p>
          El árbol aprende preguntas jerárquicas con ganancia de información. Esta es una
          vista parcial de 3 niveles; las ramas más profundas se muestran como nodos
          colapsados. Profundidad real: ${arbol.profundidad} · ${arbol.hojas} hojas · ${arbol.nodos} nodos internos.
        </p>
        <div class="contenedor-arbol">${svgArbol}</div>
        <div class="lista-metricas" style="margin-top:14px">
          <div class="metrica-fila">
            <span>Accuracy del árbol</span>${barra(metricasArbol.accuracy, 'amarilla')}<strong>${metricasArbol.accuracy.toFixed(1)} %</strong>
          </div>
          <div class="metrica-fila">
            <span>Macro-F1</span>${barra(metricasArbol.macroF1, 'amarilla')}<strong>${metricasArbol.macroF1.toFixed(1)} %</strong>
          </div>
          <div class="metrica-fila">
            <span>Top-3</span>${barra(metricasArbol.top3, 'amarilla')}<strong>${metricasArbol.top3.toFixed(1)} %</strong>
          </div>
        </div>
      </article>

      <article class="tarjeta-modelo">
        <h2><span class="icono">${ICONOS.difuso}</span> Lógica difusa</h2>
        <p>
          Funciones de membresía para las mediciones. Cada valor se convierte en grados de
          pertenencia a conjuntos como <em>fría</em>, <em>alta</em> o <em>saturado</em>, y activa
          reglas que refuerzan las causas relacionadas.
        </p>
        <div class="grid-difuso">${graficosDifusos}</div>
      </article>

      <article class="tarjeta-modelo">
        <h2><span class="icono">${ICONOS.chispa}</span> Comparativa del ensamble</h2>
        <p>
          Naive Bayes y el árbol se evalúan sobre el mismo 20 % de prueba. El motor de reglas
          no se entrena: su calidad depende de la base de conocimiento.
        </p>
        ${comparativa}
        <p style="margin-top:12px;font-size:.72rem;color:var(--texto-3)">
          Pesos finales: reglas 50 %, Naive Bayes 30 %, árbol 20 %, más un ajuste difuso de hasta 12 puntos.
        </p>
      </article>

      <div class="nota-modelos">
        <strong>Nota metodológica:</strong> el dataset es sintético y se genera a partir de las
        reglas con semilla fija (${dataset.semilla}), ruido controlado y división estratificada
        80/20. Sirve para demostrar la arquitectura y comparar modelos, pero no sustituye un
        dataset de fallas reales. En un despliegue real habría que recolectar casos, validar
        con técnicos y monitorear el sesgo.
      </div>
    `;
  }

  /* ------------------------------ DIBUJOS SVG ------------------------------ */
  function truncar(texto, maximo) {
    const limpio = String(texto || '');
    return limpio.length > maximo ? `${limpio.slice(0, maximo - 1)}…` : limpio;
  }

  function dibujarArbol(raiz) {
    const nodos = [];
    const enlaces = [];
    let cursor = 0;
    let profundidadMaxima = 0;

    function ubicar(nodo, profundidad) {
      profundidadMaxima = Math.max(profundidadMaxima, profundidad);
      if (nodo.tipo === 'hoja' || nodo.colapsado) {
        nodo._x = cursor++;
        nodo._y = profundidad;
      } else {
        ubicar(nodo.izq, profundidad + 1);
        ubicar(nodo.der, profundidad + 1);
        nodo._x = (nodo.izq._x + nodo.der._x) / 2;
        nodo._y = profundidad;
      }
    }

    ubicar(raiz, 0);

    function recolectar(nodo, padre) {
      nodos.push(nodo);
      if (padre) enlaces.push({ padre, hijo: nodo });
      if (nodo.tipo === 'nodo' && !nodo.colapsado) {
        recolectar(nodo.izq, nodo);
        recolectar(nodo.der, nodo);
      }
    }
    recolectar(raiz, null);

    const anchoNodo = 200;
    const altoNodo = 62;
    const pasoX = 220;
    const pasoY = 118;
    const margen = 40;
    const ancho = Math.max(1, cursor) * pasoX + margen * 2;
    const alto = (profundidadMaxima + 1) * pasoY + margen * 2;

    const svgEnlaces = enlaces.map(({ padre, hijo }) => {
      const x1 = margen + padre._x * pasoX + anchoNodo / 2;
      const y1 = margen + padre._y * pasoY + altoNodo;
      const x2 = margen + hijo._x * pasoX + anchoNodo / 2;
      const y2 = margen + hijo._y * pasoY;
      const etiqueta = hijo === padre.izq ? 'No' : 'Sí';
      const medioX = (x1 + x2) / 2;
      const medioY = (y1 + y2) / 2;
      return `
        <path d="M ${x1} ${y1} C ${x1} ${y1 + 42}, ${x2} ${y2 - 42}, ${x2} ${y2}"
          fill="none" stroke="rgba(148,184,230,.28)" stroke-width="1.3"></path>
        <text x="${medioX + 4}" y="${medioY}" fill="#7089a8" font-size="8.5" font-family="Segoe UI, sans-serif">${etiqueta}</text>
      `;
    }).join('');

    const svgNodos = nodos.map((nodo) => {
      const x = margen + nodo._x * pasoX;
      const y = margen + nodo._y * pasoY;
      const esHoja = nodo.tipo === 'hoja';
      const colapsado = Boolean(nodo.colapsado);
      const relleno = esHoja ? 'rgba(52,211,153,.07)' : colapsado ? 'rgba(251,191,36,.06)' : '#0d1b30';
      const borde = esHoja ? 'rgba(52,211,153,.35)' : colapsado ? 'rgba(251,191,36,.3)' : 'rgba(34,211,238,.4)';
      const sintoma = nodo.feature ? SINTOMAS_POR_ID[nodo.feature] : null;
      const titulo = esHoja
        ? nodo.clase
        : colapsado
          ? `+ rama (${nodo.muestras} casos)`
          : `¿${sintoma ? sintoma.texto : nodo.feature}?`;
      const subtitulo = esHoja
        ? `${Math.round((nodo.distribucion[nodo.clase] || 0) * 100)} % · ${nodo.muestras} casos`
        : colapsado
          ? 'nodo sin expandir'
          : `${nodo.muestras} casos`;

      return `
        <g>
          <title>${escapar(titulo)}</title>
          <rect x="${x}" y="${y}" width="${anchoNodo}" height="${altoNodo}" rx="10"
            fill="${relleno}" stroke="${borde}" stroke-width="1.2"></rect>
          <text x="${x + 10}" y="${y + 25}" fill="#dbeafe" font-size="9.5" font-family="Segoe UI, sans-serif">
            ${escapar(truncar(titulo, 31))}
          </text>
          <text x="${x + 10}" y="${y + 43}" fill="#7089a8" font-size="8" font-family="Segoe UI, sans-serif">
            ${escapar(subtitulo)}
          </text>
        </g>`;
    }).join('');

    return `<svg viewBox="0 0 ${ancho} ${alto}" width="${ancho}" height="${alto}" role="img" aria-label="Vista parcial del árbol de decisión">
      ${svgEnlaces}
      ${svgNodos}
    </svg>`;
  }

  function dibujarGraficoDifuso(clave) {
    const variable = LogicaDifusa.VARIABLES[clave];
    if (!variable) return '';

    const ancho = 320;
    const alto = 142;
    const margenX = 26;
    const margenY = 18;
    const colores = ['#22d3ee', '#818cf8', '#fbbf24', '#fb7185'];

    const x = (valor) => margenX + (valor / 100) * (ancho - margenX * 2);
    const y = (grado) => alto - margenY - grado * (alto - margenY * 2);

    const lineasGuia = [0, 25, 50, 75, 100].map((valor) => `
      <line x1="${x(valor)}" y1="${margenY}" x2="${x(valor)}" y2="${alto - margenY}"
        stroke="rgba(148,184,230,.09)" stroke-width="1"></line>
      <text x="${x(valor)}" y="${alto - 4}" fill="#7089a8" font-size="7" text-anchor="middle" font-family="Segoe UI, sans-serif">${valor}</text>
    `).join('');

    const curvas = LogicaDifusa.curvas(clave).map((curva, indice) => {
      const puntos = curva.puntos.map(([vx, vy]) => `${x(vx).toFixed(1)},${y(vy).toFixed(1)}`).join(' ');
      return `<polyline points="${puntos}" fill="none" stroke="${colores[indice % colores.length]}" stroke-width="1.7" stroke-linejoin="round"></polyline>`;
    }).join('');

    const valorActual = estado.mediciones[clave];
    const lineaActual = valorActual !== null && valorActual !== undefined
      ? `<line x1="${x(valorActual)}" y1="${margenY}" x2="${x(valorActual)}" y2="${alto - margenY}"
          stroke="#e9f1fc" stroke-width="1" stroke-dasharray="3 3" opacity=".55"></line>
         <text x="${x(valorActual) + 3}" y="${margenY + 9}" fill="#e9f1fc" font-size="7.5" font-family="Segoe UI, sans-serif">${valorActual}${variable.unidad}</text>`
      : '';

    const leyenda = LogicaDifusa.curvas(clave)
      .map((curva, indice) => `<span><i style="background:${colores[indice % colores.length]}"></i>${escapar(curva.etiqueta)}</span>`)
      .join('');

    return `
      <div class="grafico-difuso">
        <h4>${escapar(variable.nombre)} (${escapar(variable.unidad)})</h4>
        <svg viewBox="0 0 ${ancho} ${alto}" role="img" aria-label="Funciones de membresía de ${escapar(variable.nombre)}">
          ${lineasGuia}
          ${curvas}
          ${lineaActual}
        </svg>
        <div class="leyenda-difusa">${leyenda}</div>
      </div>`;
  }

  /* ------------------------------ IMPRESIÓN ------------------------------ */
  function imprimir() {
    if (!estado.ultimoAnalisis) {
      mostrarToast('Primero genera un diagnóstico para imprimirlo.');
      return;
    }

    const { resultado, sintomas, mediciones, fecha, metodo } = estado.ultimoAnalisis;
    const top = resultado.resultados[0];
    if (!top) return;

    const metodoTexto = metodo === 'guiado'
      ? 'Cuestionario guiado (árbol de decisión)'
      : 'Lista de síntomas';

    const regla = top.regla;
    const sintomasTexto = sintomas
      .map((id) => SINTOMAS_POR_ID[id]?.texto)
      .filter(Boolean);

    const medicionesTexto = Object.entries(mediciones || {}).map(([clave, valor]) => {
      const variable = LogicaDifusa.VARIABLES[clave];
      return variable
        ? `${variable.nombre}: ${valor} ${variable.unidad}`
        : `${clave}: ${valor}`;
    });

    const otras = resultado.resultados.slice(1, 4);

    const htmlSintomas = sintomasTexto.length
      ? sintomasTexto.map((texto) => `<span class="informe-chip">${escapar(texto)}</span>`).join('')
      : '<span class="informe-chip">Sin síntomas registrados</span>';

    const htmlPasos = (regla ? regla.soluciones : [
      'Respalda la información importante.',
      'Confirma la hipótesis con pruebas de hardware.',
      'Consulta con un técnico si el problema persiste.'
    ]).map((paso) => `<li>${escapar(paso)}</li>`).join('');

    const htmlOtras = otras.length
      ? otras.map((otra) => `
          <tr>
            <td>${escapar(otra.causa)}</td>
            <td class="num">${otra.puntaje} %</td>
            <td class="num">${escapar(ETIQUETAS_GRAVEDAD[otra.gravedad] || 'Media')}</td>
          </tr>`).join('')
      : '<tr><td colspan="3">Sin otras hipótesis relevantes.</td></tr>';

    const desglose = [
      ['Motor de reglas', `${Math.round(top.aportes.reglas)} %`],
      ['Naive Bayes', `${Math.round(top.aportes.bayes)} %`],
      ['Árbol de decisión', `${Math.round(top.aportes.arbol)} %`]
    ];
    if (resultado.difuso.activo) {
      desglose.push(['Ajuste difuso', `${Math.round(top.aportes.difuso)} %`]);
    }

    const htmlDesglose = desglose
      .map(([nombre, valor]) => `<tr><th>${escapar(nombre)}</th><td class="num">${escapar(valor)}</td></tr>`)
      .join('');

    $('#zona-impresion').innerHTML = `
      <div class="informe">
        <div class="informe-cabecera">
          <div class="informe-marca">
            <div class="informe-logo">PC</div>
            <div>
              <strong>DiagnostiPC</strong>
              <small>Sistema híbrido de diagnóstico · Proyecto académico</small>
            </div>
          </div>
          <div class="informe-meta">
            <strong>Informe de diagnóstico</strong>
            ${escapar(formatearFecha(fecha))}
          </div>
        </div>

        <h1>${escapar(top.causa)}</h1>
        <p class="informe-subtitulo">
          Componente o área afectada: ${escapar(top.componente)} ·
          Gravedad estimada: ${escapar(ETIQUETAS_GRAVEDAD[top.gravedad] || 'Media')} ·
          ${sintomasTexto.length} síntoma${sintomasTexto.length === 1 ? '' : 's'} analizado${sintomasTexto.length === 1 ? '' : 's'} ·
          Origen: ${escapar(metodoTexto)}
        </p>

        <div class="informe-resumen">
          <div class="informe-porcentaje">${top.puntaje}%</div>
          <div class="informe-resumen-texto">
            <span class="etiqueta">Índice de confianza del ensamble</span>
            <h2>${escapar(top.causa)}</h2>
            <p>${escapar(resultado.resumen)}</p>
          </div>
        </div>

        <div class="informe-columnas">
          <div class="informe-seccion">
            <h3>Síntomas reportados</h3>
            <div class="informe-chips">${htmlSintomas}</div>
          </div>
          <div class="informe-seccion">
            <h3>Datos del análisis</h3>
            <table class="informe-tabla">
              <tr><th>Origen</th><td>${escapar(metodoTexto)}</td></tr>
              <tr><th>Modelos</th><td>Reglas + Bayes + Árbol + Difuso</td></tr>
              <tr><th>Consenso</th><td>${top.enTop} de 3 modelos</td></tr>
              <tr><th>Mediciones</th><td>${medicionesTexto.length ? escapar(medicionesTexto.join(' · ')) : 'Sin mediciones opcionales'}</td></tr>
            </table>
          </div>
        </div>

        <div class="informe-seccion evitar-corte">
          <h3>Explicación</h3>
          <p>${escapar(regla ? regla.explicacion : 'La hipótesis surge del consenso entre los modelos probabilísticos y el árbol de decisión.')}</p>
        </div>

        <div class="informe-seccion evitar-corte">
          <h3>Cómo confirmarlo</h3>
          <p>${escapar(regla ? regla.prueba : 'Confirma la hipótesis con pruebas de hardware y revisa el Visor de eventos de Windows.')}</p>
        </div>

        <div class="informe-seccion evitar-corte">
          <h3>Plan de acción</h3>
          <ol class="informe-lista">${htmlPasos}</ol>
        </div>

        <div class="informe-seccion evitar-corte">
          <h3>Otras posibles causas</h3>
          <table class="informe-tabla">
            <thead><tr><th>Causa</th><th class="num">Confianza</th><th>Gravedad</th></tr></thead>
            <tbody>${htmlOtras}</tbody>
          </table>
        </div>

        <div class="informe-seccion evitar-corte">
          <h3>Desglose por modelo</h3>
          <table class="informe-tabla">${htmlDesglose}</table>
        </div>

        <div class="informe-aviso">
          <strong>Aviso:</strong> este informe es orientativo y se basa en los síntomas declarados por el usuario.
          No reemplaza la revisión de un técnico. Antes de manipular el equipo, desconéctalo de la corriente.
          Si hay olor a quemado, chispas o riesgo eléctrico, no lo enciendas y busca ayuda profesional.
        </div>

        <div class="informe-firma">
          <div>Firma del técnico / responsable</div>
          <div>Fecha y observaciones</div>
        </div>

        <div class="informe-pie">
          <span>DiagnostiPC · Reglas + Naive Bayes + Árbol ID3 + Lógica difusa</span>
          <span>Documento generado localmente</span>
        </div>
      </div>
    `;

    setTimeout(() => window.print(), 80);
  }

  /* ------------------------------ VISTAS ------------------------------ */
  function cambiarVista(vista) {
    if (vista === 'resultado' && !estado.resultado) return;

    estado.vista = vista;

    $$('.vista').forEach((seccion) => seccion.classList.remove('activa'));
    const destino = $(`#vista-${vista}`);
    if (destino) destino.classList.add('activa');

    $$('.nav-btn').forEach((boton) => {
      const activa = boton.dataset.vista === vista || (vista === 'resultado' && boton.dataset.vista === 'inicio');
      boton.classList.toggle('activo', activa);
      if (activa) boton.setAttribute('aria-current', 'page');
      else boton.removeAttribute('aria-current');
    });

    if (vista === 'historial') renderizarHistorial();
    if (vista === 'modelos') renderizarModelos();

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ------------------------------ EVENTOS ------------------------------ */
  function conectarEventos() {
    // Navegación
    $$('[data-vista]').forEach((elemento) => {
      elemento.addEventListener('click', (evento) => {
        evento.preventDefault();
        const vista = elemento.dataset.vista;
        if (vista === 'resultado' && !estado.resultado) return;
        cambiarVista(vista);
      });
    });

    // Método de diagnóstico
    $$('.modo-opcion').forEach((boton) => {
      boton.addEventListener('click', () => cambiarModo(boton.dataset.modo, true));
    });

    // Buscador
    $('#buscador').addEventListener('input', (evento) => {
      estado.busqueda = evento.target.value;
      aplicarFiltros();
    });

    $('#btn-limpiar-busqueda').addEventListener('click', () => {
      $('#buscador').value = '';
      estado.busqueda = '';
      aplicarFiltros();
      $('#buscador').focus();
    });

    // Filtros por categoría
    $('#filtros').addEventListener('click', (evento) => {
      const boton = evento.target.closest('[data-categoria]');
      if (!boton) return;
      estado.categoria = boton.dataset.categoria;
      $$('.chip-filtro').forEach((chip) => chip.classList.toggle('activo', chip === boton));
      aplicarFiltros();
    });

    $('#btn-reset-filtros').addEventListener('click', () => {
      estado.categoria = 'todas';
      estado.busqueda = '';
      $('#buscador').value = '';
      $$('.chip-filtro').forEach((chip) => chip.classList.toggle('activo', chip.dataset.categoria === 'todas'));
      aplicarFiltros();
    });

    // Selección de síntomas
    $('#lista-sintomas').addEventListener('change', (evento) => {
      const input = evento.target.closest('input[data-sintoma]');
      if (!input) return;

      const id = input.dataset.sintoma;
      if (input.checked) estado.seleccionados.add(id);
      else estado.seleccionados.delete(id);

      input.closest('.sintoma').classList.toggle('activo', input.checked);
      actualizarSeleccion();
    });

    $('#chips-seleccion').addEventListener('click', (evento) => {
      const boton = evento.target.closest('[data-quitar]');
      if (!boton) return;
      quitarSintoma(boton.dataset.quitar);
    });

    $('#btn-limpiar-seleccion').addEventListener('click', () => {
      limpiarSeleccion();
      mostrarToast('Selección limpiada.');
    });

    // Mediciones
    $$('input[data-medicion]').forEach((checkbox) => {
      checkbox.addEventListener('change', () => {
        actualizarMedicionUI(checkbox.dataset.medicion);
      });
    });

    $$('input[data-rango]').forEach((rango) => {
      rango.addEventListener('input', () => {
        actualizarMedicionUI(rango.dataset.rango);
      });
    });

    $('#btn-limpiar-mediciones').addEventListener('click', () => {
      limpiarMediciones();
      mostrarToast('Mediciones eliminadas.');
    });

    // Analizar
    $('#btn-analizar').addEventListener('click', analizar);
    $('#btn-analizar-movil').addEventListener('click', analizar);

    // Asistente guiado
    $('#btn-iniciar-guiado').addEventListener('click', iniciarGuiado);
    $('#btn-guiado-si').addEventListener('click', () => responderGuiado(true));
    $('#btn-guiado-no').addEventListener('click', () => responderGuiado(false));
    $('#btn-guiado-atras').addEventListener('click', atrasGuiado);
    $('#btn-guiado-terminar').addEventListener('click', terminarGuiado);
    $('#btn-guiado-final').addEventListener('click', finalizarGuiado);
    $('#btn-guiado-resumen-atras').addEventListener('click', atrasGuiado);
    $('#btn-guiado-reiniciar').addEventListener('click', () => {
      reiniciarGuiado();
      $('#bloque-guiado').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    // Acciones del resultado
    $('#contenido-resultado').addEventListener('click', (evento) => {
      const boton = evento.target.closest('[data-accion]');
      if (!boton) return;

      if (boton.dataset.accion === 'nuevo') {
        limpiarSeleccion();
        limpiarMediciones();
        reiniciarGuiado();
        cambiarVista('inicio');
      }
      if (boton.dataset.accion === 'imprimir') imprimir();
      if (boton.dataset.accion === 'historial') cambiarVista('historial');
    });

    // Historial
    $('#lista-historial').addEventListener('click', (evento) => {
      const ver = evento.target.closest('[data-ver]');
      if (ver) {
        verHistorial(ver.dataset.ver);
        return;
      }

      const eliminar = evento.target.closest('[data-eliminar]');
      if (eliminar) {
        eliminarHistorial(eliminar.dataset.eliminar);
        return;
      }

      if (evento.target.closest('[data-ir-inicio]')) cambiarVista('inicio');
    });

    $('#btn-vaciar-historial').addEventListener('click', vaciarHistorial);

    // Atajos de teclado
    document.addEventListener('keydown', (evento) => {
      if ((evento.ctrlKey || evento.metaKey) && evento.key.toLowerCase() === 'k') {
        evento.preventDefault();
        cambiarVista('inicio');
        $('#buscador').focus();
        $('#buscador').select();
      }

      if (evento.key === 'Escape' && document.activeElement === $('#buscador')) {
        $('#buscador').value = '';
        estado.busqueda = '';
        aplicarFiltros();
        $('#buscador').blur();
      }
    });
  }

  /* ------------------------------ TOAST ------------------------------ */
  function mostrarToast(mensaje, tipo = '') {
    const toast = $('#toast');
    toast.textContent = mensaje;
    toast.className = `toast visible ${tipo}`.trim();
    clearTimeout(temporizadorToast);
    temporizadorToast = setTimeout(() => {
      toast.classList.remove('visible');
    }, 3200);
  }

  /* ------------------------------ ARRANQUE ------------------------------ */
  iniciar();
})();
