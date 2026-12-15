/** list に value があれば取り除き、無ければ末尾に足した新しい配列を返す。 */
export function toggleIn<T>(list: readonly T[], value: T): T[] {
  return list.includes(value) ? list.filter((x) => x !== value) : [...list, value];
}
