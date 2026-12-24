type Fix = [string | RegExp, string]

export const SLUG_FIXES: Record<string, string> = {
  'llavero': 'llavero-metacrilato',
  'pack': 'libro-de-firmas-y-percha',
}

export const CUSTOMIZATION_HINTS: Record<string, string> = {
  'cartel-bienvenida': 'Nombre del niño o niña y fecha de la comunión. Para la ilustración, cuéntanos su traje, peinado y aficiones (el fútbol, su mascota…), y el fondo que prefieres: vichí, liso o temático. Ej.: Pablo · 26 de abril de 2027',
  'cartel-decorativo-cuadro': 'Nombre y fecha de la comunión. Para que la ilustración se le parezca, cuéntanos su traje, peinado y lo que más le gusta. Ej.: Gonzalo · 31 de mayo de 2027',
  'cartel-de-bienvenida-comunion-madera': 'Nombre del protagonista, evento y fecha. Ej.: Gonzalo · Bienvenidos a mi Primera Comunión · 31-05-27',
  'cartel-carteleria-metacrilato': 'La frase del cartel y, si quieres, vuestra inicial. Dinos también si lo prefieres translúcido o negro. Ej.: Lo más lejos a tu lado · R',
  'puerta-del-ratoncito-perez': 'El nombre de tu peque tal como quieres que aparezca en el cartel. Ej.: Martina',
  'llavero': 'Color de las letras del llavero, color del pompón y los datos de la tarjeta que lo acompaña (nombre del protagonista, evento y fecha). Ej.: letras rosas · pompón rosa · Paula, Mi Primera Comunión, 7 de junio de 2027',
  'cono-de-arroz': 'Vuestra inicial o vuestros nombres y la fecha de la boda, o una frase. Ej.: R · 12/10/2027',
  'palillos-personalizados': 'El texto que quieres grabar en cada palillo. Ej.: José Joaquín · Hellín Ciudad del Tambor',
  'tarjeta-agradecimiento': 'Nombre del protagonista y fecha del evento. Si quieres otra frase de agradecimiento o un dibujo concreto, cuéntanoslo. Ej.: Álvaro · Mi Primera Comunión · 10/05/2027',
  'cajita-de-cumpleanos': 'Nombre del cumpleañero, años que cumple y temática. Ej.: Leo · 1 año · BB Jefazo',
  'pack': 'Nombre del niño o niña y fecha de la comunión, modelo de percha (blanca con el nombre en madera natural, o natural con el nombre en blanco) y la tela que te gusta. Ej.: Paula · 16 de mayo de 2027 · percha blanca · tela de flores azules',
  'bastidor-porta-alianzas': 'Nombres de los novios, fecha de la boda y color de las flores. Ej.: Carolina y Enrique · 14/11/2027 · flores en azul, lila y blanco',
  'untitled-entry-2026-02-22-at-07-20-51': 'Nombre, fecha de la comunión y colores del lazo y de las flores. Ej.: Paula · 16 de mayo de 2027 · lazo de tela de flores y flores azules',
  'cuadro-marco-de-camara': 'Si quieres cambiar las frases grabadas o añadir un nombre o una fecha, escríbelo aquí. Si lo quieres como en la foto, escribe «Como en la foto».',
  'cuadro-frase': 'La frase que quieres grabar en el marco; también puedes añadir nombres o una fecha. Ej.: Eres mi mejor aventura',
  'pack-de-padrino': 'El nombre del ahijado o ahijada para el llavero, que pondrá «Padrino de» y ese nombre. Ej.: Cayetana',
  'pack-madrina': 'El nombre del ahijado o ahijada para el llavero, que pondrá «Madrina de» y ese nombre. Ej.: Héctor',
  'madrina': 'Cómo llamas a la futura madrina: irá arriba en la placa, detrás de «Querida». Ej.: tata',
  'joyero-polipiel': 'Todo el texto del envoltorio: título (Tía, Abuela, un nombre…), frase y evento con fecha. Si quieres, también la inicial y el nombre en la tapa. Ej.: Tía · Una tía es una segunda mamá disfrazada de amiga · Mi Primera Comunión, 8 de junio de 2027',
  'percha-de-primera-comunion-de-tricortin': 'Nombre (va hecho en tricortín), color del lazo, percha de madera natural o lacada en blanco, y fecha de la comunión. Ej.: Ainhoa · lazo rosa empolvado · blanca · 4 de mayo de 2027',
  'porta-alianzas-cajita-de-arras': 'Nombres de los novios y fecha de la boda, texto de la caja de arras (vuestros nombres o «Sí, quiero») y color de las flores. Ej.: Andrés y Alicia · 15/11/2027 · Sí, quiero · flores azules',
  'percha-de-primera-comunion': 'Nombre, fecha de la comunión y percha blanca o de color madera. Si ya sabes el color del lazo, añádelo. Ej.: Fran · 18 de abril de 2027 · color madera · lazo beige',
  'libro-de-firmas': 'Nombre del niño o niña, fecha de la comunión, tono de madera y la tela que te gusta. Ej.: Paula · 16 de mayo de 2027 · madera natural · tela de flores azules',
}

