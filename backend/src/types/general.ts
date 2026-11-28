export interface Paginated<T> {
  data: T[];
  count: number;
  pageSize?: number;
}
