import Cookie from 'js-cookie';
import * as SSRCookie from 'cookie';

export function setAuthCredentials(
  token: string,
  options?: { secure?: boolean; expires?: number; sameSite?: 'strict' | 'lax' | 'none' }
) {
  try {
    const isProduction = process.env.NEXT_PUBLIC_ENV === 'production';

    const cookieOptions = {
      expires: options?.expires || 2,
      secure: options?.secure ?? isProduction,
      sameSite: options?.sameSite || (isProduction ? 'strict' : 'lax'),
      path: '/',
    };

    Cookie.set('AUTH_CRED', JSON.stringify({ token }), cookieOptions);
  } catch (error) {
    console.error('Error setting auth credentials:', error);
  }
}


export function getAuthCredentials(context?: any): {
  token: string | null;
  permissions: string[] | null;
  role: any;
} {
  let authCred;
  if (context) {
    authCred = parseSSRCookie(context)['AUTH_CRED'];
  } else {
    authCred = Cookie.get('AUTH_CRED');
  }
  if (authCred) {
    return JSON.parse(authCred);
  }

  return { token: null, permissions: null, role: null };
}

export function parseSSRCookie(context: any) {
  return SSRCookie.parse(context.req.headers.cookie ?? '');
}

