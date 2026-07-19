declare const taskIdBrand: unique symbol;
export type TaskId = string & { readonly [taskIdBrand]: true };
export const TaskId = (id: string): TaskId => id as TaskId;
