/* =====================================================================
   GENERADOR DEL DATASET SINTÉTICO
   ---------------------------------------------------------------------
   Los modelos estadísticos necesitan ejemplos para entrenar.
   Como no tenemos un historial real de fallas, generamos casos
   coherentes con la base de conocimiento:

     - Para cada causa se crean 60 casos.
     - Los síntomas de su regla aparecen con probabilidad proporcional
       al peso (un peso 4 aparece casi siempre).
     - Se agrega algo de ruido controlado para que los modelos no
       memoricen las reglas de forma perfecta.
     - La semilla es fija: el dataset siempre es el mismo.

   IMPORTANTE (para el informe): esto es un dataset sintético.
   En un sistema real habría que recolectar casos de fallas reales.
   ===================================================================== */

const Dataset = (() => {
  const SEMILLA = 20260214;
  const POR_CAUSA = 60;

  /** Generador pseudoaleatorio determinista (mulberry32). */
  function mulberry32(a) {
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function barajar(arreglo, rnd) {
    for (let i = arreglo.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [arreglo[i], arreglo[j]] = [arreglo[j], arreglo[i]];
    }
    return arreglo;
  }

  function dividir(filas, proporcion, rnd) {
    const grupos = new Map();
    for (const fila of filas) {
      if (!grupos.has(fila.causa)) grupos.set(fila.causa, []);
      grupos.get(fila.causa).push(fila);
    }

    const entrenamiento = [];
    const prueba = [];

    for (const grupo of grupos.values()) {
      barajar(grupo, rnd);
      const corte = Math.max(1, Math.round(grupo.length * proporcion));
      entrenamiento.push(...grupo.slice(0, corte));
      prueba.push(...grupo.slice(corte));
    }

    barajar(entrenamiento, rnd);
    barajar(prueba, rnd);
    return { entrenamiento, prueba };
  }

  function generar(opciones = {}) {
    const porCausa = opciones.porCausa || POR_CAUSA;
    const rnd = mulberry32(opciones.semilla || SEMILLA);
    const filas = [];
    const todosLosIds = SINTOMAS.map((s) => s.id);

    for (const regla of REGLAS) {
      const entradas = Object.entries(regla.sintomas);
      const claves = entradas.filter(([, peso]) => peso >= 3);
      const otros = todosLosIds.filter((id) => !(id in regla.sintomas));

      for (let i = 0; i < porCausa; i++) {
        const marcados = new Set();

        // Todo caso debe tener al menos un síntoma clave de su causa.
        if (claves.length > 0) {
          const indice = Math.floor(rnd() * claves.length);
          marcados.add(claves[indice][0]);
          if (claves.length > 1 && rnd() < 0.35) {
            const otroIndice = (indice + 1 + Math.floor(rnd() * (claves.length - 1))) % claves.length;
            marcados.add(claves[otroIndice][0]);
          }
        }

        // Síntomas propios de la regla, según su peso.
        const probabilidades = { 1: 0.25, 2: 0.45, 3: 0.72, 4: 0.92 };
        for (const [id, peso] of entradas) {
          if (rnd() < (probabilidades[peso] || 0.5)) marcados.add(id);
        }

        // Ruido: síntomas que no pertenecen a la causa.
        if (rnd() < 0.45) {
          marcados.add(otros[Math.floor(rnd() * otros.length)]);
          if (rnd() < 0.18) {
            marcados.add(otros[Math.floor(rnd() * otros.length)]);
          }
        }

        filas.push({
          sintomas: Array.from(marcados),
          causa: regla.causa,
          reglaId: regla.id
        });
      }
    }

    barajar(filas, rnd);
    const { entrenamiento, prueba } = dividir(filas, 0.8, mulberry32(SEMILLA + 1));

    return {
      filas,
      entrenamiento,
      prueba,
      causas: REGLAS.map((r) => r.causa),
      sintomas: todosLosIds,
      porCausa,
      semilla: SEMILLA
    };
  }

  let cache = null;

  function obtener() {
    if (!cache) cache = generar();
    return cache;
  }

  return { generar, obtener, mulberry32, SEMILLA, POR_CAUSA };
})();
