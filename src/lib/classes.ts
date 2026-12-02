/** Junta classes CSS, ignorando as vazias: juntarClasses('a', falso && 'b', 'c') -> "a c". */
export function juntarClasses(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(' ');
}
