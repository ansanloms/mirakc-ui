import { useEffect } from "react";

/** document.title を設定する。title が変わったら設定し直す。 */
export function useDocumentTitle(title: string): void {
  useEffect(() => {
    document.title = title;
  }, [title]);
}
