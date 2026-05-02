// ============================================================
// PERFIL DE ESTRÉS NOWACK - DATOS OFICIALES (Sync Cuadro 4)
// ============================================================

const SCALES = [
  {
    id: 'estres',
    name: 'Estrés',
    icon: '⚡',
    reversed: true, // Higher = Risk
    mean: 2.38,
    sd: 0.70,
    items: [
      { id: 1, text: "PROBLEMAS DE SALUD (p. ej., preocupaciones acerca de su salud, tratamiento médico, apariencia física, consumo de alcohol o tabaco en exceso, limitaciones físicas, síntomas físicos, cambio en la condición médica existente, efectos colaterales de la medicación, etc.)." },
      { id: 2, text: "PROBLEMAS EN EL TRABAJO (p. ej., insatisfacción laboral, problemas con el jefe, falta de reconocimiento, preocupación por sobresalir, aburrimiento en el trabajo, explotación, preocupación por la seguridad en el trabajo, relaciones laborales, carga de trabajo, presión de tiempo, sueldo, horario, viajes de trabajo, etc.)." },
      { id: 3, text: "PROBLEMAS FINANCIEROS (p. ej., impuestos, inversiones, pago de hipoteca, deudas, inseguridad financiera, préstamos, falta de dinero para viajar, cuenta pendientes, financiamiento para la educación de los hijos, problemas legales, reparaciones de casa y automóvil, planes de jubilación, etc.)." },
      { id: 4, text: "PROBLEMAS FAMILIARES (p. ej., problemas de salud de los miembros de la familia, preocupación por parientes, problemas con padres ancianos, líos en las relaciones familiares, dificultades con los hijos, equilibrio entre el trabajo y la familia, cuidado de mascotas, etc.)." },
      { id: 5, text: "PROBLEMAS SOCIALES (p. ej., problemas con los vecinos, obligaciones y expectativas sociales, dificultades con amigos, conocer a otras personas, soledad, incapacidad para expresarse, chismes, celos, demasiadas responsabilidades sociales, poco tiempo para descansar, compañía inesperada, tiempo insuficiente para realizar actividades sociales, conflictos interpersonales, etc.)." },
      { id: 6, text: "PROBLEMAS AMBIENTALES (p. ej., clima, ruido, contaminación, noticias sobre eventos actuales, delincuencia, prejuicios, política, seguridad ambiental, etc.)." }
    ],
    responseType: 'stress'
  },
  {
    id: 'habitos_total',
    name: 'Hábitos de Salud',
    icon: '🏥',
    reversed: false,
    resultsOnly: true,
    mean: 2.92, // Average of the 5 habit scales (Ejercicio, Descanso, Alimentación, Prevención, ARC)
    sd: 0.80,
    items: [], // Composite scale
    responseType: 'frequency'
  },
  {
    id: 'ejercicio',
    name: 'Hábitos: Ejercicio',
    icon: '🏃',
    reversed: false, // Higher = Protection
    mean: 3.01,
    sd: 0.98,
    items: [
      { id: 7, text: "Invirtió algo de su tiempo libre en deportes o actividades físicas, como jardinería, reparaciones en la casa, baile, tenis, golf, softbol, básquetbol, boliche, caminata, raquetbol, etc." },
      { id: 8, text: "Hizo ejercicio durante al menos de 20 a 30 minutos, tres veces a la semana para mejorar su tono muscular, fuerza o flexibilidad (p. ej., estiramiento, fisicoconstructivismo, calistenia, ejercicios isométricos, etc.)." },
      { id: 9, text: "Invirtió al menos de 20 a 30 minutos para realizar algún tipo de ejercicio físico intenso al menos tres veces por semana (p. ej., aeróbicos, trotar, nadar, caminar a paso vivo, etc.)." }
    ],
    responseType: 'frequency'
  },
  {
    id: 'descanso',
    name: 'Descanso/sueño',
    icon: '😴',
    reversed: false,
    mean: 2.85,
    sd: 0.85,
    items: [
      { id: 10, text: "Se motivó a sí mismo(a) mientras trabajaba o jugaba, aun cuando se sintiera cansado(a), fatigado(a) o exhausto(a)." },
      { id: 11, text: "Perdió una noche completa de sueño o gran parte de ésta debido al trabajo o a actividades recreativas." },
      { id: 12, text: "Durmió menos de lo que necesitaba porque se desveló o tuvo que levantarse demasiado temprano." },
      { id: 13, text: "Durmió menos de lo que necesitaba porque tuvo problemas para conciliar el sueño o durmió menos tiempo del usual." },
      { id: 14, text: "Dejó de hacer actividades frecuentes que le resultaban relajadoras y tranquilizantes (p. ej., pasatiempos, leer, ver televisión, escuchar radio, etc.)." }
    ],
    invertedItems: [11, 12, 13],
    responseType: 'frequency'
  },
  {
    id: 'alimentacion',
    name: 'Alimentación/nutrición',
    icon: '🍏',
    reversed: false,
    mean: 2.90,
    sd: 0.75,
    items: [
      { id: 22, text: "No tomó un desayuno adecuado o nutritivo al principio de cada día." },
      { id: 23, text: "A diario comió una variedad balanceada de alimentos nutritivos de los principales grupos en cada una de sus comidas principales (p. ej., frutas, vegetales, pescado, carnes, pollo, productos lácteos y granos como arroz, pan, cereales)." },
      { id: 24, text: "Estuvo al tanto o restringió su consumo diario de grasas saturadas, colesterol, sodio, azúcar y calorías totales." },
      { id: 25, text: "Comió comida rápida o chatarra (p. ej., pastelillos, dulces, papas fritas) en lugar de una comida completa." },
      { id: 26, text: "No tomó una comida importante que usted acostumbra tener durante el día." }
    ],
    invertedItems: [22, 25, 26],
    responseType: 'frequency'
  },
  {
    id: 'prevencion',
    name: 'Prevención',
    icon: '🛡️',
    reversed: false,
    mean: 3.20,
    sd: 0.90,
    items: [
      { id: 15, text: "Mantuvo contacto físico cercano o íntimo con alguien que tenía un padecimiento, infección o enfermedad (p. ej., besos, compartió comida, ocuparon el mismo auto u oficina, usó los mismos cubiertos o el mismo vaso, etc.)." },
      { id: 16, text: "Continuó con su trabajo u otras actividades, aun cuando experimentó el síntoma de alguna enfermedad (p. ej., fiebre, nariz constipada, estornudos, calosfríos, etc.)." },
      { id: 17, text: "No tuvo tiempo para orinar o evacuar de manera regular diariamente." },
      { id: 18, text: "Practicó sexo seguro (p. ej., tomó las precauciones necesarias como limitar el número de sus compañeros sexuales o utilizar condones para minimizar el riesgo de contraer o esparcir enfermedades de transmisión sexual)." },
      { id: 19, text: "No pudo tomar las medicinas que le recetó el doctor o los complementos que no necesitan receta (p. ej., vitaminas o minerales), los cuales suele consumir." },
      { id: 20, text: "No pudo mantener sus hábitos de salud preventiva (p. ej., evitó revisiones médicas, descuidó la higiene bucal, no se hizo su autoexamen mensual de mama, ignoró los niveles elevados de colesterol y presión arterial)." },
      { id: 21, text: "Ingerió una o dos tabletas de aspirina, no sustitutos como el acetominofén (p. ej., Tylenol) o ibuprofeno (p. ej., Advil, Nuprin, Mediprin), tres o cuatro veces a la semana." },
      { id: 27, text: "Tomó medicinas o alimentos a los que es muy sensible o alérgico, lo que le produjo malestar estomacal u otros efectos colaterales negativos (p. ej., mareo, náuseas, jaqueca)." },
      { id: 28, text: "Tomó dos o más tazas de bebidas cafeinizadas en 24 horas (p. ej., café, té, cocoa, bebidas sin alcohol) o comió a diario comida con mucha cafeína (p. ej., chocolate)." }
    ],
    invertedItems: [16, 17, 19, 20, 21, 27, 28],
    responseType: 'frequency'
  },
  {
    id: 'arc',
    name: 'Conglomerado ARC',
    icon: '🚬',
    reversed: true,   // T alto = más consumo = riesgo (correcto)
    mean: 1.45,
    sd: 0.55,
    items: [
      { id: 29, text: "Consumió más de dos copas de alcohol en 24 horas (p. ej., vino, cerveza, whisky, cóctel)." },
      { id: 30, text: "Consumió drogas con motivos sociales, recreativos o no médicos (p. ej., cocaína, mariguana, estimulantes, depresores)." },
      { id: 31, text: "Consumo de cigarrillos (Ninguno -> Más de tres cajetillas)." }
    ],
    // Los ítems ARC NO se invierten: valor alto en la respuesta = mayor consumo = mayor riesgo.
    // La hoja de calificación del manual ya los presenta en dirección directa (sin (R)).
    responseType: 'frequency'
  },
  {
    id: 'apoyo_social',
    name: 'Red de Apoyo Social',
    icon: '🤝',
    reversed: false,
    mean: 4.20,
    sd: 0.95,
    items: [
      { id: 32, text: "Jefe inmediato o supervisor (Frecuencia)" },
      { id: 33, text: "Otras personas en el trabajo (Frecuencia)" },
      { id: 34, text: "Cónyuge, novio(a) o persona significativa (Frecuencia)" },
      { id: 35, text: "Miembros de la familia o parientes (Frecuencia)" },
      { id: 36, text: "Amigos (Frecuencia)" },
      { id: 37, text: "Jefe inmediato o supervisor (Disponibilidad)" },
      { id: 38, text: "Otras personas en el trabajo (Disponibilidad)" },
      { id: 39, text: "Cónyuge, novio(a) o persona significativa (Disponibilidad)" },
      { id: 40, text: "Miembros de la familia o parientes (Disponibilidad)" },
      { id: 41, text: "Amigos (Disponibilidad)" },
      { id: 42, text: "Jefe inmediato o supervisor (Satisfacción)" },
      { id: 43, text: "Otras personas en el trabajo (Satisfacción)" },
      { id: 44, text: "Cónyuge, novio(a) o persona significativa (Satisfacción)" },
      { id: 45, text: "Miembros de la familia o parientes (Satisfacción)" },
      { id: 46, text: "Amigos (Satisfacción)" }
    ],
    responseType: 'social'
  },
  {
    id: 'tipo_a',
    name: 'Conducta Tipo A',
    icon: '🔥',
    reversed: true,
    mean: 2.69,
    sd: 0.66,
    items: [
      { id: 47, text: "Me siento apurado(a) y presionado(a) por el tiempo (p. ej., sin el tiempo suficiente para hacer todo en el trabajo o las cosas de la casa)." },
      { id: 48, text: "Mis actividades y mi horario me hacen estar tan activo(a) y ocupado(a) como es posible llevándome al límite de mi energía y capacidad." },
      { id: 49, text: "Cuando me siento molesto(a), incómodo(a) o enojado(a) ante el trabajo y el estrés, tiendo a expresar lo que siento y lo que pienso a los demás." },
      { id: 50, text: "Tiendo a ser brusco(a) y competitivo(a) tanto en el trabajo como en el juego." },
      { id: 51, text: "Cuando estoy formado(a) en una fila, suelo preguntarme por qué los demás son tan incompetentes (p. ej., empleados, cajeros, aquellos que están al principio en la fila, etc.)." },
      { id: 52, text: "Tengo una gran necesidad de superarme y ser el(la) mejor en cualquier cosa en la que participo." },
      { id: 53, text: "Tiendo a sentirme molesto(a) e impaciente cuando tengo que esperar por cualquier cosa (p. ej., el tráfico, las filas al hacer las compras, el servicio lento, los retrasos en las citas, etc.)." },
      { id: 54, text: "Tiendo a comer, caminar, hablar y hacer la mayoría de las cosas de manera rápida." },
      { id: 55, text: "Me parece fácil decirle a los demás en el trabajo o en la casa cuando me siento frustrado(a), molesto(a) o enojado(a) con ellos." },
      { id: 56, text: "Tanto en el trabajo como en la casa tiendo a verificar lo que mis compañeros o familiares hacen para asegurarme de que todo esté bien hecho." }
    ],
    responseType: 'frequencyPart4'
  },
  {
    id: 'fuerza_cognitiva',
    name: 'Fuerza cognitiva',
    icon: '🧠',
    reversed: false,  // Manual p.18: T ≥ 60 = compromiso, control, resiliencia = RECURSO PROTECTOR
    mean: 3.24,
    sd: 0.61,
    items: [
      { id: 57, text: "Mi participación en actividades fuera del trabajo y en pasatiempos me hace sentir que tengo un significado y un propósito." },
      { id: 58, text: "Mediante la participación en asuntos políticos y sociales, la gente puede influir sobre la política y eventos mundiales." },
      { id: 59, text: "Siempre puedo apoyarme y auxiliarme de mi familia y amigos cuando todo lo demás se ve sombrío." },
      { id: 60, text: "Prefiero hacer cosas arriesgadas, excitantes y audaces más que apegarme a la misma rutina y estilo de vida cómodos." },
      { id: 61, text: "Ser exitoso es producto del trabajo arduo; la suerte tiene poco o nada que ver." },
      { id: 62, text: "Hay relativamente pocas áreas de mí mismo(a) en las que me siento inseguro(a), demasiado tímido(a) o falto(a) de confianza." },
      { id: 63, text: "En general tiendo a ser un tanto crítico(a), pesimista y cínico(a) acerca de la mayor parte de las cosas en mi trabajo y en mi vida." },
      { id: 64, text: "En mis circunstancias actuales, se necesitaría muy poco para hacerme dejar la institución o empresa en la que trabajo." },
      { id: 65, text: "No me siento satisfecho(a) con mi actual participación en las actividades cotidianas y el bienestar de mi familia y amigos." },
      { id: 66, text: "En general, preferiría tener las cosas bien planeadas por anticipado más que enfrentarme a lo desconocido." },
      { id: 67, text: "La mayor parte de la vida se desperdicia en actividades sin sentido." },
      { id: 68, text: "Suelo sentirme inquieto(a), incómodo(a) o inseguro(a) cuando interactúo socialmente con otros." },
      { id: 69, text: "Rara vez digo o pienso que no soy lo bastante bueno(a) o capaz para lograr algo." },
      { id: 70, text: "Me siento comprometido(a) con mi empleo y las actividades laborales que estoy realizando en la actualidad." },
      { id: 71, text: "Tiendo a ver la mayoría de los cambios, desilusiones y retrasos en la vida y el trabajo como amenazantes, dañinos o estresantes, más que como un reto." },
      { id: 72, text: "Suelo explorar rutas nuevas y diferentes a los lugares a los que me traslado con frecuencia sólo por variar (p. ej., al trabajo o a la casa)." },
      { id: 73, text: "Los demás actuarán de acuerdo con sus propios intereses sin importar lo que yo intente decir o hacer para influirlos." },
      { id: 74, text: "Sé que puedo tener éxito en casi cualquier cosa si tengo la oportunidad de ver cómo otros hacen las cosas o me enseñan cómo hacerlo." },
      { id: 75, text: "Supongo que algunas cosas pueden salir mal de vez en cuando, pero no tengo ninguna duda de que soy capaz de afrontar de manera eficaz casi cualquier cosa que se me presente." },
      { id: 76, text: "La mayoría de las cosas en las que participo (p. ej., trabajo, comunidad, relaciones) no constituyen un reto ni son muy estimulantes ni recompensantes." },
      { id: 77, text: "Es probable que me sienta frustrado(a) y molesto(a) si mis planes no resultan exactamente como yo esperaba o si las cosas no se pueden hacer de la forma que yo deseaba." },
      { id: 78, text: "Existe una relación directa entre cuánto trabajo y el éxito y el respeto que tendré." },
      { id: 79, text: "No siento que en los últimos tiempos haya logrado mucho que en realidad sea importante o significativo con respecto a mis objetivos de vida y al futuro." },
      { id: 80, text: "Suelo pensar que soy inadecuada(o), incompetente o menos importante que otros que conozco y con quienes trabajo." },
      { id: 81, text: "Muchas veces siento que tengo poco control e influencia sobre las cosas que me pasan." },
      { id: 82, text: "Si algo cambiara o saliera mal en mi vida en este momento, siento que no sería capaz de afrontarlo con eficiencia." },
      { id: 83, text: "Cuando hay algún cambio en el trabajo o en la casa, suelo pensar que va a suceder lo peor." },
      { id: 84, text: "Las cosas en el trabajo y en la casa son bastante predecibles hasta el momento y cualquier cambio sería demasiado difícil de manejar." },
      { id: 85, text: "En realidad no puedes confiar en demasiadas personas porque la mayoría de ellas está buscando cómo mejorar su bienestar y su felicidad a costa tuya." },
      { id: 86, text: "La mayoría de las cosas significativas proviene de definiciones internas, más que externas, de éxito, logro y satisfacción." }
    ],
    invertedItems: [57, 58, 59, 61, 62, 69, 70, 72, 74, 75, 78, 86],
    responseType: 'agreement'
  },
  {
    id: 'valoracion_positiva',
    name: 'Valoración positiva',
    icon: '✨',
    reversed: false,
    mean: 3.64,
    sd: 0.80,
    items: [
      { id: 87, text: "Concentro mis pensamientos en los aspectos más positivos del evento o situación (p. ej., lo que puedo aprender del evento o situación o las consecuencias positivas que puede tener)." },
      { id: 88, text: "Pienso en momentos, eventos y experiencias felices cuando enfrento problemas y frustraciones." },
      { id: 89, text: "Imagino que las cosas mejoran y me siento confiado(a) de que puedo manejarlas." },
      { id: 90, text: "Me concentro en lo que me molesta hasta que me siento más seguro(a) y cómodo(a) acerca del problema." },
      { id: 91, text: "Digo y pienso en cosas positivas para mí que me hacen sentir mejor en cuanto a la situación o evento estresante (p. ej., \"todo va a salir bien\")." }
    ],
    responseType: 'copingFreq'
  },
  {
    id: 'valoracion_negativa',
    name: 'Valoración negativa',
    icon: '📉',
    reversed: true,
    mean: 2.45,
    sd: 0.75,
    items: [
      { id: 92, text: "Me culpo, me critico y \"me pongo por los suelos\" por crearme o causarme de alguna manera mi problema." },
      { id: 93, text: "Me dedico a pensar sobre lo que debí o no haber hecho en una situación particular." },
      { id: 94, text: "Pienso y me concentro en lo peor que pudo suceder en una situación determinada." },
      { id: 95, text: "Saco el tema y lo hablo con otros de manera excesiva (\"machacando sobre lo mismo\")." },
      { id: 96, text: "Pienso en el problema constantemente, de día y de noche (no soy capaz de \"abandonarlo\" y dejar de ahondar en lo que me molesta)." }
    ],
    responseType: 'copingFreq'
  },
  {
    id: 'minimizacion',
    name: 'Minimización de la amenaza',
    icon: '🧘',
    reversed: false,
    mean: 2.95,
    sd: 0.85,
    items: [
      { id: 97, text: "Minimizo la importancia de lo que me molesta burlándome o bromeando sobre ello (es decir, uso el humor para poner el evento o la situación en perspectiva)." },
      { id: 98, text: "Evito pensar en ello cuando me viene a la mente (es decir, soy capaz de olvidarme y dejar de ahondar en lo que me molesta)." },
      { id: 99, text: "Me impulso a seguir adelante con mi vida y a canalizar mi energía en cosas más productivas para minimizar mi frustración e insatisfacción." },
      { id: 100, text: "Me digo cosas como \"deja de pensar en eso\" o \"no es momento para pensar en eso\", cuando me siento frustrado(a), irritado(a) o molesto(a)." },
      { id: 101, text: "Lo veo algo que ya sucedió y que se terminó (o sea, \"lo que pasó, pasó\")" }
    ],
    responseType: 'copingFreq'
  },
  {
    id: 'concentracion_problema',
    name: 'Concentración en el problema',
    icon: '🎯',
    reversed: false,
    mean: 3.40,
    sd: 0.78,
    items: [
      { id: 102, text: "Hablo con otros y les pido su opinión, un consejo, recomendaciones, ideas o sugerencias." },
      // Reactivo 103 NO se califica en ninguna escala (Manual Nowack, Cuadro 4, nota p.17)
      { id: 104, text: "Desarrollo un plan de acción y lo llevo a cabo para afrontar de manera más eficaz la situación en el futuro." },
      { id: 105, text: "Cambio la situación o modifico mi conducta para minimizar o aliviar mi frustración o insatisfacción." },
      { id: 106, text: "Recuerdo mis experiencias pasadas y me imagino la manera más conveniente de resolver el problema o mejorar la situación de forma productiva y eficaz." }
    ],
    // Reactivo 104 marcado (R) en el Manual (Cuadro 4, p.17)
    invertedItems: [104],
    responseType: 'copingFreq'
  },
  {
    id: 'bienestar',
    name: 'Bienestar psicológico',
    icon: '🌟',
    reversed: false,
    mean: 3.55,
    sd: 0.82,
    items: [
      { id: 107, text: "Sentirse feliz y satisfecho(a) con su vida social." },
      { id: 108, text: "Sentirse estimulado(a) y motivado(a) por su trabajo y su vida." },
      { id: 109, text: "Sentirse capaz de relajarse y experimentar bienestar fácilmente." },
      { id: 110, text: "Sentirse mental y físicamente calmado(a), relajado(a) y libre de tensión." },
      { id: 111, text: "Despertarse anticipando un día interesante y emocionante." },
      { id: 112, text: "Sentirse amado(a), querido(a) y apoyado(a) por las personas cercanas a usted." },
      { id: 113, text: "Disfrutar de manera genuina las cosas en las que participa." },
      { id: 114, text: "Sentir que su futuro es esperanzador y promisorio." },
      { id: 115, text: "Sentirse confiado(a), optimista y seguro(a) de sí mismo(a)." },
      { id: 116, text: "Sentirse a gusto con su vida." },
      { id: 117, text: "Sentirse comprometido(a) con sus actividades cotidianas y sus relaciones actuales." },
      { id: 118, text: "Sentirse satisfecho(a) con sus logros personales y profesionales." }
    ],
    responseType: 'frequency'
  },
  {
    id: 'sesgo',
    name: 'Deseabilidad Social',
    icon: '📊',
    reversed: false,
    isControl: true,
    mean: 1.35,
    sd: 0.30,
    items: [
      { id: 119, text: "Nunca en mi vida he estado enfermo(a) ni un día." },
      { id: 120, text: "He estado deprimido(a) al menos una vez en mi vida." },
      { id: 121, text: "Nunca he dicho algo malo acerca de otra persona." },
      { id: 122, text: "Nunca en mi vida he mentido." },
      { id: 123, text: "Siempre he tenido malos pensamientos sobre otras personas." }
    ],
    invertedItems: [120, 123],
    responseType: 'validity'
  }
];

