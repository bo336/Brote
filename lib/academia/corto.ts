/**
 * Menos lectura: de un párrafo, la frase que alcanza para contestar.
 *
 * El currículum está escrito con la idea en la primera frase y el detalle
 * después. La pantalla muestra esa frase y deja el resto detrás de "Saber
 * más". No se reescribe ni se inventa nada: es un recorte, y el texto completo
 * sigue a un toque.
 */

/** Corta en frases sin romper números (26.331), siglas (EE. UU.) ni "etc.". */
export function frases(texto: string): string[] {
  return texto
    .replace(/\s+/g, ' ')
    .trim()
    .split(/(?<=[.!?…]["»)]?)(?<!\b[A-ZÁÉÍÓÚ]{1,2}\.)(?<!\b(?:etc|aprox|Sr|Sra|Dr|Dra|art|vs)\.)\s+(?=[A-ZÁÉÍÓÚÑ¿¡"«0-9])/u)
    .filter(Boolean);
}

/** Saca lo que va entre paréntesis: en una frase corta, estorba. */
function sinAclaraciones(f: string): string {
  return f
    .replace(/\s*\([^()]*\)/g, '')
    .replace(/\s+([.,;:])/g, '$1')
    .trim();
}

const LARGO = 180;

/** Una frase, o dos si la primera es muy corta. */
export function corto(texto: string): string {
  const [a, b] = frases(texto);
  if (!a) return '';
  const uno = a.length > LARGO ? sinAclaraciones(a) : a;
  if (uno.length < 70 && b && uno.length + b.length < LARGO) return `${uno} ${b}`;
  return uno;
}

/** ¿Queda algo por leer que no se está mostrando? */
export function hayMas(texto: string): boolean {
  return corto(texto) !== texto.replace(/\s+/g, ' ').trim();
}

/** Lo que se muestra de una tarjeta: una idea, y una segunda sólo si es breve. */
export function ideas(cuerpo: string[]): string[] {
  const [a, b] = cuerpo;
  if (!a) return [];
  const uno = corto(a);
  const dos = b ? corto(b) : '';
  return dos && dos.length <= 120 && uno.length + dos.length <= 260 ? [uno, dos] : [uno];
}
