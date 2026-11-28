'use client'

// React Imports
import { useEffect, useRef, useState } from 'react'
import Autocomplete from '@mui/material/Autocomplete'
// MUI Imports
import Grid from '@mui/material/Grid'
import Dialog from '@mui/material/Dialog'
import Button from '@mui/material/Button'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'

// Component Imports
import DialogCloseButton from '../DialogCloseButton'
import CustomTextField from '@core/components/mui/TextField'
// import CompanyImage from '@/views/apps/proyectos/pasos/ImagenCompañia'
import { useForm } from 'react-hook-form'
import { Chanel } from '@/types/types'
import { CardContent, CircularProgress, styled, TextField, Typography } from '@mui/material'
import { yupResolver } from '@hookform/resolvers/yup'
import { adicionarmiembroValidationSchema } from './add-member-schema'
import { useCreateSelectTeamMemberMutation, useCreateTeamMemberMutation } from '@/peticiones/company'
import { useUsersSelectQuery } from '@/peticiones/user'
import { toast } from 'react-toastify'
import {
  useUpdateTeamMemberImageMutation,
  useUpdateTeamMemberMutation,
  useUpdateTeamMemberSelectedMutation
} from '@/peticiones/team-members'

const PreviewContainer = styled('div')(({ theme }) => ({
  display: 'flex',
  gap: theme.spacing(2),
  alignItems: 'center'
}))

const ImageBox = styled('div')(({ theme }) => ({
  width: '150px',
  height: '150px',
  borderRadius: theme.shape.borderRadius,
  backgroundColor: 'background.default',
  border: `1px solid ${theme.palette.divider}`,
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  overflow: 'hidden'
}))

const FilePreview = styled('img')({
  width: '100%',
  height: '100%',
  objectFit: 'cover'
})

type IProps = {
  initialValues?: {
    id: string
    position: string
    experience: string
    companyId: string
    userId: string
  }
}

type EditUserInfoProps = {
  open: boolean
  setOpen: (open: boolean) => void
  data?: any
  initialValues: FormValues
}

type FormValues = {
  name: string
  lastName: string
  email: string
  position: string
  experience: string
  channels: Chanel[]
  image: File | null
  userId: string
}

// const channelTypes = ['email', 'phone', 'linkedin', 'facebook', 'twitter', 'instagram']