const RESPONSE_OPTIONS = {
  stress: [
    { value: 1, label: 'Nunca' },
    { value: 2, label: 'Rara vez' },
    { value: 3, label: 'Algunas veces' },
    { value: 4, label: 'A menudo' },
    { value: 5, label: 'Siempre' }
  ],
  frequency: [
    { value: 1, label: 'Nunca' },
    { value: 2, label: 'Rara vez' },
    { value: 3, label: 'Algunas veces' },
    { value: 4, label: 'A menudo' },
    { value: 5, label: 'Siempre' }
  ],
  social: [
    { value: 1, label: 'Nunca' },
    { value: 2, label: 'Rara vez' },
    { value: 3, label: 'Algunas veces' },
    { value: 4, label: 'A menudo' },
    { value: 5, label: 'Siempre' },
    { value: 6, label: 'No Aplicable' }
  ],
  frequencyPart4: [
    { value: 1, label: 'Nunca' },
    { value: 2, label: 'Muy pocas veces' },
    { value: 3, label: 'A menudo' },
    { value: 4, label: 'La mayor parte del tiempo' },
    { value: 5, label: 'Siempre' }
  ],
  agreement: [
    { value: 1, label: 'Completamente de acuerdo' },
    { value: 2, label: 'De acuerdo' },
    { value: 3, label: 'Ni de acuerdo ni en desacuerdo' },
    { value: 4, label: 'En desacuerdo' },
    { value: 5, label: 'Completamente en desacuerdo' }
  ],
  copingFreq: [
    { value: 1, label: 'Nunca' },
    { value: 2, label: 'Rara vez' },
    { value: 3, label: 'Algunas veces' },
    { value: 4, label: 'A menudo' },
    { value: 5, label: 'Siempre' }
  ],
  validity: [
    { value: 1, label: 'Verdadero (V)' },
    { value: 2, label: 'Falso (F)' }
  ]
};

