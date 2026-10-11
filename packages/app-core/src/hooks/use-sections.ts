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

  const updateSection = (
    sectionTime: Section["time"],
    changes: SectionChanges,
  ) => {
    setSections((prev) =>
      byTime(
        prev.map((section) =>
          section.time === sectionTime ? { ...section, ...changes } : section,
        ),
      ),
    );
    sync(api.updateSection(sectionTime, changes));
  };

  const deleteSection = (sectionTime: Section["time"]) => {
    setSections((prev) =>
      prev.filter((section) => section.time !== sectionTime),
    );
    sync(api.deleteSection(sectionTime));
  };

  return { sections, addSection, updateSection, deleteSection, refetch };
}
