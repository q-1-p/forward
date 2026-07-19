declare const sectionIdBrand: unique symbol;
export type SectionId = string & { readonly [sectionIdBrand]: true };
export const SectionId = (id: string): SectionId => id as SectionId;