const TITLE_FIXES: Record<string, string> = {
  'puzle-padrino': 'Puzle de padrino',
  'puzzle-madrina': 'Puzle de madrina',
  'cartel-bienvenida': 'Cartel de bienvenida',
  'cartel-decorativo-cuadro': 'Cuadro decorativo de comunión',
  'cartel-de-bienvenida-comunion-madera': 'Cartel de bienvenida de madera para comunión',
  'cartel-carteleria-metacrilato': 'Cartel de metacrilato',
  'manualidad-de-san-valentin-gnomos': 'Manualidad de gnomos de San Valentín',
  'llavero': 'Llavero de metacrilato',
  'tarjeta-agradecimiento': 'Tarjeta de agradecimiento',
  'cajita-de-cumpleanos': 'Cajita de cumpleaños',
  'pack': 'Pack de libro de firmas y percha',
  'bastidor-porta-alianzas': 'Portalianzas en bastidor',
  'untitled-entry-2026-02-22-at-07-20-51': 'Marca de silla para comunión',
  'cuadro-marco-de-camara': 'Marco de fotos en forma de cámara',
  'cuadro-frase': 'Cuadro con frase',
  'pack-de-padrino': 'Pack de padrino',
  'pack-madrina': 'Pack de madrina',
  'tote-bag-hellinera': 'Tote bag hellinera',
  'joyero-polipiel': 'Joyero de polipiel',
  'camisetas-hellin': 'Camisetas de Hellín',
  'percha-de-primera-comunion-de-tricortin': 'Percha de Primera Comunión de tricortín',
  'porta-alianzas-cajita-de-arras': 'Portalianzas + cajita de arras',
  'libro-de-firmas': 'Libro de firmas',
}

const NAME_FIXES: Record<string, string> = {
  'Regalos Especiales': 'Regalos especiales',
}

