import type { CollectionStore } from "../store/kv.ts";

/**
 * route のテスト用に、CollectionStore をメモリ上で実装する。
 * `build` は追加時、`rebuild` は更新時にレコードを組み立てる (既定値の補完を各 route の実装に合わせる)。
 */
export function fakeCollectionStore<T extends { id: string; createdAt: number }, Input>(
  initial: T[],
  cfg: {
    build: (input: Input, id: string, createdAt: number) => T;
    rebuild: (input: Input, existing: T) => T;
  },
): CollectionStore<T, Input> & { records: T[] } {
  const records = [...initial];
  let seq = records.length;
  return {
    records,
    list: () => Promise.resolve([...records]),
    add: (input, now = 0) => {
      const record = cfg.build(input, `id-${seq++}`, now);
      records.push(record);
      return Promise.resolve(record);
    },
    update: (id, input) => {
      const index = records.findIndex((record) => record.id === id);
      if (index < 0) {
        return Promise.resolve(null);
      }
      records[index] = cfg.rebuild(input, records[index]);
      return Promise.resolve(records[index]);
    },
    remove: (id) => {
      const index = records.findIndex((record) => record.id === id);
      if (index < 0) {
        return Promise.resolve(false);
      }
      records.splice(index, 1);
      return Promise.resolve(true);
    },
  };
}
