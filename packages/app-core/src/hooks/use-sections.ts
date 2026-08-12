import type { Section } from "@task/domain";
import { useCallback, useEffect, useState } from "react";
import { api } from "../lib/api";

type SectionChanges = { name: string; time: string };

const byTime = (sections: readonly Section[]) =>
  [...sections].sort((a, b) => a.time.localeCompare(b.time));

export function useSections() {
  const [sections, setSections] = useState<readonly Section[]>([]);

  const refetch = useCallback(
    () => api.getSections().then(setSections).catch(console.error),
    [],
  );

  useEffect(() => {
    refetch();
  }, [refetch]);

  // 楽観更新の裏でAPIを呼び、失敗したらサーバーの状態に戻す
  const sync = (promise: Promise<unknown>) => {
    promise.catch((error) => {
      console.error(error);
      refetch();
    });
  };

  const addSection = (input: SectionChanges) => {
    api
      .createSection(input)
      .then((section) => setSections((prev) => byTime([...prev, section])))
      .catch(console.error);
  };

  const updateSection = (sectionId: Section["id"], changes: SectionChanges) => {
    setSections((prev) =>
      byTime(
        prev.map((section) =>
          section.id === sectionId ? { ...section, ...changes } : section,
        ),
      ),
    );
    sync(api.updateSection(sectionId, changes));
  };

  const deleteSection = (sectionId: Section["id"]) => {
    setSections((prev) => prev.filter((section) => section.id !== sectionId));
    sync(api.deleteSection(sectionId));
  };

  return { sections, addSection, updateSection, deleteSection, refetch };
}
