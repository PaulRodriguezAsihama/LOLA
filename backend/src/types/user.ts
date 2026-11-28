export type ChangePassword = {
  oldPassword: string;
  newPassword: string;
  isAdmin: boolean;
};
export type ChangeTokenPassword = {
  token: string;
  newPassword: string;
  isAdmin: boolean;
};

export type ChangeTokenPassswordBySms = {
  phoneNumber: string;
  newPassword: string;
  smsVerificationCode: string;
}

export type TokenData = {
  id?: string,
  userId?: string,
  email: string,
  role: string,
  type: string,
  iat: number,
  exp: number
}
