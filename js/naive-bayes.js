/* =====================================================================
   NAIVE BAYES (Bernoulli)
   ---------------------------------------------------------------------
   Clasificador probabilístico. Aprende, para cada causa, qué tan
   frecuente es cada síntoma en los casos de entrenamiento.

   P(causa | síntomas) ∝ P(causa) · Π P(síntoma_i | causa)

   Usa suavizado de Laplace para que ningún síntoma tenga probabilidad
   cero, y logaritmos para evitar desbordamientos numéricos.
   ===================================================================== */

const NaiveBayes = (() => {
  const IDS = SINTOMAS.map((s) => s.id);

  function entrenar(filas) {
    const clases = Array.from(new Set(filas.map((f) => f.causa)));
    const conteos = new Map();

    for (const causa of clases) {
      conteos.set(causa, { total: 0, porSintoma: new Map() });
    }

    for (const fila of filas) {
      const registro = conteos.get(fila.causa);
      if (!registro) continue;
      registro.total++;
      const marcados = new Set(fila.sintomas);
      for (const id of IDS) {
        if (marcados.has(id)) {
          registro.porSintoma.set(id, (registro.porSintoma.get(id) || 0) + 1);
        }
      }
    }

    const logPrior = new Map();
    const logP1 = new Map();
    const logP0 = new Map();

    for (const causa of clases) {
      const { total, porSintoma } = conteos.get(causa);
      logPrior.set(causa, Math.log(total / filas.length));

      const mapa1 = new Map();
      const mapa0 = new Map();

      for (const id of IDS) {
        const presentes = porSintoma.get(id) || 0;
        // Suavizado de Laplace: +1 en el numerador, +2 en el denominador.
        const p1 = (presentes + 1) / (total + 2);
        mapa1.set(id, Math.log(p1));
        mapa0.set(id, Math.log(1 - p1));
      }

      logP1.set(causa, mapa1);
      logP0.set(causa, mapa0);
    }

    return { clases, logPrior, logP1, logP0, totalFilas: filas.length };
  }

  /**
   * Devuelve todas las causas con su probabilidad estimada (0-100),
   * ordenadas de mayor a menor.
   */
  function predecir(modelo, idsSintomas) {
    const marcados = new Set(idsSintomas);
    const puntajes = [];

    for (const causa of modelo.clases) {
      let logScore = modelo.logPrior.get(causa);
      const p1 = modelo.logP1.get(causa);
      const p0 = modelo.logP0.get(causa);

      for (const id of IDS) {
        logScore += marcados.has(id) ? p1.get(id) : p0.get(id);
      }

      puntajes.push({ causa, logScore });
    }

    // Softmax estable: restamos el máximo antes de exponenciar.
    const maximo = Math.max(...puntajes.map((p) => p.logScore));
    let suma = 0;
    for (const p of puntajes) {
      p.probabilidad = Math.exp(p.logScore - maximo);
      suma += p.probabilidad;
    }
    for (const p of puntajes) {
      p.probabilidad = (p.probabilidad / suma) * 100;
    }

    puntajes.sort((a, b) => b.probabilidad - a.probabilidad);
    return puntajes;
  }

  /**
   * Métricas sobre el conjunto de prueba: accuracy, top-3 y macro-F1.
   */
  function evaluar(modelo, filas) {
    if (!filas || filas.length === 0) {
      return { accuracy: 0, top3: 0, macroF1: 0, porClase: [], total: 0 };
    }

    let aciertos = 0;
    let aciertosTop3 = 0;
    const matriz = new Map();

    for (const fila of filas) {
      if (!matriz.has(fila.causa)) matriz.set(fila.causa, new Map());
      const prediccion = predecir(modelo, fila.sintomas);
      const primera = prediccion[0].causa;
      const filaMatriz = matriz.get(fila.causa);
      filaMatriz.set(primera, (filaMatriz.get(primera) || 0) + 1);

      if (primera === fila.causa) aciertos++;
      if (prediccion.slice(0, 3).some((p) => p.causa === fila.causa)) aciertosTop3++;
    }

    const porClase = [];
    const f1s = [];

    for (const causa of modelo.clases) {
      let tp = 0;
      let fp = 0;
      let fn = 0;
      let soporte = 0;

      for (const [real, filaMatriz] of matriz) {
        for (const [predicha, cantidad] of filaMatriz) {
          if (real === causa) soporte += cantidad;
          if (real === causa && predicha === causa) tp += cantidad;
          if (real !== causa && predicha === causa) fp += cantidad;
          if (real === causa && predicha !== causa) fn += cantidad;
        }
      }

      const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
      const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
      const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;

      f1s.push(f1);
      porClase.push({ causa, precision, recall, f1, soporte });
    }

    const macroF1 = f1s.length > 0 ? (f1s.reduce((a, b) => a + b, 0) / f1s.length) * 100 : 0;

    return {
      accuracy: (aciertos / filas.length) * 100,
      top3: (aciertosTop3 / filas.length) * 100,
      macroF1,
      porClase: porClase.sort((a, b) => b.f1 - a.f1),
      total: filas.length
    };
  }

  return { entrenar, predecir, evaluar };
})();
