/* =====================================================================
   ÁRBOL DE DECISIÓN (ID3)
   ---------------------------------------------------------------------
   Aprende una jerarquía de preguntas sí/no usando ganancia de
   información (entropía). Sirve para dos cosas:

     1. Clasificar un caso recorriendo el árbol de arriba abajo.
     2. Generar el modo guiado: en cada nodo se pregunta por el
        síntoma que más reduce la incertidumbre.

   Se aplica pre-poda con profundidad máxima y mínimo de muestras
   para evitar sobreajuste.
   ===================================================================== */

const ArbolDeDecision = (() => {
  const IDS = SINTOMAS.map((s) => s.id);
  const INDICE = new Map(IDS.map((id, i) => [id, i]));

  function vectorizar(filas) {
    return filas.map((fila) => {
      const x = new Array(IDS.length).fill(0);
      for (const id of fila.sintomas) {
        const i = INDICE.get(id);
        if (i !== undefined) x[i] = 1;
      }
      return { x, y: fila.causa };
    });
  }

  function entrenar(filas, opciones = {}) {
    const maxProfundidad = opciones.maxProfundidad || 6;
    const minMuestras = opciones.minMuestras || 12;
    const minGanancia = opciones.minGanancia !== undefined ? opciones.minGanancia : 0.005;

    const datos = vectorizar(filas);
    let hojas = 0;
    let nodos = 0;
    let profundidadReal = 0;

    function contarClases(indices) {
      const conteos = new Map();
      for (const i of indices) {
        const clase = datos[i].y;
        conteos.set(clase, (conteos.get(clase) || 0) + 1);
      }
      return conteos;
    }

    function entropia(conteos, total) {
      let valor = 0;
      for (const cantidad of conteos.values()) {
        if (cantidad > 0) {
          const p = cantidad / total;
          valor -= p * Math.log2(p);
        }
      }
      return valor;
    }

    function construir(indices, profundidad, usadas) {
      const conteos = contarClases(indices);
      const total = indices.length;
      profundidadReal = Math.max(profundidadReal, profundidad);

      let claseMayor = null;
      let maximo = -1;
      for (const [clase, cantidad] of conteos) {
        if (cantidad > maximo) {
          maximo = cantidad;
          claseMayor = clase;
        }
      }

      const distribucion = {};
      for (const [clase, cantidad] of conteos) {
        distribucion[clase] = cantidad / total;
      }

      const hoja = () => {
        hojas++;
        return {
          tipo: 'hoja',
          clase: claseMayor,
          distribucion,
          muestras: total,
          profundidad
        };
      };

      if (profundidad >= maxProfundidad || total < minMuestras || conteos.size === 1) {
        return hoja();
      }

      const entropiaBase = entropia(conteos, total);
      let mejor = null;

      for (let f = 0; f < IDS.length; f++) {
        if (usadas.has(f)) continue;

        let si = 0;
        let no = 0;
        const conteosSi = new Map();
        const conteosNo = new Map();

        for (const i of indices) {
          if (datos[i].x[f] === 1) {
            si++;
            conteosSi.set(datos[i].y, (conteosSi.get(datos[i].y) || 0) + 1);
          } else {
            no++;
            conteosNo.set(datos[i].y, (conteosNo.get(datos[i].y) || 0) + 1);
          }
        }

        if (si === 0 || no === 0) continue;

        const ganancia =
          entropiaBase -
          (si / total) * entropia(conteosSi, si) -
          (no / total) * entropia(conteosNo, no);

        if (!mejor || ganancia > mejor.ganancia) {
          mejor = { f, ganancia, si, no };
        }
      }

      if (!mejor || mejor.ganancia < minGanancia) return hoja();

      usadas.add(mejor.f);

      const indicesSi = [];
      const indicesNo = [];
      for (const i of indices) {
        if (datos[i].x[mejor.f] === 1) indicesSi.push(i);
        else indicesNo.push(i);
      }

      const ramaNo = construir(indicesNo, profundidad + 1, usadas);
      const ramaSi = construir(indicesSi, profundidad + 1, usadas);
      usadas.delete(mejor.f);

      nodos++;
      return {
        tipo: 'nodo',
        feature: IDS[mejor.f],
        ganancia: mejor.ganancia,
        muestras: total,
        distribucion,
        profundidad,
        izq: ramaNo,
        der: ramaSi,
        si: mejor.si,
        no: mejor.no
      };
    }

    const raiz = construir(
      datos.map((_, i) => i),
      0,
      new Set()
    );

    return {
      raiz,
      hojas,
      nodos,
      profundidad: profundidadReal,
      filas: datos.length,
      maxProfundidad,
      minMuestras
    };
  }

  function predecir(modelo, idsSintomas) {
    const marcados = new Set(idsSintomas);
    let nodo = modelo.raiz;
    const camino = [];

    while (nodo.tipo === 'nodo') {
      const respuesta = marcados.has(nodo.feature);
      camino.push({ feature: nodo.feature, respuesta });
      nodo = respuesta ? nodo.der : nodo.izq;
    }

    const ranking = Object.entries(nodo.distribucion)
      .map(([causa, probabilidad]) => ({ causa, probabilidad: probabilidad * 100 }))
      .sort((a, b) => b.probabilidad - a.probabilidad);

    return {
      causa: nodo.clase,
      confianza: Math.round((nodo.distribucion[nodo.clase] || 0) * 100),
      distribucion: ranking,
      camino,
      hoja: { muestras: nodo.muestras, profundidad: nodo.profundidad }
    };
  }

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
      const filaMatriz = matriz.get(fila.causa);
      filaMatriz.set(prediccion.causa, (filaMatriz.get(prediccion.causa) || 0) + 1);

      if (prediccion.causa === fila.causa) aciertos++;
      if (prediccion.distribucion.slice(0, 3).some((p) => p.causa === fila.causa)) {
        aciertosTop3++;
      }
    }

    const porClase = [];
    const f1s = [];

    for (const causa of modelo.raiz ? Object.keys(modelo.raiz.distribucion) : []) {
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

    return {
      accuracy: (aciertos / filas.length) * 100,
      top3: (aciertosTop3 / filas.length) * 100,
      macroF1: f1s.length > 0 ? (f1s.reduce((a, b) => a + b, 0) / f1s.length) * 100 : 0,
      porClase: porClase.sort((a, b) => b.f1 - a.f1),
      total: filas.length
    };
  }

  /**
   * Devuelve una copia recortada del árbol para dibujarlo en pantalla.
   * Los nodos más profundos se marcan como "colapsados".
   */
  function vista(raiz, profundidadMaxima = 3) {
    function copiar(nodo, profundidad) {
      if (nodo.tipo === 'hoja') {
        return { ...nodo };
      }
      if (profundidad >= profundidadMaxima) {
        return {
          tipo: 'nodo',
          feature: nodo.feature,
          muestras: nodo.muestras,
          distribucion: nodo.distribucion,
          colapsado: true
        };
      }
      return {
        ...nodo,
        izq: copiar(nodo.izq, profundidad + 1),
        der: copiar(nodo.der, profundidad + 1)
      };
    }
    return copiar(raiz, 0);
  }

  return { entrenar, predecir, evaluar, vista };
})();