// Conversión Natural -> T basada en parámetros de validación
function calculateTScore(rawScore, numItems, scaleId) {
  const scale = SCALES.find(s => s.id === scaleId);
  if (!scale || !scale.mean || !scale.sd) return 50;

  const avg = rawScore / numItems;
  const zScore = (avg - scale.mean) / scale.sd;
  const tScore = Math.round(50 + (10 * zScore));

  return Math.max(20, Math.min(80, tScore));
}

function tScoreToPercentile(tScore) {
  const zScore = (tScore - 50) / 10;
  const t = 1 / (1 + 0.2316419 * Math.abs(zScore));
  const d = 0.3989422804014327;
  const p = d * Math.exp(-zScore * zScore / 2) *
    (t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.8212560 + t * 1.3302744)))));

  let percentile;
  if (zScore > 0) {
    percentile = (1 - p) * 100;
  } else {
    percentile = p * 100;
  }

  return Math.round(Math.max(1, Math.min(99, percentile)));
}

function getCategory(tScore) {
  if (tScore >= 70) return { label: 'Riesgo Extremo / Fortaleza Superior', color: '#ec4899', level: 7, type: 'extreme' };
  if (tScore >= 60) return { label: 'Alto', color: '#ef4444', level: 6, type: 'high' };
  if (tScore >= 56) return { label: 'Promedio Alto', color: '#f97316', level: 5, type: 'above_avg' };
  if (tScore >= 45) return { label: 'Promedio', color: '#22c55e', level: 4, type: 'avg' };
  if (tScore >= 40) return { label: 'Promedio Bajo', color: '#eab308', level: 3, type: 'below_avg' };
  if (tScore >= 30) return { label: 'Bajo', color: '#3b82f6', level: 2, type: 'low' };
  return { label: 'Extremadamente Bajo', color: '#8b5cf6', level: 1, type: 'very_low' };
}

