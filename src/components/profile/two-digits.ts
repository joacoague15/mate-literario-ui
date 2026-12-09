/** A count padded to at least two digits, as the profile tiles show it: 6 is "06", 123 stays "123". */
export function twoDigits(n: number): string {
  return String(n).padStart(2, '0')
}
