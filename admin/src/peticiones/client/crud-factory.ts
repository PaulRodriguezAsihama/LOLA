
import { API_ENDPOINTS } from './api-endpoints';
import { HttpClient } from './http';
// import { API_ENDPOINTS } from './api-endpoints';
import { GetParams, PaginatorInfo } from '@/types/types';


export function crudFactory<Type, QueryParams , InputType>(endpoint: string,) {
  return {
    all(params?: QueryParams) {
      return HttpClient.get<any>(endpoint, params);
    },
   
    paginated(params: QueryParams) {
      return HttpClient.get<PaginatorInfo<Type>>(endpoint, params);
    },
    // paginatedWithToken(params: QueryParams, token: string | null) {
    //   return HttpClient.getOrders<PaginatorInfo<Type>>(endpoint, {
    //     params,
    //   });
    // },
    get({ slug }: GetParams) {
      return HttpClient.get<Type>(`${endpoint}/${slug}`);
    },
    // getOrders({ slug, token }: GetParams & { token: string | null }) {
    //   return HttpClient.getOrders<Type>(`${endpoint}/${slug}`, {
    //     headers: {
    //       Authorization: `Bearer ${token}`,
    //     },
    //   });
    // },
    // getCompany({ slug, language }: GetParams) {
    //   // return HttpClient.get<Type>(`${endpoint}/${slug}/company`);
    //   return HttpClient.get<Type>(`companies/${slug}`);
    // },
    post(data: InputType) {
      return HttpClient.post<Type>(endpoint, data);
    },
    createform(data: InputType) {
      return HttpClient.postform<Type>(endpoint, data);
    },
    createtTeamMemberform(data: any, companyId: string) {
      return HttpClient.postform<Type>(`${endpoint}/${companyId}/new-team-member`, data);
    },
    createtTeamMemberSelectedform(data: any, companyId: string) {
      return HttpClient.postform<Type>(`${endpoint}/${companyId}/select-team-member`, data);
    },
    // createPaymentDebt(data: InputType) {
    //   return HttpClient.postform<Type>(
    //     `${API_ENDPOINTS_TICONA.PAYMENT_PROMOTIONS_FEES_TYPE}`,
    //     data,
    //   );
    // },
    // createCompanyform(data: any) {
    //   return HttpClient.postform<Type>(
    //     `${API_ENDPOINTS_TICONA.COMPANY_WITH_FILE}`,
    //     data,
    //   );
    // },
    // createformPay(data: InputType) {
    //   return HttpClient.postform<Type>(endpoint, data);
    // },
    // createProductPromotionPlan({
    //   id,
    //   ...input
    // }: Partial<InputType> & { id: string }) {
    //   return HttpClient.post<Type>(`${endpoint}/${id}/promotions`, input);
    // },
    // createProductPromotionfees(data: any) {
    //   return HttpClient.post<Type>(`promotions`, data);
    // },

    update({ id, ...input }: Partial<any> & { id: string }) {
      return HttpClient.put<Type>(`${endpoint}/${id}`, input);
    },
    updateimagepatch({
      id,
      data,
      type
    }: Partial<InputType> & { id: string | undefined; type: string| undefined; data: FormData }) {
      return HttpClient.patchimage<Type>(`${endpoint}/${id}/${type}`, data);
    },
    postimagepatch({
      id,
      data,
      type
    }: Partial<InputType> & { id: string | undefined; type: string| undefined; data: FormData }) {
      return HttpClient.postform<Type>(`${endpoint}/${id}/${type}`, data);
    },
    
    patch({ id, ...input }: Partial<InputType> & { id: string }) {
      return HttpClient.patch<Type>(`${endpoint}/${id}`, input);
    },
    // updatepatch({ id,data}: any & { id: string | undefined; data: InputType }) {
    //   // console.log(data);
    //         return HttpClient.patch<Type>(`${endpoint}/${id}`, data);
    // },
    // updatepatchcompany({
    //   id,
    //   data,
    // }: any & { id: string | undefined; data: InputType }) {
    //   return HttpClient.patch<Type>(`users/${id}/company`, data);
    // },
    getPalette(params?: QueryParams) {
      return HttpClient.get<any>(API_ENDPOINTS.PALETTES, params);
    },
    getFont(params?: QueryParams) {
      return HttpClient.get<any>(API_ENDPOINTS.FONTS, params);
    },
    // updateimagepatch({
    //   id,
    //   data,
    // }: Partial<InputType> & { id: string | undefined; data: FormData }) {
    //   return HttpClient.patchimage<Type>(`product/${id}/image`, data);
    // },
    // updateimageAddspatch({
    //   id,
    //   data,
    // }: Partial<InputType> & { id: string | undefined; data: FormData }) {
    //   return HttpClient.patchimage<Type>(`adds/${id}/image`, data);
    // },
    delete({ id }: { id: any }) {
      return HttpClient.delete<boolean>(`${endpoint}/${id}`);
    },
    

  
  };
}