function getRiskInterpretation(scaleId, tScore, category) {
  const scale = SCALES.find(s => s.id === scaleId);
  const isReversed = scale ? scale.reversed : false;

  if (isReversed) {
    if (tScore >= 57) return { type: 'risk', label: 'Alerta de Riesgo', icon: '⚠️', description: 'Nivel elevado indica riesgo potencial.' };
    if (tScore <= 43) return { type: 'protection', label: 'Recurso de Protección', icon: '✅', description: 'Nivel bajo indica factor protector.' };
    return { type: 'neutral', label: 'Nivel Promedio', icon: '➖', description: 'Dentro del rango esperado.' };
  } else {
    if (tScore >= 57) return { type: 'protection', label: 'Recurso de Protección', icon: '✅', description: 'Nivel elevado indica factor protector.' };
    if (tScore <= 43) return { type: 'risk', label: 'Alerta de Riesgo', icon: '⚠️', description: 'Nivel bajo indica riesgo potencial.' };
    return { type: 'neutral', label: 'Nivel Promedio', icon: '➖', description: 'Dentro del rango esperado.' };
  }
}

// Pares INR según Manual Nowack, Cuadro 3 (p. 15)
// Par [a, b] donde diff > 1 cuenta como inconsistencia.
// El par [82, 84] requiere inversión previa de 82 antes de comparar
// porque 82 está redactado en dirección opuesta a 84.
const INCONSISTENCY_PAIRS = [
  [34,  44],   // Apoyo cónyuge (frecuencia) vs satisfacción cónyuge
  [109, 110],  // Relajarse fácilmente vs calma
  [32,  42],   // Apoyo jefe (frecuencia) vs satisfacción jefe
  [116, 118],  // Satisfacción con vida vs satisfacción logros
  [82,  84],   // Incapacidad de afrontamiento vs conservar status quo (82 invertida antes de comparar)
  [114, 115],  // Futuro promisorio vs confianza en sí mismo
  [40,  45],   // Busca apoyo familia vs satisfacción apoyo familia
  [36,  41],   // Apoyo amigos (frecuencia) vs busca apoyo amigos
  [111, 113],  // Sentido de anticipación vs disfrute genuino
  [37,  38]    // Busca apoyo jefe vs busca apoyo compañeros trabajo
];

