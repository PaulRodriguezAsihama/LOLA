import { MappedPaginatorInfo } from "@/types/types";


export const mapPaginatorData2 = (
  totalItems: number,
  currentPage: number,
  perPage: number,
): MappedPaginatorInfo => {
  const lastPage = Math.ceil(totalItems / perPage);
  const from = (currentPage - 1) * perPage + 1;
  const to = Math.min(currentPage * perPage, totalItems);

  return {
    currentPage,
    firstPageUrl: '',
    from,
    lastPage,
    lastPageUrl: '',
    links: [],
    nextPageUrl: '',
    path: '',
    perPage,
    prevPageUrl: '',
    to,
    total: totalItems,
    hasMorePages: currentPage < lastPage,
  };
};
