/* =====================================================================
   ENSAMBLE DE MODELOS
   ---------------------------------------------------------------------
   Combina las salidas de los tres clasificadores y la capa difusa:

     Motor de reglas ....... 50 %
     Naive Bayes ........... 30 %
     Árbol de decisión ..... 20 %
     Lógica difusa ......... ajuste de hasta +12 puntos

   El resultado es un índice de confianza (0-100), no una probabilidad
   médica. Se muestra el aporte de cada modelo para que el diagnóstico
   sea explicable.
   ===================================================================== */

const Ensamble = (() => {
  const PESOS = { reglas: 0.5, bayes: 0.3, arbol: 0.2 };
  const REFUERZO_MAXIMO = 12;

  function analizar({ sintomas, mediciones, modelos }) {
    const reglas = MotorReglas.diagnosticar(sintomas);
    const bayes = NaiveBayes.predecir(modelos.bayes, sintomas);
    const arbol = ArbolDeDecision.predecir(modelos.arbol, sintomas);
    const difuso = LogicaDifusa.evaluar(mediciones || {});

    const causas = new Map();

    function obtenerCausa(causa) {
      if (!causas.has(causa)) {
        causas.set(causa, {
          causa,
          componente: 'Por confirmar',
          gravedad: 'media',
          aportes: { reglas: 0, bayes: 0, arbol: 0, difuso: 0 },
          regla: null,
          probabilidadBayes: 0,
          confianzaArbol: 0,
          refuerzoDifuso: 0,
          enTop: 0,
          puntaje: 0
        });
      }
      return causas.get(causa);
    }

    // 1) Motor de reglas (top 10)
    for (const resultado of reglas.slice(0, 10)) {
      const item = obtenerCausa(resultado.causa);
      item.componente = resultado.componente;
      item.gravedad = resultado.gravedad;
      item.regla = resultado;
      item.aportes.reglas = resultado.confianza;
    }

    // 2) Naive Bayes (top 10)
    for (const resultado of bayes.slice(0, 10)) {
      const item = obtenerCausa(resultado.causa);
      item.probabilidadBayes = resultado.probabilidad;
      item.aportes.bayes = resultado.probabilidad;
    }

    // 3) Árbol de decisión (distribución de la hoja, top 5)
    for (const resultado of arbol.distribucion.slice(0, 5)) {
      const item = obtenerCausa(resultado.causa);
      item.confianzaArbol = resultado.probabilidad;
      item.aportes.arbol = resultado.probabilidad;
    }

    // 4) Capa difusa: refuerza causas concretas según las mediciones
    for (const [reglaId, valor] of Object.entries(difuso.refuerzos)) {
      const regla = REGLAS_POR_ID[reglaId];
      if (!regla) continue;
      const item = obtenerCausa(regla.causa);
      item.refuerzoDifuso = valor;
      item.aportes.difuso = valor;
      if (!item.regla) {
        item.componente = regla.componente;
        item.gravedad = regla.gravedad;
      }
    }

    const topReglas = reglas.slice(0, 3).map((r) => r.causa);
    const topBayes = bayes.slice(0, 3).map((r) => r.causa);
    const topArbol = arbol.distribucion.slice(0, 3).map((r) => r.causa);

    const resultados = [];

    for (const item of causas.values()) {
      let puntaje =
        PESOS.reglas * item.aportes.reglas +
        PESOS.bayes * item.aportes.bayes +
        PESOS.arbol * item.aportes.arbol;

      if (difuso.activo) {
        puntaje += (item.aportes.difuso / 100) * REFUERZO_MAXIMO;
      }

      item.puntaje = Math.round(Math.min(puntaje, 98));

      const votos = [
        topReglas.includes(item.causa),
        topBayes.includes(item.causa),
        topArbol.includes(item.causa)
      ];
      item.enTop = votos.filter(Boolean).length;

      if (item.puntaje >= 8) resultados.push(item);
    }

    resultados.sort((a, b) => b.puntaje - a.puntaje || b.enTop - a.enTop);

    const principales = resultados.slice(0, 6);
    const top = principales[0] || null;

    let resumen = 'No hay suficiente evidencia para emitir un diagnóstico.';
    if (top) {
      if (top.puntaje >= 75) {
        resumen = `El análisis apunta con alta confianza a: ${top.causa}.`;
      } else if (top.puntaje >= 55) {
        resumen = `La causa más probable es: ${top.causa}.`;
      } else if (top.puntaje >= 35) {
        resumen = `Hay una posibilidad de que el problema sea: ${top.causa}, pero faltan datos.`;
      } else {
        resumen = `Los síntomas no son concluyentes. La hipótesis más cercana es: ${top.causa}.`;
      }
    }

    return {
      resultados: principales,
      resumen,
      reglas,
      bayes,
      arbol,
      difuso,
      modelosTop: {
        reglas: reglas.slice(0, 3),
        bayes: bayes.slice(0, 3),
        arbol: arbol.distribucion.slice(0, 3)
      }
    };
  }

  return { analizar, PESOS, REFUERZO_MAXIMO };
})();