function calculateINR(responses) {
  let inconsistencyCount = 0;

  INCONSISTENCY_PAIRS.forEach(pair => {
    const val1 = responses[pair[0]];
    const val2 = responses[pair[1]];

    if (val1 !== undefined && val2 !== undefined) {
      let diff;
      // Par [82, 84]: el reactivo 82 está redactado en dirección inversa a 84.
      // El manual indica que deben compararse en la misma dirección,
      // por lo que se invierte el valor de 82 antes de calcular la diferencia.
      if (pair[0] === 82 && pair[1] === 84) {
        const invertedVal1 = 6 - val1;
        diff = Math.abs(invertedVal1 - val2);
      } else {
        diff = Math.abs(val1 - val2);
      }

      if (diff > 1) inconsistencyCount++;
    }
  });

  // Manual p.14: ≥3 pares inconsistentes = 68% prob. de respuesta no basada en contenido
  // ≥4 pares inconsistentes = 98% prob. de respuesta no consistente
  const isValid = inconsistencyCount <= 2;
  return {
    count: inconsistencyCount,
    total: 10,
    isValid: isValid,
    message: isValid
      ? 'Las respuestas son consistentes. La prueba se considera válida y confiable.'
      : inconsistencyCount === 3
        ? 'Se detectaron 3 pares inconsistentes (68% de probabilidad de respuesta no basada en contenido). Interpretar con precaución.'
        : `Se detectaron ${inconsistencyCount} pares inconsistentes (98% de probabilidad de respuesta no consistente). Se recomienda reaplicar la prueba.`
  };
}

function getTotalItems() {
  return SCALES.reduce((total, scale) => total + scale.items.length, 0);
}
