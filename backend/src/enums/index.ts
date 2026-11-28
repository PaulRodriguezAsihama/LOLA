export enum UserRole {
  SUPER = 'SUPER',
  ADM = 'ADM',
  USER = 'USER',
}

export enum FileType {
  IMAGE = 'image',
  DOCUMENT = 'document',
}

export enum DocumentType {
  DNI = 'dni',
  PASSPORT = 'passport',
}

export enum VerificationState {
  PENDING = 'pending',
  ACCEPTED = 'accepted',
  REJECTED = 'rejected',
}

export enum VerificationFileType {
  BACK_DOCUMENT = 'backDocument',
  FRONT_DOCUMENT = 'frontDocument',
  SELFIE = 'selfie',
}

export enum ProjectState {
  DRAFT = 'draft',
  IN_POST_REQUEST = 'inPostRequest',
  ACTIVE = 'active',
  CLOSED = 'closed',
  ABORTED = 'aborted',
}

export enum CampaignState {
  NOT_STARTED = 'NOT_STARTED',
  ACTIVE = 'ACTIVE',
  MIN_REACHED = 'MIN_REACHED',
  TARGET_REACHED = 'TARGET_REACHED',
  FAILED = 'FAILED',
  CANCELED = 'CANCELLED'
}

export enum NewState {
  DRAFT = 'draft',
  PUBLISHED = 'published',
}

export const campaignContractState = [
  'NOT_STARTED',
  'ACTIVE',
  'MIN_REACHED',
  'TARGET_REACHED',
  'FAILED',
  'CANCELLED'
];

export enum PaymentPeriod {
  WEEK = 'week',
  MONTH = 'month',
  YEAR = 'year',
}

export enum ProjectType {
  REAL_ESTATE_RESIDENTIAL = 'REAL_ESTATE_RESIDENTIAL',
  REAL_ESTATE_COMMERCIAL = 'REAL_ESTATE_COMMERCIAL',
  REAL_ESTATE_LAND = 'REAL_ESTATE_LAND',
  CATTLE_SHORT_TERM = 'CATTLE_SHORT_TERM',
  CATTLE_LONG_TERM = 'CATTLE_LONG_TERM',
}
