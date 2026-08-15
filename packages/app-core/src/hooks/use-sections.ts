import type { Section } from "@task/domain";
import { useCallback } from "react";
import { api } from "../lib/api";
import { useRemoteList } from "./use-remote-list";

type SectionChanges = { name: string; time: string };

const byTime = (sections: readonly Section[]) =>
  [...sections].sort((a, b) => a.time.localeCompare(b.time));

export function useSections() {
  const {
    items: sections,
    setItems: setSections,
    refetch,
    sync,
  } = useRemoteList(useCallback(() => api.getSections(), []));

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
