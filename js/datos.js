/* =====================================================================
   BASE DE CONOCIMIENTO DEL DIAGNÓSTICO
   ---------------------------------------------------------------------
   Aquí vive TODO el conocimiento del dominio.
   Si quieres que el árbol diagnostique algo nuevo, solo agrega:
     1) un síntoma en SINTOMAS
     2) una causa en REGLAS que lo use
   El árbol ID3 se reentrena al recargar la página; no necesitas tocar
   el algoritmo ni la interfaz.
   ===================================================================== */

/* ------------------------------------------------------------------
   1) CATEGORÍAS DE SÍNTOMAS (solo para agrupar en la interfaz)
   ------------------------------------------------------------------ */
const CATEGORIAS = [
  { id: 'energia',         nombre: 'Encendido y energía',        icono: '⚡' },
  { id: 'arranque',        nombre: 'Arranque y Windows',         icono: '🪟' },
  { id: 'rendimiento',     nombre: 'Rendimiento y velocidad',    icono: '🚀' },
  { id: 'video',           nombre: 'Pantalla y video',           icono: '🖥️' },
  { id: 'temperatura',     nombre: 'Temperatura y ventilación',  icono: '🌡️' },
  { id: 'ruidos',          nombre: 'Ruidos y componentes',       icono: '🔊' },
  { id: 'almacenamiento',  nombre: 'Almacenamiento y datos',     icono: '💾' },
  { id: 'perifericos',     nombre: 'Periféricos y conectividad', icono: '🔌' },
  { id: 'seguridad',       nombre: 'Seguridad y software',       icono: '🛡️' }
];

/* ------------------------------------------------------------------
   2) SÍNTOMAS
   id       -> identificador único (se usa en las reglas)
   texto    -> lo que ve el usuario
   categoria-> a qué grupo pertenece
   ------------------------------------------------------------------ */
