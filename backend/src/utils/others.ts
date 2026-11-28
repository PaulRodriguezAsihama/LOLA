import dotenv from 'dotenv';
dotenv.config();

export const PROD_MODE = process.env.NODE_ENV === 'production';

export const BACKEND_DOMAIN = PROD_MODE ? process.env.BACKEND_PROD : process.env.BACKEND_URL;
export const FRONTEND_DOMAIN = process.env.FRONTEND_DOMAIN ?? (PROD_MODE ? process.env.FRONTEND_PROD : 'http://localhost:3002');
export const TOKEN_SECRET = process.env.TOKEN_SECRET ?? 'x_secret_y';
export const TOKEN_EXPIRES_IN = process.env.TOKEN_EXPIRES_IN ?? '21600000';
export const BACKEND_URL = process.env.BACKEND_URL ?? 'http://localhost:3000';
export const FRONTEND_ADMIN = process.env.FRONTEND_ADMIN ?? 'http://localhost:3002';
export const FRONTEND_CLIENT = process.env.FRONTEND_CLIENT ?? 'http://localhost:3002';