const DESCRIPTION_FIXES: Record<string, Fix[]> = {
  'puzle-padrino': [['Puzzle para pedirle que sea el Padrino', 'puzle para pedirle que sea el padrino'], [/^<p>Aquí tienes las opciones.*?<\/p>Opción 1:[^<]*/g, ''], ['<p>Título: ', '<p>']],
  'cartel-bienvenida': [['vichi', 'vichí']],
  'puerta-del-ratoncito-perez': [['Cajita porta-dientes', 'Cajita portadientes'], ['tonos pasteles', 'tonos pastel'], ['cuadros vichy', 'cuadros vichí']],
  'manualidad-de-san-valentin-gnomos': [['2 Figuras de gnomos', '2 figuras de gnomos'], ['2 Pinceles de precisión', '2 pinceles de precisión'], ['Set de 6 botes de pintura acrílica (colores: negro, rojo, rosa, blanco, verde y cola).', 'Set de 6 botes: pintura acrílica (negro, rojo, rosa, blanco y verde) y cola.']],
  'llavero': [
    ['es el detalle ideal para hacer de marca sitios y detalle .', 'es ideal como marcasitios y como detalle para los invitados.'],
    ['para proteger el vinilo y la dureza del material', 'para proteger el vinilo y dar más dureza al material'],
    ['ponpom', 'pompón'],
    ['tópicos blancos', 'topitos blancos'],
    ['recuerdo practico', 'recuerdo práctico'],
  ],
  'cono-de-arroz': [['con mino y', 'con mimo y'], ['combinan, sencillez', 'combinan sencillez']],
  'palillos-personalizados': [['para darle un toque', 'para darles un toque'], ['acabado. para darle', 'acabado, para darle']],
  'puzzle-madrina': [['"¿Quieres ser mi Madrina?"', '"¿Quieres ser mi madrina?"'], ['Puzzle de Madera para Pedidas Especiales', 'puzle de madera para pedidas especiales']],
  'cartel-decorativo-cuadro': [
    ['elementos que le definen', 'elementos que lo definen'],
    ['al máximo al protagonista </p>', 'al máximo al protagonista.</p>'],
    ['Cuadro de Comunión Personalizado – Un Recuerdo Único de su Gran Día', 'Cuadro de comunión personalizado: un recuerdo único de su gran día'],
    ['Ilustración Exclusiva:', 'Ilustración exclusiva:'],
    ['Diseño Personalizado:', 'Diseño personalizado:'],
    ['Elegancia Minimalista:', 'Elegancia minimalista:'],
    ['Protagonista del Rincón de Bienvenida:', 'Protagonista del rincón de bienvenida:'],
    ['Hecho con Amor:', 'Hecho con amor:'],
  ],
  'cartel-de-bienvenida-comunion-madera': [
    ['Cartel de Madera Personalizado para Grandes Momentos', 'Cartel de madera personalizado para grandes momentos'],
    ['Acabado Artesanal:', 'Acabado artesanal:'],
    ['Personalización Total:', 'Personalización total:'],
    ['Versatilidad de Estilo:', 'Versatilidad de estilo:'],
  ],
  'cartel-carteleria-metacrilato': [['diseño traslúcido', 'diseño translúcido'], ['Personalizado desde 0', 'Personalizado desde cero'], ['escríbenos vuestra idea y nosotros lo plasmamos', 'escríbenos tu idea y nosotros la plasmamos'], ['Candy Bar', 'candy bar']],
  'tarjeta-agradecimiento': [['<p>Tarjeta de Agradecimiento con Piruleta</p>', '<p>Tarjeta de agradecimiento con piruleta</p>'], ['Incluye piruleta integrada en el diseño convirtiéndola en un bonito encuentro y delicioso', 'Incluye una piruleta integrada en el diseño, lo que la convierte en un detalle bonito y delicioso']],
  'cajita-de-cumpleanos': [['-Huesito , con envoltorio', '- Huesito con envoltorio'], ['Cajita Personalizada Cumpleaños BB Jefazo', 'Cajita personalizada de cumpleaños BB Jefazo'], ['La temática , es personalizada a gustos del cumpleañero', 'La temática se personaliza al gusto del cumpleañero']],
  'pack': [
    ['todo sus accesorios', 'todos sus accesorios'],
    ['Percha a juego, a juego con los elementos anteriormente nombrados .', 'Percha a juego con los elementos anteriores:'],
    ['_Telas y maderas personalizables_', 'Telas y maderas personalizables.'],
  ],
  'bastidor-porta-alianzas': [['los nombres y fecha en relieve', 'los nombres y la fecha en relieve']],
  'untitled-entry-2026-02-22-at-07-20-51': [['incluye el nombre en relieve y grabada a laser', 'incluye el nombre en relieve y está grabada a láser'], ['cuidado al mínimo detalle', 'cuidado hasta el último detalle']],
  'cuadro-marco-de-camara': [
    ['grabado con la frase', 'grabado con las frases'],
    ['Este Origiinal marco', 'Este origiinal marco'],
    ['" Te quiero "  y " Tu sonrisa es mi foto favorita" ,', '"Te quiero" y "Tu sonrisa es mi foto favorita",'],
    ['decir " Te quiero " de', 'decir "Te quiero" de'],
  ],
  'cuadro-frase': [
    ['una hecha especial', 'una fecha especial'],
    ['que emocionar a primera vista', 'que emociona a primera vista'],
    ['lo convierte e un regalo', 'lo convierten en un regalo'],
  ],
  'pack-de-padrino': [
    ['caja regalo', 'caja de regalo'],
    ['es una de ella.', 'es una de ellas.'],
    ['" Padrino "', '"Padrino"'],
    ['está listo para', 'está lista para'],
    ['su " Si " sea', 'su "sí" sea'],
  ],
  'pack-madrina': [['Además viene presentada', 'Además, viene presentada'], ['" Madrina "', '"Madrina"']],
  'tote-bag-hellinera': [['<p>Tote Bag Hellinera</p>', '<p>Tote bag hellinera</p>'], ['gastronomía y tradición y alegría', 'gastronomía, tradición y alegría']],
  'mochila-de-hellin': [['<p>Mochila Hellinera</p>', '<p>Mochila hellinera</p>']],
  'madrina': [['<p>¿ Quieres ser mi Madrina ? </p>', '<p>¿Quieres ser mi madrina?</p>'], 
    ['Delicada placa personalizada es', 'Esta delicada placa personalizada es'],
    ['de tu bebe.', 'de tu bebé.'],
    ['sorprender , emocional y', 'sorprender, emocionar y'],
  ],
  'joyero-polipiel': [['<p>Detalles Especiales</p>', '<p>Detalles especiales</p>'], ['se entrega .... también', 'se entrega... también']],
  'percha-de-primera-comunion-de-tricortin': [['<p>Percha de Tricortín</p>', '<p>Percha de tricortín</p>'], 
    ['en un pieza única', 'en una pieza única'],
    ['Completando la inscripción personalizada a ambos lados de la pecha.', 'Se completa con la inscripción personalizada a ambos lados de la percha.'],
    ['y perfecto como para conservar', 'y perfecta para conservar'],
  ],
  'porta-alianzas-cajita-de-arras': [
    ['el nombre o la palabra', 'el nombre o las palabras'],['Set Porta alianzas + Caja de Arras Personalizado', 'Set portalianzas + caja de arras personalizado'], ['<p>Porta alianzas</p>', '<p>Portalianzas</p>'], ['<p>Caja de Arras</p>', '<p>Caja de arras</p>'], 
    ['línea elegante armoniosa', 'línea elegante y armoniosa'],
    ['¨ Si Quiero¨ , en relieva', '"Sí, quiero", en relieve'],
  ],
  'percha-de-primera-comunion': [['entre ambas aparte elegimos', 'entre ambas partes elegimos']],
  'libro-de-firmas': [['en al tela', 'en la tela'], ['Bolígrafo, incluye la inicial de nombre del niño', 'Bolígrafo con la inicial del nombre del niño o niña'], ['el nombre grabado.', 'el nombre grabados.'], ['- Elegir entre dos tonos', '- A elegir entre dos tonos']],
}

