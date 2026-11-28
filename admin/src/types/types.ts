import type { NextPage } from 'next'
// import { Offer } from 'next-seo/lib/types';

export type NextPageWithLayout<P = {}> = NextPage<P> & {
  authorization?: boolean
  getLayout?: (page: React.ReactElement) => React.ReactNode
}
export type RegisterCompanyArgs = {
  variables: RegisterCompanyInput
  companyId: string
}
export type CompanyData = {
  verified: string
}
export type RegisterAddressArgs = {
  variables: RegisterAddressInput
  uid: string
}
export enum SortOrder {
  Asc = 'asc',
  Desc = 'desc'
}
export interface CampaignMilestone {
  createdAt: string; 
  updatedAt: string; 
  id: string; 
  targetDate: string; 
  description: string; 
  campaignId: string; 
}

export type UseCampaignStatsQueryProps = {
  slug: any
  startDate?: string
  endDate?: string
}

export type NewsItem = {
  createdAt: string;
  updatedAt: string;
  id: string;
  tags: string[];
  postDate: string;
  title: string;
  content: string;
  videoLink: string;
  projectId: string | null;
  newFileStorages: NewFileStorage[];
};

export interface Token  {
  name: string;
  ticker: string;
  supply: number;
  price: number;
  decimalAmount: number;
  burnable: boolean;
}

export interface PeriodicPayment  {
  startPaymentDate: Date | null; 
  periodNum: number | null;
  period?: "day" | "week" | "month" | "year"; 
  profitability: number | null;
};

export interface TemporalPayment  {
  id: string
  paymentDate: string
  ratio: number
  profitability: number
  createdAt: string
  updatedAt: string
  campaignId: string
};

export interface Campaigns  {
  name: string;
  description: string;
  tokenSupply: number;
  tokenUnexpectedVariation: number;
  paymentDateRange: number;
  delayMaxTimes: number;
  fundraisingGoal: number;
  minFundraisingGoal: number;
  warranty: number;
  startDate: string;
  endDate: string;  
  notifyNewId: string;
  state: string
  id: string
  totalRaised: string
  potosiPrice: string
  contractAddress: string
};
export interface ProjectDoc {
  createdAt: string;
  updatedAt: string;
  id: string;
  link: string;
  projectId: string;
  imageId: string;
  image: Image;
}

export type FileStorage = {
  createdAt: string;
  updatedAt: string;
  id: string;
  originalName: string;
  key: string;
  linkFile: string;
  size: string;
  bucket: string;
  mimeType: string;
  fileType: string;
};

export type NewFileStorage = {
  id: string;
  tag: string;
  newId: string;
  fileStorageId: string;
  fileStorage: FileStorage;
};

export type News = {
  createdAt: string;
  updatedAt: string;
  id: string;
  tags: string[];
  postDate: string;
  state: string;
  title: string;
  content: string;
  projectId: string;
  newFileStorages: NewFileStorage[];
  videoLink?: string
};

export interface Image {
  createdAt: string;
  updatedAt: string;
  id: string;
  originalName: string;
  key: string;
  linkFile: string;
  size: string;
  bucket: string;
  mimeType: string;
  fileType: string;
}
export enum AddressType {
  Billing = 'billing',
  Shipping = 'shipping'
}
export enum RefundPolicyTarget {
  vendor = 'vendor',
  customer = 'customer'
}
export enum RefundPolicyStatus {
  Approved = 'approved',
  Pending = 'pending'
}
export interface LoginJWTResponse {
  email: string
  exp: number
  fullName: string
  iat: number
  id: string
  role: string
  type: string
}
export interface EmailVerificationJWTResponse {
  exp: number
  iat: number
  userId: string
}
export interface GoogleMapLocation {
  lat?: number | string
  lng?: number | string
  street_number?: string
  route?: string
  street_address?: string
  city?: string
  state?: string
  country?: string
  zip?: string
  formattedAddress?: string
  formatted_address?: string
  alias?: string
}

