'use client'

// React Imports
import { useRef } from 'react'

// MUI Imports
// import Card from '@mui/material/Card'
// import CardHeader from '@mui/material/CardHeader'
import CardContent from '@mui/material/CardContent'
// import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
// import List from '@mui/material/List'
// import ListItem from '@mui/material/ListItem'
import Typography from '@mui/material/Typography'
import { styled } from '@mui/material/styles'
// import type { BoxProps } from '@mui/material/Box'

// // Third-party Imports
// import { useDropzone } from 'react-dropzone'

// // Component Imports
// import Link from '@components/Link'
// import CustomAvatar from '@core/components/mui/Avatar'

// // Styled Component Imports
// import AppReactDropzone from '@/libs/styles/AppReactDropzone'
import OpenDialogOnElementClick from '@/components/dialogs/OpenDialogOnElementClick'
import AdicionarMiembroDialog from '@/components/dialogs/adicionar-miembro-dialog'
import { useDeleteTeamMemberMutation } from '@/peticiones/team-members'
import { CircularProgress } from '@mui/material'
type CompanyImageProps = {
  labelName: string
  data: any
}

const PreviewContainer = styled('div')(({ theme }) => ({
  display: 'flex',
  gap: theme.spacing(2),
  alignItems: 'center'
}))

const StyledIconButton = styled(IconButton)(({ theme }) => ({
  width: '150px',
  height: '150px',
  borderRadius: theme.shape.borderRadius,
  backgroundColor: 'background.default',
  border: `1px solid ${theme.palette.divider}`,
  '&:hover i': {
    color: theme.palette.text.primary
  }
}))

const AddMember = ({ labelName, data }: CompanyImageProps) => {
  // States

  const { mutate: deleteTeamMember, isLoading: loading } = useDeleteTeamMemberMutation()
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const teamMembers = data?.company?.teamMembers || []

  const socialMediaIcons: any = {
    linkedin: 'tabler-brand-linkedin',
    twitter: 'tabler-brand-twitter',
    instagram: 'tabler-brand-instagram',
    facebook: 'tabler-brand-facebook'
  }

  const handleRemoveMember = (memberId: string) => {
    deleteTeamMember({
      id: memberId
    })
  }

  return (
    <div style={{ marginLeft: 6 }}>
      <Typography variant='h6' fontWeight='bold' sx={{ alignSelf: 'start', marginTop: 2 }}>
        {labelName}
      </Typography>
      <Typography component='span' className='flex flex-col text-start'>
        *Adicione hasta max. 3 miembros
      </Typography>
      <CardContent>
        <PreviewContainer style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start' }}>
          {teamMembers.length < 3 && (
            <OpenDialogOnElementClick
              data_testid={'select-member'}
              element={StyledIconButton}
              elementProps={{
                children: <i className='tabler-user-plus' style={{ fontSize: '80px', color: 'text.secondary' }} />
              }}
              dialog={AdicionarMiembroDialog}
              dialogProps={{
                data: {
                  id: data?.companyId
                }
              }}
            />
          )}
          {teamMembers.map((member: any) => (
            <div
              key={member.id}
              style={{
                textAlign: 'center',
                width: '150px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '8px',
                position: 'relative'
              }}
            >
              <IconButton
                size='small'
                data-testid='quitar-member'
                onClick={() => handleRemoveMember(member.id)}
                disabled={loading}
                style={{
                  position: 'absolute',
                  top: '8px',
                  right: '8px',
                  background: 'background.paper',
                  border: '1px solid',
                  borderColor: 'divider',
                  boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
                  zIndex: 10
                }}
              >
                {loading ? <CircularProgress /> : <i className='tabler-brand-xamarin' />}
              </IconButton>
              <OpenDialogOnElementClick
                element={props => <img {...props} />}
                data-testid='member-add'
                elementProps={{
                  src: member.user.profile.linkFile,
                  alt: `${member.user.name} ${member.user.lastName}`,
                  style: {
                    width: '150px',
                    height: '150px',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    objectFit: 'cover',
                    border: '1px solid #ddd'
                  }
                }}
                dialog={AdicionarMiembroDialog}
                dialogProps={{
                  data: {
                    id: data?.companyId,
                    teamMember: member
                  }
                }}
              />
              <Typography variant='subtitle1' fontWeight='bold'>
                {member.user.name} {member.user.lastName}
              </Typography>
              {/* Redes sociales */}
              <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
                {member.user.channels?.map((channel: any) => {
                  const IconClass = socialMediaIcons[channel.type]
                  if (IconClass) {
                    return (
                      <a
                        key={channel.id}
                        href={channel?.content}
                        target='_blank'
                        rel='noopener noreferrer'
                        style={{ color: 'text.secondary', fontSize: '24px' }}
                      >
                        <i className={IconClass} />
                      </a>
                    )
                  }
                  return null
                })}
              </div>
            </div>
          ))}
        </PreviewContainer>

        {/* Input de archivo oculto */}
        <input ref={fileInputRef} type='file' accept='image/*' style={{ display: 'none' }} />
      </CardContent>
    </div>
  )
}

export default AddMember