const SPELLING: Fix[] = [
  [/\bHellin\b/g, 'Hellín'],
  [/\b([Pp])uzzle\b/g, '$1uzle'],
  [/\blaser\b/g, 'láser'],
]

const TIDY_HTML: Fix[] = [
  [/<p>\s*<\/p>/g, ''],
  [/ {2,}/g, ' '],
  [/<(p|li)> +/g, '<$1>'],
  [/ +<\/(p|li)>/g, '</$1>'],
  [/ +([,.:;?!)])/g, '$1'],
  [/([¿¡(]) +/g, '$1'],
  [/,(?=[^\s\d<])/g, ', '],
  [/<p>-(?=\S)/g, '<p>- '],
  [/([^.!?:…])<\/p><\/li>/g, '$1.</p></li>'],
  [/(<p>- [^<]*[^.!?:…])<\/p>/g, '$1.</p>'],
]

const apply = (text: string, fixes: Fix[]) => fixes.reduce((t, [pattern, replacement]) => t.replaceAll(pattern, replacement), text)

export function fixName(text: string): string {
  const tidy = text.trim().replace(/\s+/g, ' ')
  return apply(NAME_FIXES[tidy] ?? tidy, SPELLING)
}

export function fixTitle(slug: string, title: string): string {
  return fixName(TITLE_FIXES[slug] ?? title)
}

export function fixDescription(slug: string, html: string): string {
  return apply(apply(apply(html, DESCRIPTION_FIXES[slug] ?? []), SPELLING), TIDY_HTML)
}
