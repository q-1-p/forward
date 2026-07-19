declare const dailySectionIdBrand: unique symbol;
export type DailySectionId = string & { readonly [dailySectionIdBrand]: true };
export const DailySectionId = (id: string): DailySectionId =>
  id as DailySectionId;
