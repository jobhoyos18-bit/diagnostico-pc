/* =====================================================================
   LÓGICA DIFUSA
   ---------------------------------------------------------------------
   Convierte mediciones numéricas imprecisas ("70 °C", "disco al 90 %")
   en conceptos lingüísticos ("caliente", "casi lleno") y los usa para
   reforzar las hipótesis relacionadas.

   Modelo: inferencia difusa tipo Sugeno de orden 0.
     - Entradas: temperatura de CPU/GPU, uso de disco y de RAM.
     - Conjuntos: funciones triangulares y trapezoidales.
     - Reglas: SI variable es conjunto ENTONCES refuerza causa.
     - Salida: índice 0-100 por causa.

   Si el usuario no ingresa mediciones, esta capa no participa y el
   ensamble renormaliza sus pesos.
   ===================================================================== */

const LogicaDifusa = (() => {
  const VARIABLES = {
    tempCPU: {
      nombre: 'Temperatura del CPU',
      unidad: '°C',
      min: 0,
      max: 100,
      valorPorDefecto: 70,
      conjuntos: {
        fria: { tipo: 'trapecio', a: 0, b: 0, c: 35, d: 50, etiqueta: 'Fría' },
        normal: { tipo: 'triangulo', a: 40, b: 58, c: 72, etiqueta: 'Normal' },
        alta: { tipo: 'trapecio', a: 65, b: 75, c: 85, d: 92, etiqueta: 'Alta' },
        critica: { tipo: 'trapecio', a: 85, b: 92, c: 100, d: 100, etiqueta: 'Crítica' }
      }
    },
    tempGPU: {
      nombre: 'Temperatura de la GPU',
      unidad: '°C',
      min: 0,
      max: 100,
      valorPorDefecto: 65,
      conjuntos: {
        fria: { tipo: 'trapecio', a: 0, b: 0, c: 30, d: 45, etiqueta: 'Fría' },
        normal: { tipo: 'triangulo', a: 35, b: 55, c: 70, etiqueta: 'Normal' },
        alta: { tipo: 'trapecio', a: 60, b: 72, c: 82, d: 88, etiqueta: 'Alta' },
        critica: { tipo: 'trapecio', a: 82, b: 88, c: 100, d: 100, etiqueta: 'Crítica' }
      }
    },
    usoDisco: {
      nombre: 'Uso del disco',
      unidad: '%',
      min: 0,
      max: 100,
      valorPorDefecto: 80,
      conjuntos: {
        bajo: { tipo: 'trapecio', a: 0, b: 0, c: 40, d: 60, etiqueta: 'Bajo' },
        medio: { tipo: 'triangulo', a: 40, b: 60, c: 80, etiqueta: 'Medio' },
        alto: { tipo: 'trapecio', a: 65, b: 78, c: 88, d: 95, etiqueta: 'Alto' },
        saturado: { tipo: 'trapecio', a: 88, b: 95, c: 100, d: 100, etiqueta: 'Saturado' }
      }
    },
    usoRAM: {
      nombre: 'Uso de la RAM',
      unidad: '%',
      min: 0,
      max: 100,
      valorPorDefecto: 75,
      conjuntos: {
        baja: { tipo: 'trapecio', a: 0, b: 0, c: 40, d: 60, etiqueta: 'Baja' },
        media: { tipo: 'triangulo', a: 40, b: 60, c: 80, etiqueta: 'Media' },
        alta: { tipo: 'trapecio', a: 65, b: 78, c: 88, d: 95, etiqueta: 'Alta' },
        saturada: { tipo: 'trapecio', a: 88, b: 95, c: 100, d: 100, etiqueta: 'Saturada' }
      }
    }
  };

  const REGLAS = [
    { variable: 'tempCPU', conjunto: 'alta', peso: 0.8, reglaId: 'sobrecalentamiento' },
    { variable: 'tempCPU', conjunto: 'critica', peso: 1.0, reglaId: 'sobrecalentamiento' },
    { variable: 'tempGPU', conjunto: 'alta', peso: 0.6, reglaId: 'gpu-defectuosa' },
    { variable: 'tempGPU', conjunto: 'critica', peso: 0.85, reglaId: 'gpu-defectuosa' },
    { variable: 'usoDisco', conjunto: 'alto', peso: 0.7, reglaId: 'hdd-lento' },
    { variable: 'usoDisco', conjunto: 'saturado', peso: 0.9, reglaId: 'disco-lleno' },
    { variable: 'usoRAM', conjunto: 'alta', peso: 0.8, reglaId: 'ram-insuficiente' },
    { variable: 'usoRAM', conjunto: 'saturada', peso: 1.0, reglaId: 'ram-insuficiente' }
  ];

  function trapecio(x, a, b, c, d) {
    if (x < a || x > d) return 0;
    if (x >= b && x <= c) return 1;
    if (x < b) return b === a ? 1 : (x - a) / (b - a);
    if (x > c) return d === c ? 1 : (d - x) / (d - c);
    return 0;
  }

  function triangulo(x, a, b, c) {
    if (x <= a || x >= c) return 0;
    if (x === b) return 1;
    if (x < b) return (x - a) / (b - a);
    return (c - x) / (c - b);
  }

  function membresia(x, conjunto) {
    if (conjunto.tipo === 'triangulo') {
      return triangulo(x, conjunto.a, conjunto.b, conjunto.c);
    }
    return trapecio(x, conjunto.a, conjunto.b, conjunto.c, conjunto.d);
  }

  function etiqueta(indice) {
    if (indice >= 85) return 'Muy alta';
    if (indice >= 60) return 'Alta';
    if (indice >= 35) return 'Moderada';
    if (indice >= 10) return 'Leve';
    return 'Sin evidencia';
  }

  function evaluar(mediciones = {}) {
    const activas = [];
    const grados = {};
    const detalles = [];

    for (const [clave, valor] of Object.entries(mediciones)) {
      if (!VARIABLES[clave] || !Number.isFinite(Number(valor))) continue;
      const numero = Number(valor);
      const variable = VARIABLES[clave];
      const mapa = {};

      for (const [nombreConjunto, conjunto] of Object.entries(variable.conjuntos)) {
        const grado = membresia(numero, conjunto);
        mapa[nombreConjunto] = grado;
        if (grado > 0.01) {
          detalles.push({
            variable: clave,
            nombreVariable: variable.nombre,
            valor: numero,
            conjunto: nombreConjunto,
            etiquetaConjunto: conjunto.etiqueta,
            grado
          });
        }
      }

      grados[clave] = mapa;
      activas.push(clave);
    }

    const refuerzos = {};
    const reglasActivadas = [];

    for (const regla of REGLAS) {
      if (!activas.includes(regla.variable)) continue;
      const grado = grados[regla.variable][regla.conjunto] || 0;
      if (grado <= 0.01) continue;

      const activacion = grado * regla.peso * 100;
      refuerzos[regla.reglaId] = Math.max(refuerzos[regla.reglaId] || 0, Math.round(activacion));

      reglasActivadas.push({
        ...regla,
        grado,
        activacion: Math.round(activacion),
        nombreVariable: VARIABLES[regla.variable].nombre,
        etiquetaConjunto: VARIABLES[regla.variable].conjuntos[regla.conjunto].etiqueta
      });
    }

    return {
      activo: activas.length > 0,
      variablesActivas: activas,
      grados,
      refuerzos,
      detalles,
      reglasActivadas,
      resumen: activas.map((clave) => {
        const variable = VARIABLES[clave];
        const valor = Number(mediciones[clave]);
        const conjuntoPrincipal = Object.entries(grados[clave]).sort((a, b) => b[1] - a[1])[0];
        const etiquetaConjunto = variable.conjuntos[conjuntoPrincipal[0]].etiqueta;
        return {
          variable: clave,
          nombre: variable.nombre,
          valor,
          unidad: variable.unidad,
          etiqueta: etiquetaConjunto,
          grado: conjuntoPrincipal[1]
        };
      })
    };
  }

  /** Puntos para dibujar las funciones de membresía en la interfaz. */
  function curvas(clave) {
    const variable = VARIABLES[clave];
    if (!variable) return [];
    const resultado = [];
    for (const [nombre, conjunto] of Object.entries(variable.conjuntos)) {
      const puntos = [];
      for (let x = variable.min; x <= variable.max; x += 2) {
        puntos.push([x, membresia(x, conjunto)]);
      }
      resultado.push({ nombre, etiqueta: conjunto.etiqueta, puntos });
    }
    return resultado;
  }

  return { VARIABLES, REGLAS, evaluar, membresia, etiqueta, curvas };
})();
