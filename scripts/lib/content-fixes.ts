type Fix = [string | RegExp, string]

export const SLUG_FIXES: Record<string, string> = {
  'llavero': 'llavero-metacrilato',
  'pack': 'libro-de-firmas-y-percha',
}

const TITLE_FIXES: Record<string, string> = {
  llavero: 'Llavero Metacrilato',
}

const DESCRIPTION_FIXES: Record<string, Fix[]> = {
  'puzle-padrino': [[/^<p>Aquí tienes las opciones.*?<\/p>Opción 1:[^<]*/g, ''], ['<p>Título: ', '<p>']],
  'cartel-bienvenida': [['vichi', 'vichí']],
  'puerta-del-ratoncito-perez': [['cuadros vichy', 'cuadros vichí']],
  'manualidad-de-san-valentin-gnomos': [['Set de 6 botes de pintura acrílica (colores: negro, rojo, rosa, blanco, verde y cola).', 'Set de 6 botes: pintura acrílica (negro, rojo, rosa, blanco y verde) y cola.']],
  'llavero': [
    ['para hacer de marca sitios y detalle .', 'para usar como marcasitios y como detalle.'],
    ['ponpom', 'pompón'],
    ['tópicos blancos', 'topitos blancos'],
    ['recuerdo practico', 'recuerdo práctico'],
  ],
  'cono-de-arroz': [['con mino y', 'con mimo y'], ['combinan, sencillez', 'combinan sencillez']],
  'palillos-personalizados': [['acabado. para darle', 'acabado, para darle']],
  'tarjeta-agradecimiento': [['en un bonito encuentro y delicioso', 'en un detalle bonito y delicioso']],
  'cajita-de-cumpleanos': [['La temática , es personalizada a gustos del cumpleañero', 'La temática se personaliza al gusto del cumpleañero']],
  'pack': [
    ['todo sus accesorios', 'todos sus accesorios'],
    ['Percha a juego, a juego con los elementos anteriormente nombrados .', 'Percha a juego con los elementos anteriores:'],
    ['_Telas y maderas personalizables_', 'Telas y maderas personalizables.'],
  ],
  'untitled-entry-2026-02-22-at-07-20-51': [['cuidado al mínimo detalle', 'cuidado hasta el último detalle']],
  'cuadro-marco-de-camara': [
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
    ['es una de ella.', 'es una de ellas.'],
    ['" Padrino "', '"Padrino"'],
    ['está listo para', 'está lista para'],
    ['su " Si " sea', 'su "sí" sea'],
  ],
  'pack-madrina': [['" Madrina "', '"Madrina"']],
  'tote-bag-hellinera': [['gastronomía y tradición y alegría', 'gastronomía, tradición y alegría']],
  'madrina': [
    ['Delicada placa personalizada es', 'Esta delicada placa personalizada es'],
    ['de tu bebe.', 'de tu bebé.'],
    ['sorprender , emocional y', 'sorprender, emocionar y'],
  ],
  'joyero-polipiel': [['se entrega .... también', 'se entrega... también']],
  'percha-de-primera-comunion-de-tricortin': [
    ['en un pieza única', 'en una pieza única'],
    ['Completando la inscripción personalizada a ambos lados de la pecha.', 'Se completa con la inscripción personalizada a ambos lados de la percha.'],
    ['y perfecto como para conservar', 'y perfecta para conservar'],
  ],
  'porta-alianzas-cajita-de-arras': [
    ['línea elegante armoniosa', 'línea elegante y armoniosa'],
    ['¨ Si Quiero¨ , en relieva', '"Sí, quiero", en relieve'],
  ],
  'percha-de-primera-comunion': [['entre ambas aparte elegimos', 'entre ambas partes elegimos']],
  'libro-de-firmas': [['en al tela', 'en la tela'], ['la inicial de nombre del niño', 'la inicial del nombre del niño']],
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
]

const apply = (text: string, fixes: Fix[]) => fixes.reduce((t, [pattern, replacement]) => t.replaceAll(pattern, replacement), text)

export function fixName(text: string): string {
  return apply(text.trim().replace(/\s+/g, ' '), SPELLING)
}

export function fixTitle(slug: string, title: string): string {
  return fixName(TITLE_FIXES[slug] ?? title)
}

export function fixDescription(slug: string, html: string): string {
  return apply(apply(apply(html, DESCRIPTION_FIXES[slug] ?? []), SPELLING), TIDY_HTML)
}
