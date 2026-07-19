declare const routineIdBrand: unique symbol;
export type RoutineId = string & { readonly [routineIdBrand]: true };
export const RoutineId = (id: string): RoutineId => id as RoutineId;
