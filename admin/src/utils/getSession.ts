import { cookies } from 'next/headers'

export async function getSession() {
  const token = cookies().get('AUTH_CRED')?.value

  if (token) {
    const parsed = JSON.parse(token) 
    return parsed.token 
  }

  return null 
}