const AdicionarMiembroDialog = ({
  open,
  setOpen,
  data

  // initialValues
}: EditUserInfoProps) => {
  // States
  const [
    page
    // setPage
  ] = useState<Number>(1)
  const [
    searchTerm
    // setSearchTerm
  ] = useState('')
  const limit = 200

  const {
    usersData,
    isLoading
    // error
  } = useUsersSelectQuery({
    name: searchTerm,
    limit: limit,
    page
    // parent: null,
  })
  const [file, setFile] = useState<File | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const { mutate: createTeamMember, isLoading: creating } = useCreateTeamMemberMutation()
  const { mutate: updateTeamMember, isLoading: updating } = useUpdateTeamMemberMutation()
  const { mutate: createTeamMemberSelect, isLoading: creating1 } = useCreateSelectTeamMemberMutation()
  const { mutate: updateTeamMemberSelect, isLoading: updating1 } = useUpdateTeamMemberSelectedMutation()
  const { mutate: updateTeamMemberImageSelect, isLoading: updating2 } = useUpdateTeamMemberImageMutation()
  const defaultValues: FormValues = {
    position: '',
    name: '',
    lastName: '',
    email: '',
    experience: '',
    channels: [
      { type: 'linkedin', content: '' },
      { type: 'facebook', content: '' },
      { type: 'twitter', content: '' },
      { type: 'instagram', content: '' }
    ],
    image: null,
    userId: ''
  }

  const getChannelIndexByType = (type: string) => {
    const channels = watch('channels') as Chanel[]
    let index = channels.findIndex(ch => ch.type === type)
    if (index === -1) {
      // Añade el canal si no existe
      const newChannel = { type, content: '' }
      setValue('channels', [...channels, newChannel])
      index = channels.length // El nuevo índice será el último
    }
    return index
  }
  const getInitialValues = (initialValues?: IProps['initialValues']) => {
    if (!initialValues) {
      return defaultValues
    }

    return {
      ...defaultValues,
      ...(initialValues || {})
    }
  }
  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0]
    if (selectedFile) {
      if (selectedFile.type === 'image/webp') {
        toast.error('El formato .webp no es soportado. Por favor, sube una imagen en formato JPEG o PNG.')
        return
      }

      if (data?.teamMember) {
        setFile(selectedFile)
        await handleImageUpdate(selectedFile)
      } else {
        setFile(selectedFile)
        setValue('image', selectedFile)
        clearErrors('image')
      }

      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  const handleRemoveFile = () => {
    setFile(null)
    setValue('image', null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
    setValue,
    clearErrors,
    reset
  } = useForm<any>({
    defaultValues: getInitialValues(),
    resolver: yupResolver(adicionarmiembroValidationSchema, { context: { isUpdate: !!data?.teamMember } })
  })

  const handleUploadClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click()
    }
  }

  const handleClose = () => {
    setOpen(false)
  }
  const MAX_IMAGE_SIZE_MB = 5
  const MAX_IMAGE_SIZE_BYTES = MAX_IMAGE_SIZE_MB * 1024 * 1024
  const loadInitialData = () => {
    if (data?.teamMember) {
      const { user, experience, position, isCreated } = data.teamMember
      const { channels, profile } = user || {}

      const sanitizedChannels =
        channels?.map((ch: any) => ({
          type: ch.type,
          content: ch.content
        })) || []

      setValue('name', user?.name || '')
      setValue('lastName', user?.lastName || '')
      setValue('email', user?.email || '')
      setValue('experience', experience || '')
      setValue('position', position || '')
      setValue('isCreated', isCreated || true)
      setValue('channels', sanitizedChannels)

      if (profile?.linkFile) {
        setFile(null)
        setValue('image', profile.linkFile)
      }
    }
  }

  useEffect(() => {
    if (open) {
      if (!data?.teamMember) {
        reset(defaultValues)
        setFile(null)
      } else {
        loadInitialData()
      }
    }
  }, [open])

  const handleImageUpdate = async (selectedFile: File) => {
    if (!selectedFile) {
      toast.error('No hay imagen nueva para actualizar.')
      return
    }
    if (selectedFile.size > MAX_IMAGE_SIZE_BYTES) {
      toast.error(`El tamaño de la imagen no debe superar los ${MAX_IMAGE_SIZE_MB} MB.`)
      return
    }

    const formData: FormData = new FormData()
    formData.append('profileImage', selectedFile)

    try {
      await updateTeamMemberImageSelect({
        id: data?.teamMember?.id,
        data: formData,
        type: 'profile'
      })
    } catch (error) {
      console.error('Error al actualizar la imagen:', error)
      toast.error('Hubo un error al actualizar la imagen.')
    }
  }

  // const selectedImage = watch('image')
  const onSubmit = (values: FormValues) => {
    const filteredChannels = values.channels.filter(channel => channel.content && channel.content.trim() !== '')

    if (data?.teamMember) {
      if (data?.teamMember?.isCreated) {
        const teamMemberData = {
          name: values.name,
          lastName: values.lastName,
          email: values.email,
          position: values.position,
          experience: values.experience,
          channels: filteredChannels
        }
        updateTeamMember(
          { ...teamMemberData, id: data?.teamMember?.id },
          {
            onSuccess: () => {
              setOpen(false)
            }
          }
        )
      } else if (data?.teamMember?.isCreated == false) {
        const teamMemberData = {
          position: values.position,
          experience: values.experience,
          channels: filteredChannels
        }
        updateTeamMemberSelect(
          { ...teamMemberData, id: data?.teamMember?.id },
          {
            onSuccess: () => {
              setOpen(false)
            }
          }
        )
      }
    } else {
      const formData = new FormData()
      const teamMemberData = values.userId
        ? {
            userId: values.userId,
            position: values.position,
            experience: values.experience,
            channels: filteredChannels
          }
        : {
            name: values.name,
            lastName: values.lastName,
            email: values.email,
            position: values.position,
            experience: values.experience,
            channels: filteredChannels
          }

      formData.append('teamMemberData', JSON.stringify(teamMemberData))

      if (values.image) {
        formData.append('profileImage', values.image)
      }
      if (values?.userId) {
        createTeamMemberSelect(
          { formData, companyId: data?.id },
          {
            onSuccess: () => {
              setOpen(false)
            }
          }
        )
      } else {
        createTeamMember(
          { formData, companyId: data?.id },
          {
            onSuccess: () => {
              setOpen(false)
            }
          }
        )
      }
    }
  }
  return isLoading ? (
    <CircularProgress />
  ) : (
    <Dialog
      fullWidth
      open={open}
      onClose={handleClose}
      maxWidth='md'
      scroll='body'
      sx={{ '& .MuiDialog-paper': { overflow: 'visible' } }}
    >
      <DialogCloseButton onClick={() => setOpen(false)} disableRipple>
        <i className='tabler-x' />
      </DialogCloseButton>
      <DialogTitle variant='h4' className='flex gap-2 flex-col text-start text-bold sm:pbs-16 sm:pbe-6 sm:pli-16'>
        Detalles de perfil de miembro
      </DialogTitle>
      <form onSubmit={handleSubmit(onSubmit)}>
        <DialogContent className='overflow-visible pbs-0 sm:pli-16'>
          <Grid container spacing={5}>
            <Grid item xs={12} sm={6}>
              <div style={{ marginLeft: 6 }}>
                <Typography variant='h6' fontWeight='bold' sx={{ alignSelf: 'start', marginTop: 2 }}>
                  {'Detalles de perfil de miembro'}
                </Typography>
                <CardContent>
                  <PreviewContainer style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start' }}>
                    <ImageBox>
                      {file || data?.teamMember?.user?.profile?.linkFile ? (
                        <FilePreview
                          src={file ? URL.createObjectURL(file) : data?.teamMember?.user?.profile?.linkFile}
                          alt='Preview'
                        />
                      ) : (
                        <Typography color='text.disabled'>Sin imagen</Typography>
                      )}
                    </ImageBox>

                    <div style={{ flex: '1', display: 'flex', flexDirection: 'column', marginLeft: '16px' }}>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '8px' }}>
                        <Button variant='contained' onClick={handleUploadClick} disabled={updating2}>
                          {updating2 ? (
                            <CircularProgress size={24} color='inherit' />
                          ) : data?.teamMember ? (
                            'Actualizar Foto'
                          ) : (
                            'Subir Foto'
                          )}
                        </Button>
                        {!data?.teamMember ? (
                          <Button
                            variant='outlined'
                            data-testid='eliminar-foto-member'
                            color='error'
                            onClick={handleRemoveFile}
                            disabled={!file}
                          >
                            Eliminar
                          </Button>
                        ) : null}
                        {errors.image && typeof errors.image.message === 'string' && (
                          <Typography color='error' variant='caption' display='block'>
                            {errors.image.message === 'image cannot be null'
                              ? 'Debe cargar la imagen'
                              : errors.image.message}
                          </Typography>
                        )}
                      </div>
                      {/* <Typography variant='body2' color='textSecondary' style={{ marginTop: '8px', flexShrink: 0 }}>
                            {subtitle}
                          </Typography> */}
                    </div>
                  </PreviewContainer>

                  {/* Input de archivo oculto */}
                  <input
                    ref={fileInputRef}
                    data-testid='subir-foto-member'
                    type='file'
                    accept='image/*'
                    style={{ display: 'none' }}
                    onChange={handleFileChange}
                  />
                </CardContent>
              </div>
            </Grid>
            <Grid
              item
              xs={12}
              sm={6}
              sx={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                alignItems: 'center'
              }}
            >
              {!data?.teamMember && (
                <Autocomplete
                  options={
                    usersData?.map(user => ({
                      id: user.id,
                      label: user.name && user.lastName ? `${user.name} ${user.lastName}` : user.email
                    })) || []
                  }
                  filterOptions={(options, state) =>
                    options.filter(option => option.label.toLowerCase().includes(state.inputValue.toLowerCase()))
                  }
                  getOptionLabel={option => option.label || 'Usuario desconocido'}
                  renderInput={params => (
                    <TextField
                      {...params}
                      label='Seleccionar Usuario'
                      placeholder='Busca o selecciona un usuario'
                      error={!!errors.userId}
                      helperText={
                        typeof errors.userId?.message === 'string'
                          ? errors.userId.message
                          : 'Selecciona un usuario de la lista'
                      }
                    />
                  )}
                  onChange={(event, value) => {
                    if (value) {
                      setValue('userId', value.id)
                      const selectedUser = usersData?.find(user => user.id === value.id)
                      if (selectedUser) {
                        setValue('name', selectedUser.name || '')
                        setValue('lastName', selectedUser.lastName || '')
                        setValue('email', selectedUser.email || '')
                      }
                    } else {
                      setValue('userId', '')
                      setValue('name', '')
                      setValue('lastName', '')
                      setValue('email', '')
                    }
                  }}
                  value={
                    usersData
                      ?.map(user => ({ id: user.id, label: `${user.name} ${user.lastName}` }))
                      .find(option => option.id === watch('userId')) || null
                  }
                  isOptionEqualToValue={(option, value) => option.id === value.id}
                  disablePortal
                  fullWidth
                />
              )}
            </Grid>
            <Grid item xs={12}>
              <CustomTextField
                placeholder='Ingrese el email'
                {...register('email', {
                  maxLength: { value: 64, message: 'El nombre debe tener máximo 64 caracteres' }
                })}
                label='Email'
                error={!!errors.email}
                helperText={errors.email?.message ? String(errors.email.message) : undefined}
                readOnly={!!(watch('userId') || data?.teamMember?.isCreated === false)}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <CustomTextField
                fullWidth
                placeholder='Ingrese el nombre'
                {...register('name', {
                  maxLength: { value: 64, message: 'El nombre debe tener máximo 64 caracteres' }
                })}
                label='Nombre'
                error={!!errors.name}
                helperText={errors.name?.message ? String(errors.name.message) : undefined}
                readOnly={!!(watch('userId') || data?.teamMember?.isCreated === false)}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <CustomTextField
                fullWidth
                placeholder='Ingrese el apellidos'
                {...register('lastName', {
                  maxLength: { value: 64, message: 'El nombre debe tener máximo 64 caracteres' }
                })}
                label='Apellidos'
                error={!!errors.lastName}
                helperText={errors.lastName?.message ? String(errors.lastName.message) : undefined}
                readOnly={!!(watch('userId') || data?.teamMember?.isCreated === false)}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <CustomTextField
                inputProps={{ 'data-testid': 'cargo-member' }}
                fullWidth
                placeholder='Ingrese el cargo'
                {...register('position', {
                  maxLength: { value: 64, message: 'El nombre debe tener máximo 64 caracteres' }
                })}
                label='Cargo en Proyecto'
                error={!!errors.position}
                helperText={errors.position?.message ? String(errors.position.message) : undefined}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <CustomTextField
                inputProps={{ 'data-testid': 'experiencia-member' }}
                fullWidth
                placeholder='Ingrese la experiencia'
                {...register('experience', {
                  maxLength: { value: 64, message: 'El nombre debe tener máximo 64 caracteres' }
                })}
                label='Experiencia Relevante'
                error={!!errors.experience}
                helperText={errors.experience?.message ? String(errors.experience.message) : undefined}
              />
            </Grid>
            <Grid
              item
              xs={12}
              sm={6}
              sx={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'start',
                height: '100%'
              }}
            >
              <CustomTextField
                inputProps={{ 'data-testid': 'linkedin-member' }}
                fullWidth
                label='Link de Perfil de LinkedIn'
                placeholder='www. linkedin.com/in/john-doe/'
                {...register(`channels.${getChannelIndexByType('linkedin')}.content`, {})}
                error={!!(errors.channels as any)?.[getChannelIndexByType('linkedin')]?.content}
                helperText={(errors.channels as any)?.[getChannelIndexByType('linkedin')]?.content?.message}
                sx={{ marginTop: 2 }}
              />
              <CustomTextField
                inputProps={{ 'data-testid': 'twitter-member' }}
                fullWidth
                label='Link de Usuario en X'
                placeholder='@John_Doe'
                {...register(`channels.${getChannelIndexByType('twitter')}.content`, {})}
                error={!!(errors.channels as any)?.[getChannelIndexByType('twitter')]?.content}
                helperText={(errors.channels as any)?.[getChannelIndexByType('twitter')]?.content?.message}
                sx={{ marginTop: 2 }}
              />
            </Grid>

            <Grid
              item
              xs={12}
              sm={6}
              sx={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'start',
                height: '100%'
              }}
            >
              <CustomTextField
                inputProps={{ 'data-testid': 'facebook-member' }}
                fullWidth
                label='Link Usuario en Facebook'
                placeholder='John Doe'
                {...register(`channels.${getChannelIndexByType('facebook')}.content`, {})}
                error={!!(errors.channels as any)?.[getChannelIndexByType('facebook')]?.content}
                helperText={(errors.channels as any)?.[getChannelIndexByType('facebook')]?.content?.message}
                sx={{ marginTop: 2 }}
              />

              <CustomTextField
                inputProps={{ 'data-testid': 'instagram-member' }}
                fullWidth
                label='Link de Usuario en Instagram'
                placeholder='@John_Doe'
                {...register(`channels.${getChannelIndexByType('instagram')}.content`)}
                error={!!(errors.channels as any)?.[getChannelIndexByType('instagram')]?.content}
                helperText={(errors.channels as any)?.[getChannelIndexByType('instagram')]?.content?.message}
                sx={{ marginTop: 2 }}
              />
            </Grid>

            <div className='mt-5 ml-5 flex gap-5'>
              <Button
                data-testid='guardar-member'
                variant='contained'
                type='submit'
                disabled={creating || creating1 || updating || updating1}
              >
                {creating || creating1 || updating || updating1 ? (
                  <CircularProgress size={24} color='inherit' />
                ) : (
                  'Guardar'
                )}
              </Button>
              <Button
                variant='outlined'
                color='error'
                onClick={() => {
                  handleClose()
                }}
              >
                Cancelar
              </Button>
            </div>
          </Grid>
        </DialogContent>
      </form>
    </Dialog>
  )
}

export default AdicionarMiembroDialog
