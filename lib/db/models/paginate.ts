import type { Model, PaginateModel } from "mongoose";

export type AppModel<T> = Model<T> & PaginateModel<T>;
