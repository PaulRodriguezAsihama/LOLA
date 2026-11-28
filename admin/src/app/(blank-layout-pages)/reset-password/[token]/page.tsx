import AccountEmailAction from '@/views/AccountEmailAction'

export default function ResetPasswordPage({ params }: { params: { token: string } }) {
  return <AccountEmailAction mode='reset' token={params.token} />
}
