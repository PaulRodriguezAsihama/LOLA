// Type Imports
import type { ThemeColor } from '@core/types'

export type UsersType = {
  id: number
  role: string
  email: string
  status: string
  avatar: string
  company: string
  country: string
  contact: string
  fullName: string
  username: string
  currentPlan: string
  avatarColor?: ThemeColor
  billing: string
  name: string
  lastName: string
  homeAddress: string
  region: string
  phone: string
  count?:number
  nro: number
  createdAt:string
  identityRequests?: any
  blocked?: any
}
