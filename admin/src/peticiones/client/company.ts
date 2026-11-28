import { Companie, CreateCompanieInput } from '@/types/types'
import { API_ENDPOINTS } from './api-endpoints'
import { crudFactory } from './crud-factory'
// import { HttpClient } from './http'
import { QueryOptions } from 'react-query'
import { InputType } from 'zlib'
import { HttpClient } from './http'


export const companyClient = {
  ...crudFactory<Companie, QueryOptions, CreateCompanieInput>(API_ENDPOINTS.COMPANIES),
  deleteimagecompany({
        id,
        type
      }: Partial<InputType> & { id: string | undefined; type: string| undefined }) {
        return HttpClient.delete<any>(`${API_ENDPOINTS.COMPANIES}/${id}/${type}`);
      },
  // paginated: ({
  //   type,
  //   name,
  //   category,
  //   promoted,
  //   self,
  //   ...params
  // }: Partial<ProductQueryOptions>) => {
  //   const filter = HttpClient.formatFilterParams({ name, category, promoted });
  //   const queryParams = { ...params };

  //   if (filter) {
  //     queryParams.filter = filter;
  //   }

  //   queryParams.filter = JSON.stringify({
  //     ...JSON.parse(queryParams.filter || '{}'),
  //     include: [
  //       { relation: 'brand' },
  //       { relation: 'priceLevels' },
  //       { relation: 'subCategory' },
  //       {
  //         relation: 'productFiles',
  //         scope: {
  //           include: [{ relation: 'fileStorage' }],
  //         },
  //       },
  //     ],
  //   });

  //   return HttpTicona.get<ProductosPaginator>(
  //     API_ENDPOINTS_TICONA.PRODUCTS,
  //     queryParams,
  //   );
  // },
 
}