const SINTOMAS = [
  /* ENCENDIDO Y ENERGÍA */
  { id: 'no-enciende',            categoria: 'energia', texto: 'No enciende nada: sin luces, sin ventiladores, sin ningún sonido' },
  { id: 'luces-sin-arranque',     categoria: 'energia', texto: 'Las luces LED encienden, pero el equipo no arranca ni da imagen' },
  { id: 'arranca-y-se-apaga',     categoria: 'energia', texto: 'Enciende un segundo y se apaga solo' },
  { id: 'apagado-repentino',      categoria: 'energia', texto: 'Se apaga solo después de estar un rato en uso' },
  { id: 'reinicio-repentino',     categoria: 'energia', texto: 'Se reinicia solo sin mostrar ningún error' },
  { id: 'olor-quemado',           categoria: 'energia', texto: 'Sale olor a quemado o a plástico caliente' },
  { id: 'chispa-corto',           categoria: 'energia', texto: 'Hizo chispa, saltó la corriente o hubo cortocircuito al encender' },
  { id: 'boton-duro',             categoria: 'energia', texto: 'El botón de encendido está duro, hundido o no responde' },
  { id: 'cable-flojo',            categoria: 'energia', texto: 'El cable de corriente está flojo, pelado o el conector hace falso contacto' },
  { id: 'bateria-cmos',           categoria: 'energia', texto: 'Pierde la fecha y la hora cada vez que se apaga' },
  { id: 'bios-config',            categoria: 'energia', texto: 'Al encender pide configurar la BIOS o presionar F1/F2' },
  { id: 'laptop-no-carga',        categoria: 'energia', texto: 'La laptop no carga o solo funciona conectada a la corriente' },
  { id: 'bateria-dura',           categoria: 'energia', texto: 'La batería de la laptop dura muy poco' },

  /* ARRANQUE Y WINDOWS */
  { id: 'no-da-video',            categoria: 'arranque', texto: 'Enciende pero el monitor no muestra imagen ("sin señal")' },
  { id: 'queda-logo',             categoria: 'arranque', texto: 'Se queda congelado en el logo del fabricante' },
  { id: 'pantalla-negra-cursor',  categoria: 'arranque', texto: 'Pantalla negra con cursor o mensaje "No bootable device"' },
  { id: 'windows-no-inicia',      categoria: 'arranque', texto: 'Windows no inicia: error de arranque o pantalla de recuperación' },
  { id: 'sistema-congelado',      categoria: 'arranque', texto: 'Se congela por completo y hay que apagarlo a la fuerza' },
  { id: 'bsod',                   categoria: 'arranque', texto: 'Aparece pantalla azul (BSOD) con un código de error' },
  { id: 'reinicia-actualizacion', categoria: 'arranque', texto: 'Se reinicia o falla durante actualizaciones de Windows' },
  { id: 'archivos-corruptos',     categoria: 'arranque', texto: 'Windows pide reparar el disco o aparecen archivos corruptos' },
  { id: 'error-bootmgr',          categoria: 'arranque', texto: 'Error "Bootmgr is missing" o "Inaccessible Boot Device"' },

  /* RENDIMIENTO */
  { id: 'lento-arranque',         categoria: 'rendimiento', texto: 'Tarda mucho en encender (más de 3 minutos)' },
  { id: 'lento-general',          categoria: 'rendimiento', texto: 'Se siente lento al abrir programas o navegar' },
  { id: 'cuelgues-prog',          categoria: 'rendimiento', texto: 'Los programas dejan de responder constantemente' },
  { id: 'mucho-disco',            categoria: 'rendimiento', texto: 'El disco está casi lleno (menos del 10 % libre)' },
  { id: 'disco-100',              categoria: 'rendimiento', texto: 'El uso del disco está al 100 % en el Administrador de tareas' },
  { id: 'ram-alta',               categoria: 'rendimiento', texto: 'La memoria RAM se llena rápido aunque haya pocas apps abiertas' },
  { id: 'procesos-raros',         categoria: 'rendimiento', texto: 'Procesos desconocidos consumen CPU o RAM en segundo plano' },
  { id: 'ventilador-ruidoso',     categoria: 'rendimiento', texto: 'El ventilador suena fuerte todo el tiempo' },

  /* PANTALLA Y VIDEO */
  { id: 'artefactos',             categoria: 'video', texto: 'Aparecen líneas, puntos de colores o artefactos en la pantalla' },
  { id: 'colores-raros',          categoria: 'video', texto: 'Los colores se ven alterados o la imagen parpadea' },
  { id: 'pantalla-tiras',         categoria: 'video', texto: 'Rayas verticales u horizontales e imagen distorsionada' },
  { id: 'gpu-no-detectada',       categoria: 'video', texto: 'Windows no reconoce la tarjeta gráfica o da error de controlador' },
  { id: 'juegos-cierran',         categoria: 'video', texto: 'Los juegos o programas pesados se cierran solos' },
  { id: 'pantalla-externa',       categoria: 'video', texto: 'El monitor externo no da imagen o se desconecta' },

  /* TEMPERATURA */
  { id: 'caliente',               categoria: 'temperatura', texto: 'El equipo se calienta mucho al tacto' },
  { id: 'apagado-calor',          categoria: 'temperatura', texto: 'Se apaga solo después de un rato exigente (juegos, render)' },
  { id: 'thermal-throttle',       categoria: 'temperatura', texto: 'Baja el rendimiento cuando el equipo se calienta' },
  { id: 'polvo',                  categoria: 'temperatura', texto: 'Hay mucho polvo dentro del gabinete o en los ventiladores' },
  { id: 'pasta-seca',             categoria: 'temperatura', texto: 'Nunca se cambió la pasta térmica (más de 3 años)' },
  { id: 'ventilador-no-gira',     categoria: 'temperatura', texto: 'Un ventilador no gira o gira muy lento' },

  /* RUIDOS */
  { id: 'ruido-trasero',          categoria: 'ruidos', texto: 'Ruido de traqueteo o chasquidos ("clic clic")' },
  { id: 'ruido-zumbido',          categoria: 'ruidos', texto: 'Zumbido o vibración constante en el gabinete' },
  { id: 'ruido-ventilador',       categoria: 'ruidos', texto: 'Ruido de fricción o golpeteo en un ventilador' },
  { id: 'coil-whine',             categoria: 'ruidos', texto: 'Chillido agudo al exigir la tarjeta gráfica o al jugar' },
  { id: 'ruido-disco-giro',       categoria: 'ruidos', texto: 'El disco duro hace ruido de giro fuerte al arrancar' },

  /* ALMACENAMIENTO */
  { id: 'hdd-viejo',              categoria: 'almacenamiento', texto: 'El equipo usa un disco duro mecánico (HDD) como disco principal' },
  { id: 'smart-error',            categoria: 'almacenamiento', texto: 'La BIOS o CrystalDiskInfo muestra una advertencia SMART' },
  { id: 'disco-desconecta',       categoria: 'almacenamiento', texto: 'El disco desaparece o la PC no lo detecta a veces' },
  { id: 'perdida-archivos',       categoria: 'almacenamiento', texto: 'Se pierden archivos o carpetas sin explicación' },

  /* PERIFÉRICOS Y CONECTIVIDAD */
  { id: 'usb-no-reconoce',        categoria: 'perifericos', texto: 'Los puertos USB no reconocen dispositivos o se desconectan solos' },
  { id: 'wifi-intermitente',      categoria: 'perifericos', texto: 'El WiFi se desconecta o va lento' },
  { id: 'red-sin-internet',       categoria: 'perifericos', texto: 'Dice "Sin conexión" aunque el cable o el WiFi estén conectados' },
  { id: 'audio-no-suena',         categoria: 'perifericos', texto: 'No se escucha audio o desaparece el dispositivo de sonido' },
  { id: 'teclado-raton',          categoria: 'perifericos', texto: 'El teclado o el mouse se desconecta o responde mal' },

  /* SEGURIDAD Y SOFTWARE */
  { id: 'virus-popups',           categoria: 'seguridad', texto: 'Aparecen ventanas emergentes, barras o publicidad no deseada' },
  { id: 'ransomware',             categoria: 'seguridad', texto: 'Archivos renombrados con extensiones raras o piden rescate' }
];

