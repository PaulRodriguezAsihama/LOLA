import AccountEmailAction from '@/views/AccountEmailAction'

export default function ValidatePage({ params }: { params: { token: string } }) {
  return <AccountEmailAction mode={params.token === 'resend' ? 'resend' : 'verify'} token={params.token} />
}
