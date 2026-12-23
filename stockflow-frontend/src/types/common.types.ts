export type ID = number;
export type ISODate = string;
export type ISODateTime = string;
export type Nullable<T> = T | null;
export interface ApiError { status: number; error: string; message: string; path: string; timestamp: ISODateTime; validationErrors?: Record<string, string>; }
export interface SortResponse { sorted: boolean; unsorted: boolean; empty: boolean; }
export interface PageableResponse { pageNumber: number; pageSize: number; offset: number; paged: boolean; unpaged: boolean; sort: SortResponse; }
export interface PageResponse<T> { content: T[]; totalElements: number; totalPages: number; size: number; number: number; numberOfElements: number; first: boolean; last: boolean; empty: boolean; pageable: PageableResponse; sort: SortResponse; }
export interface PaginationParams { page?: number; size?: number; sort?: string | string[]; }
export interface DateRangeParams { startDate?: ISODate; endDate?: ISODate; }
export interface CountResponse { count: number; }