/* ------------------------------------------------------------------
   3) REGLAS DE DIAGNÓSTICO
   ---------------------------------------------------------------------
   Cada regla dice: "si el equipo presenta estos síntomas, entonces
   la causa probable es X".

   id          -> identificador único de la regla
   causa       -> nombre del problema probable
   componente  -> pieza o área afectada
   gravedad    -> 'critica' | 'alta' | 'media' | 'baja'
   base        -> confianza máxima que puede alcanzar la regla (0-100)
   sintomas    -> { idSintoma: peso }
                  peso 1 = señal débil, 2 = media, 3 = fuerte, 4 = síntoma clave
   explicacion -> por qué esos síntomas llevan a esa causa
   prueba      -> cómo confirmar el diagnóstico (muy útil para el informe)
   soluciones  -> pasos recomendados, del más seguro al más invasivo

   Los pesos indican qué tan característico es cada síntoma de la causa.
   El generador del dataset los usa para decidir con qué frecuencia
   aparece cada síntoma en los casos sintéticos de entrenamiento.
   ------------------------------------------------------------------ */
const REGLAS = [
  {
    id: 'fuente-defectuosa',
    causa: 'Fuente de poder (PSU) defectuosa',
    componente: 'Fuente de alimentación',
    gravedad: 'alta',
    base: 92,
    sintomas: { 'no-enciende': 4, 'arranca-y-se-apaga': 3, 'olor-quemado': 3, 'chispa-corto': 3, 'apagado-repentino': 2, 'luces-sin-arranque': 2, 'reinicio-repentino': 1 },
    explicacion: 'La fuente no entrega voltajes estables. Cuando falla, el equipo puede no dar ninguna señal de vida, apagarse de golpe o soltar olor a quemado. Es una de las causas más frecuentes de fallos de encendido.',
    prueba: 'Prueba con otra fuente compatible o mide los voltajes (12 V, 5 V, 3.3 V) con un tester. Revisa también si el ventilador de la fuente gira al encender.',
    soluciones: [
      'Apaga y desconecta el equipo de la corriente antes de manipularlo.',
      'Verifica el cable de poder y el interruptor trasero de la fuente.',
      'Prueba con otra fuente de igual o mayor potencia.',
      'Si hay olor a quemado o chispazos, no vuelvas a encender: reemplaza la fuente.',
      'Comprueba que la potencia de la fuente alcance para la tarjeta gráfica instalada.'
    ]
  },
  {
    id: 'boton-encendido',
    causa: 'Botón o conector de encendido dañado',
    componente: 'Gabinete / placa madre',
    gravedad: 'media',
    base: 84,
    sintomas: { 'boton-duro': 4, 'no-enciende': 2, 'luces-sin-arranque': 1 },
    explicacion: 'El pulsador del gabinete o el cable que va a los pines PWR_SW de la placa madre está roto o hace mal contacto, por lo que la orden de encendido nunca llega.',
    prueba: 'Desconecta el cable del botón y puentea los dos pines PWR_SW de la placa con un destornillador. Si así enciende, el problema es el botón.',
    soluciones: [
      'Revisa que el cable del panel frontal esté bien conectado a la placa.',
      'Prueba encender con los pines PWR_SW puenteados.',
      'Si el botón está hundido o duro, reemplaza el pulsador o usa el botón de reset.',
      'Como solución temporal puedes dejar un pulsador externo conectado a los pines.'
    ]
  },
  {
    id: 'cable-energia',
    causa: 'Cable de alimentación o conexión eléctrica defectuosa',
    componente: 'Cable / toma de corriente',
    gravedad: 'media',
    base: 82,
    sintomas: { 'cable-flojo': 4, 'no-enciende': 2, 'chispa-corto': 2, 'apagado-repentino': 1 },
    explicacion: 'Un cable pelado, un enchufe flojo o una regleta en mal estado interrumpen la corriente y provocan fallos de encendido o apagados repentinos.',
    prueba: 'Cambia el cable por otro que funcione y conecta el equipo directamente a la pared, sin regleta ni extensiones.',
    soluciones: [
      'Reemplaza el cable de poder por uno en buen estado.',
      'Conecta el equipo directo a la toma de pared (sin regletas).',
      'Revisa que el enchufe no esté flojo ni caliente.',
      'Si hay chispas, deja de usar esa toma y llama a un electricista.'
    ]
  },
  {
    id: 'ram-defectuosa',
    causa: 'Memoria RAM defectuosa',
    componente: 'Memoria RAM',
    gravedad: 'alta',
    base: 88,
    sintomas: { 'bsod': 3, 'reinicio-repentino': 3, 'sistema-congelado': 2, 'archivos-corruptos': 2, 'no-da-video': 2, 'pantalla-negra-cursor': 1 },
    explicacion: 'Un módulo de memoria con celdas dañadas devuelve datos incorrectos. Eso provoca pantallas azules, reinicios y congelamientos aparentemente aleatorios.',
    prueba: 'Ejecuta MemTest86 desde un USB y deja pasar al menos una pasada completa. Prueba los módulos uno por uno y en ranuras distintas.',
    soluciones: [
      'Retira los módulos y límpialos con una goma de borrar suave en los contactos dorados.',
      'Prueba con un solo módulo a la vez para identificar el defectuoso.',
      'Cambia el módulo dañado o la ranura si el fallo persiste.',
      'Resetea la BIOS a valores de fábrica (XMP/EXPO desactivado) para descartar overclock inestable.'
    ]
  },
  {
    id: 'ram-mal-asentada',
    causa: 'RAM mal insertada o sucia',
    componente: 'Memoria RAM',
    gravedad: 'media',
    base: 80,
    sintomas: { 'no-da-video': 4, 'luces-sin-arranque': 2, 'bsod': 1 },
    explicacion: 'Si el módulo no está completamente encajado en la ranura, la placa no completa el chequeo de memoria y el equipo enciende pero no muestra imagen.',
    prueba: 'Reinserta los módulos hasta escuchar el clic de las pestañas laterales y verifica que ambos extremos queden nivelados.',
    soluciones: [
      'Apaga y desconecta el equipo.',
      'Retira los módulos y limpia los contactos con una goma suave.',
      'Vuelve a insertarlos hasta escuchar el clic.',
      'Si hay dos módulos, prueba primero solo uno en la ranura principal.'
    ]
  },
  {
    id: 'disco-fallando',
    causa: 'Disco duro o SSD fallando',
    componente: 'Unidad de almacenamiento',
    gravedad: 'critica',
    base: 94,
    sintomas: { 'ruido-trasero': 4, 'smart-error': 4, 'disco-desconecta': 3, 'archivos-corruptos': 2, 'sistema-congelado': 2, 'perdida-archivos': 2, 'windows-no-inicia': 1 },
    explicacion: 'Los chasquidos, las advertencias SMART y los archivos corruptos indican sectores dañados o fallo mecánico. Es el problema más urgente porque los datos pueden perderse.',
    prueba: 'Revisa el estado SMART con CrystalDiskInfo o con el comando "wmic diskdrive get status". Si dice "Warning" o "Caution", respalda de inmediato.',
    soluciones: [
      'Deja de usar el equipo para no dañar más los datos y respalda lo importante.',
      'Revisa la salud del disco con CrystalDiskInfo (SMART).',
      'Reemplaza el disco por un SSD nuevo y reinstala el sistema.',
      'Si el disco ya no es detectado, acude a recuperación de datos profesional.'
    ]
  },
  {
    id: 'hdd-lento',
    causa: 'Disco mecánico (HDD) como cuello de botella',
    componente: 'Disco duro HDD',
    gravedad: 'media',
    base: 86,
    sintomas: { 'hdd-viejo': 4, 'lento-arranque': 2, 'lento-general': 2, 'disco-100': 2, 'ruido-disco-giro': 2, 'mucho-disco': 1 },
    explicacion: 'Un disco mecánico viejo es decenas de veces más lento que un SSD. Windows lo mantiene al 100 % de uso y todo el sistema se siente pesado.',
    prueba: 'Abre el Administrador de tareas y observa si el disco llega al 100 % de uso con velocidad de lectura baja (menos de 100 MB/s).',
    soluciones: [
      'Migra el sistema a un SSD (mejora más que cualquier otra actualización).',
      'Desactiva servicios innecesarios de indexación y telemetría.',
      'Desfragmenta el HDD (nunca en un SSD).',
      'Amplía la RAM para reducir el uso del archivo de paginación.'
    ]
  },
  {
    id: 'disco-lleno',
    causa: 'Disco casi lleno',
    componente: 'Almacenamiento',
    gravedad: 'media',
    base: 82,
    sintomas: { 'mucho-disco': 4, 'lento-general': 2, 'disco-100': 2, 'windows-no-inicia': 1 },
    explicacion: 'Windows necesita espacio libre para el archivo de paginación, actualizaciones y archivos temporales. Con menos del 10 % libre, el sistema se ralentiza y puede fallar al iniciar.',
    prueba: 'Revisa el espacio en "Este equipo". Si queda menos del 10 % del total, el diagnóstico es directo.',
    soluciones: [
      'Libera espacio con el Liberador de espacio en disco o "Sensor de almacenamiento".',
      'Mueve fotos, videos y descargas a un disco externo.',
      'Desinstala programas que no uses y vacía la papelera.',
      'Desactiva la hibernación si no la necesitas (comando: powercfg -h off).'
    ]
  },
  {
    id: 'so-corrupto',
    causa: 'Sistema operativo o arranque corrupto',
    componente: 'Windows / sector de arranque',
    gravedad: 'alta',
    base: 88,
    sintomas: { 'windows-no-inicia': 3, 'error-bootmgr': 4, 'queda-logo': 2, 'pantalla-negra-cursor': 2, 'reinicia-actualizacion': 2 },
    explicacion: 'Los archivos de arranque (BCD, bootmgr) o componentes del sistema están dañados, normalmente por un apagado brusco, una actualización fallida o un disco con errores.',
    prueba: 'Arranca desde un USB de instalación de Windows, abre "Reparar el equipo" y ejecuta la reparación de inicio.',
    soluciones: [
      'Inicia desde un USB de Windows y usa "Reparar el equipo".',
      'Ejecuta en CMD: bootrec /fixmbr, bootrec /fixboot, bootrec /rebuildbcd.',
      'Ejecuta sfc /scannow y DISM /Online /Cleanup-Image /RestoreHealth.',
      'Si nada funciona, respalda datos y reinstala Windows.'
    ]
  },
  {
    id: 'malware',
    causa: 'Infección por malware o adware',
    componente: 'Windows / software',
    gravedad: 'alta',
    base: 84,
    sintomas: { 'virus-popups': 4, 'procesos-raros': 3, 'lento-general': 2, 'ransomware': 2, 'lento-arranque': 1 },
    explicacion: 'El malware consume recursos, abre publicidad y puede robar información. Los procesos desconocidos y las ventanas emergentes son las señales más claras.',
    prueba: 'Analiza el equipo con Windows Defender (análisis sin conexión) y revisa el inicio automático con Autoruns.',
    soluciones: [
      'Desconecta el equipo de internet para evitar más daño.',
      'Ejecuta un análisis completo y sin conexión con Windows Defender.',
      'Desinstala programas desconocidos desde Panel de control.',
      'Revisa extensiones del navegador y el inicio automático (msconfig / Autoruns).',
      'Si la infección es grave, respalda archivos y reinstala Windows.'
    ]
  },
  {
    id: 'ransomware',
    causa: 'Ransomware (secuestro de datos)',
    componente: 'Archivos / Windows',
    gravedad: 'critica',
    base: 96,
    sintomas: { 'ransomware': 4, 'perdida-archivos': 3, 'virus-popups': 1 },
    explicacion: 'Los archivos aparecen renombrados con extensiones extrañas y hay notas de rescate. El cifrado ya ocurrió: cada minuto cuenta.',
    prueba: 'Busca archivos con extensiones desconocidas y notas tipo "LEEME.txt" o "DECRYPT". No pagues el rescate.',
    soluciones: [
      'Desconecta el equipo de la red y de cualquier disco externo inmediatamente.',
      'No pagues el rescate ni reinicies si hay procesos de cifrado activos.',
      'Reporta el incidente y busca herramientas de desencriptado (No More Ransom).',
      'Restaura desde una copia de seguridad offline si la tienes.',
      'Reinstala el sistema desde cero y cambia todas las contraseñas.'
    ]
  },
  {
    id: 'sobrecalentamiento',
    causa: 'Sobrecalentamiento del procesador o GPU',
    componente: 'CPU / GPU / refrigeración',
    gravedad: 'alta',
    base: 90,
    sintomas: { 'apagado-calor': 4, 'caliente': 3, 'thermal-throttle': 2, 'ventilador-ruidoso': 1, 'apagado-repentino': 1 },
    explicacion: 'Cuando el procesador supera su temperatura límite, el sistema baja la frecuencia (throttling) y, si no alcanza, se apaga para protegerse.',
    prueba: 'Instala HWMonitor o HWiNFO y revisa temperaturas: por encima de 90 °C en CPU o 85 °C en GPU hay sobrecalentamiento.',
    soluciones: [
      'Limpia el polvo de ventiladores y disipadores con aire comprimido.',
      'Verifica que todos los ventiladores giren correctamente.',
      'Cambia la pasta térmica si tiene más de 2 o 3 años.',
      'Mejora el flujo de aire: ordena cables y agrega ventiladores al gabinete.',
      'No uses el equipo sobre superficies que tapen las salidas de aire.'
    ]
  },
  {
    id: 'polvo-ventilacion',
    causa: 'Polvo acumulado y mala ventilación',
    componente: 'Refrigeración / gabinete',
    gravedad: 'media',
    base: 84,
    sintomas: { 'polvo': 4, 'caliente': 2, 'ventilador-ruidoso': 2, 'thermal-throttle': 1, 'apagado-calor': 1 },
    explicacion: 'El polvo obstruye las aletas del disipador y reduce el paso de aire. El ventilador compensa girando más rápido y el equipo se calienta.',
    prueba: 'Abre el panel lateral y revisa el disipador y las rejillas: si hay una capa de polvo, ese es el problema.',
    soluciones: [
      'Apaga y desconecta el equipo antes de limpiar.',
      'Usa aire comprimido en ventiladores y rejillas (sujeta las aspas para que no giren).',
      'Limpia los filtros del gabinete cada 3 o 6 meses.',
      'Coloca el equipo en una superficie firme y con espacio alrededor.'
    ]
  },
  {
    id: 'pasta-termica',
    causa: 'Pasta térmica seca o mal aplicada',
    componente: 'CPU / disipador',
    gravedad: 'media',
    base: 82,
    sintomas: { 'pasta-seca': 4, 'caliente': 2, 'apagado-calor': 2, 'thermal-throttle': 2 },
    explicacion: 'La pasta térmica pierde propiedades con los años. Sin una buena transferencia de calor, el procesador se calienta aunque el ventilador funcione bien.',
    prueba: 'Revisa la temperatura en reposo y bajo carga. Si sube más de 30 °C con carga y el disipador está limpio, la pasta está agotada.',
    soluciones: [
      'Retira el disipador y limpia la pasta vieja con alcohol isopropílico.',
      'Aplica una cantidad pequeña (como un grano de arroz) en el centro.',
      'Vuelve a montar el disipador con presión uniforme.',
      'Verifica las temperaturas después del cambio.'
    ]
  },
  {
    id: 'ventilador-averiado',
    causa: 'Ventilador dañado o atascado',
    componente: 'Ventilador / refrigeración',
    gravedad: 'media',
    base: 86,
    sintomas: { 'ventilador-no-gira': 4, 'ruido-ventilador': 3, 'caliente': 2, 'apagado-calor': 1 },
    explicacion: 'Un rodamiento desgastado o un ventilador detenido impiden disipar el calor y generan ruidos de fricción o golpeteo.',
    prueba: 'Con el equipo apagado, gira el ventilador con el dedo: debe moverse libre. Al encender, comprueba que arranque solo.',
    soluciones: [
      'Limpia las aspas y el eje con aire comprimido.',
      'Revisa que el cable del ventilador esté bien conectado.',
      'Si no gira o hace ruido, reemplaza el ventilador.',
      'En laptops, usa un soporte con ventilación y revisa el ventilador interno.'
    ]
  },
  {
    id: 'gpu-defectuosa',
    causa: 'Tarjeta gráfica con fallas de hardware',
    componente: 'GPU / VRAM',
    gravedad: 'alta',
    base: 90,
    sintomas: { 'artefactos': 4, 'pantalla-tiras': 4, 'juegos-cierran': 2, 'gpu-no-detectada': 2, 'colores-raros': 2 },
    explicacion: 'Los artefactos, las rayas y los cierres de juegos suelen indicar memoria de video dañada, recalentamiento de la GPU o soldaduras defectuosas.',
    prueba: 'Prueba la tarjeta en otro equipo o usa una GPU integrada. Si los artefactos desaparecen, la tarjeta es la responsable.',
    soluciones: [
      'Revisa la temperatura de la GPU con HWiNFO.',
      'Limpia el disipador y cambia la pasta térmica de la GPU si es posible.',
      'Reinstala los controladores con DDU en modo seguro.',
      'Prueba la tarjeta en otro equipo para confirmar el fallo.',
      'Si aparecen artefactos desde el arranque, la GPU necesita reemplazo o reparación.'
    ]
  },
  {
    id: 'drivers-gpu',
    causa: 'Controladores de video desactualizados o corruptos',
    componente: 'Drivers / GPU',
    gravedad: 'media',
    base: 82,
    sintomas: { 'gpu-no-detectada': 3, 'colores-raros': 2, 'juegos-cierran': 2, 'pantalla-externa': 2, 'artefactos': 1 },
    explicacion: 'Un controlador mal instalado o desactualizado impide que Windows use la GPU correctamente, provocando parpadeos, errores y cierres de aplicaciones.',
    prueba: 'Revisa el Administrador de dispositivos: si la GPU aparece con signo de exclamación o como "Adaptador de pantalla básico", es un problema de driver.',
    soluciones: [
      'Descarga el controlador más reciente desde la web del fabricante.',
      'Desinstala el controlador anterior con DDU en modo seguro.',
      'Instala la versión estable (no beta) y reinicia.',
      'Evita que Windows Update reemplace el controlador automáticamente.'
    ]
  },
  {
    id: 'monitor-cable',
    causa: 'Monitor o cable de video defectuoso',
    componente: 'Monitor / cable HDMI-DP-VGA',
    gravedad: 'media',
    base: 80,
    sintomas: { 'pantalla-externa': 4, 'no-da-video': 2, 'colores-raros': 2, 'artefactos': 1 },
    explicacion: 'Un cable dañado o un monitor con fallas produce pérdida de señal, parpadeos o colores incorrectos, incluso cuando el equipo funciona bien.',
    prueba: 'Prueba con otro cable y otro monitor. Si la imagen aparece, el problema está en el cable o en la pantalla.',
    soluciones: [
      'Prueba otro cable (HDMI, DisplayPort o VGA).',
      'Conecta el monitor a otro equipo para descartarlo.',
      'Revisa que el monitor esté en la entrada correcta.',
      'Si es laptop, prueba con otro monitor para descartar la pantalla interna.'
    ]
  },
  {
    id: 'bateria-cmos',
    causa: 'Batería CMOS agotada',
    componente: 'Placa madre / pila CR2032',
    gravedad: 'baja',
    base: 92,
    sintomas: { 'bateria-cmos': 4, 'bios-config': 4, 'queda-logo': 1 },
    explicacion: 'La pila CR2032 mantiene la fecha, la hora y la configuración de la BIOS. Al agotarse, el equipo pierde esos datos cada vez que se apaga.',
    prueba: 'Mide la pila con un multímetro: si marca menos de 2.7 V, está agotada.',
    soluciones: [
      'Reemplaza la pila CR2032 de la placa madre.',
      'Al encender, configura fecha, hora y opciones de arranque en la BIOS.',
      'Guarda los cambios con F10 antes de salir.'
    ]
  },
  {
    id: 'ram-insuficiente',
    causa: 'Memoria RAM insuficiente',
    componente: 'Memoria RAM',
    gravedad: 'media',
    base: 80,
    sintomas: { 'ram-alta': 4, 'lento-general': 2, 'cuelgues-prog': 2, 'disco-100': 1 },
    explicacion: 'Con poca RAM, Windows recurre al disco (archivo de paginación), lo que ralentiza todo y provoca que los programas dejen de responder.',
    prueba: 'Abre el Administrador de tareas y revisa el uso de memoria: si supera el 85 % con pocas aplicaciones, falta RAM.',
    soluciones: [
      'Cierra programas y pestañas que no uses.',
      'Amplía la RAM a 8 GB como mínimo (16 GB si usas edición o juegos).',
      'Verifica que la RAM instalada esté funcionando a la velocidad correcta.',
      'Aumenta el tamaño del archivo de paginación si no puedes ampliar la RAM.'
    ]
  },
  {
    id: 'windows-update',
    causa: 'Actualización de Windows fallida',
    componente: 'Windows Update',
    gravedad: 'media',
    base: 78,
    sintomas: { 'reinicia-actualizacion': 4, 'windows-no-inicia': 2, 'lento-arranque': 2, 'sistema-congelado': 1 },
    explicacion: 'Una actualización interrumpida o corrupta puede dejar el arranque en bucle, congelar el sistema o impedir que Windows inicie.',
    prueba: 'Inicia en modo seguro y revisa el historial de Windows Update para ver qué actualización falló.',
    soluciones: [
      'Inicia en modo seguro y desinstala la última actualización problemática.',
      'Ejecuta el solucionador de problemas de Windows Update.',
      'Borra la carpeta C:\\Windows\\SoftwareDistribution\\Download.',
      'Ejecuta sfc /scannow y DISM para reparar archivos del sistema.',
      'Como último recurso, usa "Restablecer este equipo" conservando archivos.'
    ]
  },
  {
    id: 'drivers-usb',
    causa: 'Controladores USB defectuosos',
    componente: 'Puertos USB / drivers',
    gravedad: 'media',
    base: 80,
    sintomas: { 'usb-no-reconoce': 4, 'teclado-raton': 2, 'audio-no-suena': 1 },
    explicacion: 'El controlador USB o el administrador de energía desconecta los dispositivos, provocando que no sean reconocidos o que se desconecten solos.',
    prueba: 'Prueba el dispositivo en otro puerto y en otra PC. Si funciona en otro equipo, el problema es de controladores o del puerto.',
    soluciones: [
      'Prueba en otro puerto USB (preferentemente trasero).',
      'Desinstala los controladores USB desde el Administrador de dispositivos y reinicia.',
      'Desactiva el ahorro de energía de los puertos USB.',
      'Actualiza los drivers del chipset desde la web del fabricante.'
    ]
  },
  {
    id: 'wifi-driver',
    causa: 'Adaptador WiFi o controlador inestable',
    componente: 'Red inalámbrica / drivers',
    gravedad: 'media',
    base: 78,
    sintomas: { 'wifi-intermitente': 4, 'red-sin-internet': 3 },
    explicacion: 'Un driver antiguo, interferencias o un adaptador defectuoso causan desconexiones y lentitud, aunque la red funcione en otros dispositivos.',
    prueba: 'Conecta por cable Ethernet: si la red es estable, el problema está en el WiFi o en su controlador.',
    soluciones: [
      'Reinicia el router y el equipo.',
      'Actualiza el controlador WiFi desde el fabricante.',
      'Cambia el canal del router (2.4 GHz) para evitar interferencias.',
      'Usa la banda de 5 GHz si está disponible.',
      'Prueba un adaptador USB WiFi para descartar el hardware.'
    ]
  },
  {
    id: 'audio-driver',
    causa: 'Controlador de audio o dispositivo de salida incorrecto',
    componente: 'Audio / drivers',
    gravedad: 'baja',
    base: 78,
    sintomas: { 'audio-no-suena': 4, 'usb-no-reconoce': 1 },
    explicacion: 'Windows puede estar enviando el sonido a un dispositivo equivocado o el controlador de audio está desinstalado o corrupto.',
    prueba: 'Revisa el icono de sonido: si dice "No hay dispositivos de salida", es configuración o driver.',
    soluciones: [
      'Verifica el dispositivo de salida seleccionado en Windows.',
      'Revisa el volumen y el silencio del sistema y de los parlantes.',
      'Desinstala y reinstala el controlador de audio.',
      'Ejecuta el solucionador de problemas de sonido de Windows.'
    ]
  },
  {
    id: 'fuente-insuficiente',
    causa: 'Fuente con potencia insuficiente para la carga',
    componente: 'Fuente de alimentación',
    gravedad: 'alta',
    base: 84,
    sintomas: { 'reinicio-repentino': 3, 'apagado-calor': 2, 'juegos-cierran': 2, 'coil-whine': 2, 'apagado-repentino': 1 },
    explicacion: 'La fuente funciona en reposo, pero al exigirla (juegos, render) no entrega la potencia necesaria y el equipo se reinicia o se apaga.',
    prueba: 'Calcula el consumo con una calculadora de PSU y compáralo con la potencia real de tu fuente. Si el consumo se acerca al límite, la fuente es el problema.',
    soluciones: [
      'Calcula el consumo total del equipo (CPU + GPU + resto).',
      'Deja un margen del 30 % sobre el consumo estimado.',
      'Reemplaza la fuente por una de marca reconocida y certificación 80 Plus.',
      'Conecta la GPU con cables PCIe independientes, no con adaptadores.'
    ]
  },
  {
    id: 'bateria-laptop',
    causa: 'Batería de laptop agotada o cargador defectuoso',
    componente: 'Batería / cargador',
    gravedad: 'media',
    base: 88,
    sintomas: { 'laptop-no-carga': 4, 'bateria-dura': 4, 'apagado-repentino': 1 },
    explicacion: 'Las celdas de la batería pierden capacidad con los ciclos de carga. Si además no carga, el cargador o el conector pueden estar dañados.',
    prueba: 'Ejecuta "powercfg /batteryreport" en CMD y revisa la capacidad de diseño frente a la capacidad actual.',
    soluciones: [
      'Genera el informe de batería con powercfg /batteryreport.',
      'Prueba con otro cargador del mismo voltaje y amperaje.',
      'Revisa que el conector de carga no esté flojo ni dañado.',
      'Si la capacidad es menor al 60 % del diseño, reemplaza la batería.',
      'Evita dejarla conectada al 100 % todo el tiempo.'
    ]
  },
  {
    id: 'placa-madre',
    causa: 'Falla en la placa madre',
    componente: 'Placa madre',
    gravedad: 'critica',
    base: 82,
    sintomas: { 'luces-sin-arranque': 3, 'no-da-video': 2, 'usb-no-reconoce': 2, 'audio-no-suena': 1, 'no-enciende': 1, 'bios-config': 1 },
    explicacion: 'Si varios subsistemas fallan a la vez (video, USB, audio) y ya se descartaron RAM, fuente y periféricos, la placa madre puede estar dañada.',
    prueba: 'Revisa los códigos de diagnóstico (LED o beeps) de la placa y descarta fuente, RAM y GPU antes de culpar a la placa.',
    soluciones: [
      'Descarta primero fuente, RAM y tarjeta gráfica.',
      'Revisa condensadores hinchados o quemaduras en la placa.',
      'Resetea la BIOS con el jumper CLEAR_CMOS.',
      'Prueba la placa fuera del gabinete (banco de pruebas).',
      'Si persiste, reemplaza la placa madre.'
    ]
  },
  {
    id: 'coil-whine',
    causa: 'Coil whine (vibración de bobinas)',
    componente: 'GPU / fuente',
    gravedad: 'baja',
    base: 76,
    sintomas: { 'coil-whine': 4, 'ruido-zumbido': 1 },
    explicacion: 'Las bobinas de la tarjeta gráfica o de la fuente vibran a alta frecuencia. Es molesto pero no daña el equipo.',
    prueba: 'Acerca el oído a la GPU y a la fuente al exigir el equipo. Si el chillido cambia con la carga, es coil whine.',
    soluciones: [
      'Limita los FPS para reducir la carga y el ruido.',
      'Activa VSync o un límite de fotogramas.',
      'Revisa que los cables no rocen las aspas de los ventiladores.',
      'No requiere reparación; si es insoportable, cambia la fuente o la GPU.'
    ]
  },
  {
    id: 'software-congelado',
    causa: 'Software o controladores incompatibles',
    componente: 'Windows / software',
    gravedad: 'media',
    base: 74,
    sintomas: { 'cuelgues-prog': 4, 'sistema-congelado': 2, 'lento-general': 1 },
    explicacion: 'Un programa, un controlador o una actualización incompatible bloquea el sistema, sobre todo al abrir ciertas aplicaciones.',
    prueba: 'Revisa el Visor de eventos (Registro de Windows) y observa si los cuelgues coinciden con un programa o driver específico.',
    soluciones: [
      'Actualiza el programa que falla y sus controladores.',
      'Revisa el Visor de eventos para identificar el módulo culpable.',
      'Arranca en modo seguro: si no se congela, es software de terceros.',
      'Repara Windows con sfc /scannow.',
      'Desinstala la última actualización o programa instalado.'
    ]
  },
  {
    id: 'vibracion-gabinete',
    causa: 'Vibración o pieza suelta en el gabinete',
    componente: 'Gabinete / ventiladores',
    gravedad: 'baja',
    base: 78,
    sintomas: { 'ruido-zumbido': 4, 'ruido-ventilador': 1, 'ruido-disco-giro': 1 },
    explicacion: 'Paneles flojos, tornillos sueltos o un ventilador desbalanceado transmiten vibración al gabinete y producen zumbidos.',
    prueba: 'Con el equipo encendido, presiona suavemente los paneles laterales: si el ruido desaparece, es vibración.',
    soluciones: [
      'Aprieta todos los tornillos del gabinete y de los ventiladores.',
      'Coloca arandelas de goma en los ventiladores.',
      'Revisa que ningún cable roce las aspas.',
      'Apoya el gabinete sobre una superficie firme y nivelada.'
    ]
  }
];

/* ------------------------------------------------------------------
   Datos de apoyo para la interfaz
   ------------------------------------------------------------------ */
const NIVELES_CONFIANZA = [
  { min: 75, etiqueta: 'Muy probable', clase: 'muy-probable' },
  { min: 55, etiqueta: 'Probable',     clase: 'probable' },
  { min: 35, etiqueta: 'Posible',      clase: 'posible' },
  { min: 0,  etiqueta: 'Poco probable',clase: 'poco-probable' }
];

const ETIQUETAS_GRAVEDAD = {
  critica: 'Crítica',
  alta: 'Alta',
  media: 'Media',
  baja: 'Baja'
};

/* ------------------------------------------------------------------
   Índices auxiliares (evitan recorrer los arreglos todo el tiempo)
   ------------------------------------------------------------------ */
const SINTOMAS_POR_ID = Object.fromEntries(SINTOMAS.map((s) => [s.id, s]));
const REGLAS_POR_ID = Object.fromEntries(REGLAS.map((r) => [r.id, r]));
const CAUSAS = REGLAS.map((r) => r.causa);
