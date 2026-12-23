import type { ISODateTime } from "./common.types";

export interface CategoryRequest {
  name: string;
  description?: string | null;
}

export interface CategoryResponse {
  id: number;
  name: string;
  description: string | null;
  active: boolean;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}