export interface GoogleMapLocation {
  lat?: number | string
  lng?: number | string
  street_number?: string
  route?: string
  street_address?: string
  city?: string
  state?: string
  country?: string
  zip?: string
  formattedAddress?: string
  formatted_address?: string
  alias?: string
}

export enum PaymentStatus {
  PENDING = 'payment-pending',
  PROCESSING = 'payment-processing',
  SUCCESS = 'payment-success',
  FAILED = 'payment-failed',
  REVERSAL = 'payment-reversal',
  COD = 'payment-cash-on-delivery'
}
export enum PromotionStatus {
  PENDING = 'payment-pending',
  PROCESSING = 'payment-processing',
  SUCCESS = 'payment-success',
  FAILED = 'payment-failed',
  REVERSAL = 'payment-reversal',
  COD = 'payment-cash-on-delivery'
}

export interface NameAndValueType {
  name: string
  value: string
}
export enum Permission {
  SuperAdmin = 'super_admin',
  StoreOwner = 'store_owner',
  Staff = 'staff',
  Customer = 'customer'
}

export interface GetParams {
  slug: any
  language?: string
}

export interface QueryOptions {
  language: string
  limit?: number
  page?: number
  orderBy?: string
  sortedBy?: SortOrder
  skip?: number
}

export interface ShopSocialInput {
  icon?: string
  url?: string
}

export interface PaginatorInfo<T> {
  current_page: number
  data: T[]
  first_page_url: string
  from: number
  last_page: number
  last_page_url: string
  links: any[]
  next_page_url: string | null
  path: string
  per_page: number
  prev_page_url: string | null
  to: number
  total: number
  find: any
  map: any
  count: number
  products?: any
  countResult?: any
}

export interface LoginInput {
  email: string
  password: string
  isAdmin: boolean
}
export interface LoginInputGoogle {
  isAdmin: boolean
  email: string
  accessToken: string
  uid: string
}

export interface SignUpInput {
  email: string
  password: string
}

export interface AuthResponse {
  data: any
  token: string
  permissions: string[]
  role: string
  verificationState?:string;
}

export interface ServerInfo {
  max_execution_time?: string
  max_input_time?: string
  memory_limit?: string
  post_max_size?: number
  upload_max_filesize?: number
}

export interface SmsEvent {
  admin?: SmsAdminEvent
  vendor?: SmsVendorEvent
  customer?: SmsCustomerEvent
}

export interface PushNotification {
  all?: PushNotificationEvent
}

export interface PushNotificationEvent {
  storeNotice?: boolean
  order?: boolean
  message?: boolean
}

export interface SmsAdminEvent {
  createOrder?: boolean
  deliverOrder?: boolean
  cancelOrder?: boolean
  statusChangeOrder?: boolean
  refundOrder?: boolean
}

export interface SmsCustomerEvent {
  createOrder?: boolean
  deliverOrder?: boolean
  cancelOrder?: boolean
  statusChangeOrder?: boolean
  refundOrder?: boolean
}

export interface SmsVendorEvent {
  createOrder?: boolean
  deliverOrder?: boolean
  cancelOrder?: boolean
  statusChangeOrder?: boolean
  refundOrder?: boolean
}

export interface DeliveryTimeInput {
  title?: string
  description?: string
}

export interface ContactDetailsInput {
  socials?: ShopSocialInput[]
  contact?: string
  location?: LocationInput
  website?: string
  emailAddress?: string
}

export interface RegisterInput {
  fullName: string
  email: string
  password: string
  admin: boolean
  phone?: string
  whatsapp?: string
  /*   name: string; */
  /* shop_id?: number;
  telephone: string;
  ci: string;
  cellphone: string; */
  // permission: Permission;
}
export interface RegisterCompanyInput {
  name: string
  email: string
  type: string
  branch: boolean
  phone: string
  whatsapp: string
  parentCompanyId: string
  managerId: string
  /*   name: string; */
  /* shop_id?: number;
  telephone: string;
  ci: string;
  cellphone: string; */
  // permission: Permission;
}
export interface RegisterAddressInput {
  fullAddress: string
  latitude: number
  longitude: number
  alias: string
  userId: string
  companyId: string
  /*   name: string; */
  /* shop_id?: number;
  telephone: string;
  ci: string;
  cellphone: string; */
  // permission: Permission;
}

