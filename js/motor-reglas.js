/* =====================================================================
   MOTOR DE REGLAS
   ---------------------------------------------------------------------
   Implementa un sistema experto con:
     - encadenamiento hacia adelante (forward chaining)
     - factores de certeza (estilo MYCIN)
     - coincidencia de patrones (pattern matching) de los síntomas
       del usuario contra el antecedente de cada regla

   No necesita entrenamiento: razona con la base de conocimiento.
   ===================================================================== */

const MotorReglas = (() => {
  /**
   * Calcula el diagnóstico a partir de los síntomas marcados.
   * @param {string[]} idsSeleccionados
   * @returns {Array} reglas compatibles ordenadas por confianza
   */
  function diagnosticar(idsSeleccionados) {
    const seleccion = new Set(idsSeleccionados);
    const resultados = [];

    for (const regla of REGLAS) {
      const entradas = Object.entries(regla.sintomas);
      const pesoTotal = entradas.reduce((acc, [, peso]) => acc + peso, 0);

      const coincidencias = entradas.filter(([id]) => seleccion.has(id));
      if (coincidencias.length === 0) continue;

      const pesoCoincide = coincidencias.reduce((acc, [, peso]) => acc + peso, 0);
      const cobertura = pesoCoincide / pesoTotal;

      // Un síntoma "clave" es el que tiene peso 3 o 4.
      const tieneClave = coincidencias.some(([, peso]) => peso >= 3);

      // Confianza base: mientras más cobertura, más cerca de la confianza máxima.
      let confianza = regla.base * (0.30 + 0.70 * cobertura);

      // Si solo coinciden síntomas débiles, la hipótesis es mucho menos sólida.
      if (!tieneClave) confianza *= 0.5;

      // Si el usuario marcó muchísimos síntomas, una regla con una sola
      // coincidencia pierde fuerza (evita diagnosticar "todo").
      if (idsSeleccionados.length >= 10 && coincidencias.length === 1) {
        confianza *= 0.85;
      }

      confianza = Math.round(Math.min(confianza, 97));
      if (confianza < 10) continue;

      resultados.push({
        id: regla.id,
        causa: regla.causa,
        componente: regla.componente,
        gravedad: regla.gravedad,
        base: regla.base,
        confianza,
        cobertura: Math.round(cobertura * 100),
        explicacion: regla.explicacion,
        prueba: regla.prueba,
        soluciones: regla.soluciones,
        coincidencias: coincidencias.map(([id, peso]) => ({ id, peso })),
        faltantes: entradas
          .filter(([id]) => !seleccion.has(id))
          .map(([id, peso]) => ({ id, peso }))
      });
    }

    resultados.sort(
      (a, b) => b.confianza - a.confianza || b.coincidencias.length - a.coincidencias.length
    );

    return resultados;
  }

  /**
   * Revisa que la base de conocimiento no tenga errores de integridad.
   * Se ejecuta al iniciar la app y avisa por consola si algo está mal.
   */
  function validarBase() {
    const errores = [];
    const idsSintomas = new Set();

    for (const sintoma of SINTOMAS) {
      if (idsSintomas.has(sintoma.id)) {
        errores.push(`Síntoma duplicado: ${sintoma.id}`);
      }
      idsSintomas.add(sintoma.id);
      if (!CATEGORIAS.some((c) => c.id === sintoma.categoria)) {
        errores.push(`Síntoma ${sintoma.id} con categoría inexistente: ${sintoma.categoria}`);
      }
    }

    const idsReglas = new Set();
    for (const regla of REGLAS) {
      if (idsReglas.has(regla.id)) errores.push(`Regla duplicada: ${regla.id}`);
      idsReglas.add(regla.id);

      if (!regla.soluciones || regla.soluciones.length === 0) {
        errores.push(`Regla ${regla.id} sin soluciones`);
      }
      if (!regla.prueba) errores.push(`Regla ${regla.id} sin prueba de confirmación`);

      for (const idSintoma of Object.keys(regla.sintomas)) {
        if (!idsSintomas.has(idSintoma)) {
          errores.push(`Regla ${regla.id} usa un síntoma inexistente: ${idSintoma}`);
        }
      }
    }

    return errores;
  }

  return { diagnosticar, validarBase };
})();