export interface ChangePasswordInput {
  oldPassword: string
  newPassword: string
}

export interface ForgetPasswordInput {
  email: string
  isAdmin: boolean
}

export interface VerifyForgetPasswordTokenInput {
  token: string
  email: string
}

export interface ResetPasswordInput {
  token?: string
  email?: string
  newPassword?: string
}

export interface LocationInput {
  lat?: number
  lng?: number
  street_number?: string
  route?: string
  street_address?: string
  city?: string
  state?: string
  country?: string
  zip?: string
  formattedAddress?: string
}

export interface GoogleMapLocation {
  //@ts-ignore
  lat?: number
  //@ts-ignore
  lng?: number
  street_number?: string
  route?: string
  street_address?: string
  city?: string
  state?: string
  country?: string
  zip?: string
  formattedAddress?: string
}

// export interface ShopPaginator extends PaginatorInfo<Shop> {}

// export interface WithdrawPaginator extends PaginatorInfo<Withdraw> {}

export interface WhoIam {
  id: string
}

export interface Manager {
  count?: number
  id: string
  name: string
  lastName: string
  homeAddress: string
  region: string
  phone: string
  email: string
  profile?: any
  // wallets: any;

  // addresses: Addresses[];
}
export interface ForgetPasswordInput {
  email: string;
  isAdmin:boolean;
}
export interface User {
  id: string
  name: string
  lastName: string
  homeAddress: string
  region: string
  phone: string
  email: string
  role: string
  count?: number
  investAmount?: number
  nro: number
  createdAt: string
  investDate?: string
  identityRequests?: IdentityRequest[]
  blocked?: boolean

  // wallets: any;

  // addresses: Addresses[];
}
export interface IdentityRequest {
  id: string
  state: string
  count?: number
  createdAt: string

  // wallets: any;

  // addresses: Addresses[];
}

export interface UserQueryOptions extends QueryOptions {
  name: string
  type: string
  self: string
  category: string
  description: string
  promoted: boolean
  filter: string
  page?: any
  limit?: any
  where?: any
  slug?: string
}
export interface ProjectQueryOptions extends QueryOptions {
  name: string
  type: string
  self: string
  category: string
  description: string
  promoted: boolean
  filter: string
  page?: any
  limit?: any
  where?: any
  slug? : any
}

export interface MappedPaginatorInfo {
  currentPage: number
  firstPageUrl: string
  from: number
  lastPage: number
  lastPageUrl: string
  links: any[]
  nextPageUrl: string | null
  path: string
  perPage: number
  prevPageUrl: string | null
  to: number
  total: number
  hasMorePages: boolean
}

export interface Chanel {
  type: any
  content: string
}

export interface Location {
  lat: any
  lng: any
  address: any
}

export interface companyFileStorages{
  tag: string
  fileStorage: fileStorage
}[]
export interface fileStorage{
  linkFile: string
  size: string
}

export interface Companie {
  id: string
  name: string
  description: string
  teamDescription: string
  channels: Chanel[]
  locations: Location
  companyFileStorages:companyFileStorages
  user?:Manager
}

export interface CreateCompanieInput {
  name: string
  description: string
  teamDescription: string
  channels: Chanel[]
  location: Location
}


export interface Project {
  id: string
  name: string
  campaigns: any
  company:any 
  state:string
  action: any
  startDate: any
  nro?: number
  headerTitle: string
  isCorrect: boolean
  isCollateralLocked: boolean
  deletedAt?: string
  deletedBy?: string
  contractAddress?: string
}
export interface ErrorResponse {
  error?: {
    statusCode: number;
    name: string;
    message: string;
  },
  response?: {
    data?: {
      error?: {
        message?: string;
      };
    };
  };
}
export interface ChangePasswordInput {
  oldPassword: string;
  newPassword: string;
}


export interface UserPaginator extends PaginatorInfo<User> {}
export interface ProjectPaginator extends PaginatorInfo<Project> {}
