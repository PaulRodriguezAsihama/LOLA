import CustomTextField from '@/@core/components/mui/TextField'
import { useUpdateCompanyMutation } from '@/peticiones/company'
import { Chanel, Companie } from '@/types/types'
import { Button, Divider, Grid, InputAdornment, Typography } from '@mui/material'
import { toast } from 'react-toastify'
import CompanyImage from '@/components/pasos/ImagenCompañia'
import AddMember from '../../../../components/pasos/añadirMiembro'
import classnames from 'classnames'
import OpenDialogOnElementClick from '@/components/dialogs/OpenDialogOnElementClick'
import AñadirMapaDialog from '@/components/dialogs/añadir-mapa'
import { useForm } from 'react-hook-form'

type IProps = {
  initialValues?: {
    createdAt: string
    updatedAt: string
    id: string
    headerTitle: string | null
    headerSubtitle: string | null
    descrTitle: string | null
    descrSubtitle: string | null
    descrVideoLink: string | null
    auditsDescription: string | null
    newsSubtitle: string | null
    tags: string[]
    recoveryWallet: string | null
    paymentWallet: string | null
    isPermanent: boolean
    state: string
    isCorrect: boolean
    colorPaletteId: string | null
    fontId: string | null
    companyId: string
    company: Companie
  }
}

type FormValues = {
  name: string
  description: string
  teamDescription: string
  channels: Chanel[]
  locations: any
  nothing: string
}

const channelTypes = ['email', 'phone', 'linkedin', 'facebook', 'twitter', 'instagram']
export const Step1 = ({ initialValues }: IProps) => {
  const {
    mutate: updateCompany
    // isLoading: updating
  } = useUpdateCompanyMutation()
  const isReadOnly = initialValues?.state !== 'draft' && initialValues?.state !== 'inPostRequest';
  const defaultValues: FormValues = {
    name: '',
    description: '',
    teamDescription: '',
    channels: channelTypes.map(type => ({ type, content: '' })),
    locations: {
      latitude: 0,
      longitude: 0,
      address: ''
    },
    nothing: ''
  }

  const getInitialValues = (initialValues?: IProps['initialValues']) => {
    if (!initialValues) {
      return defaultValues
    }
    const channels = channelTypes.map(type => {
      const channelData = initialValues.company?.channels?.find(ch => ch.type === type)
      return { type, content: channelData?.content || '' }
    })
    return {
      ...defaultValues,
      name: initialValues.company?.name || '',
      description: initialValues.company?.description || '',
      teamDescription: initialValues.company?.teamDescription || '',
      channels
    }
  }
  const {
    register,
    // handleSubmit,
    // control,
    watch,
    // reset,
    formState: { errors }
  } = useForm<FormValues>({
    //@ts-ignore
    defaultValues: getInitialValues(initialValues)
  })

  const companyId = initialValues?.company?.id

  const handlePatchField = (fieldName: keyof FormValues) => {
    if (!companyId) return
    const value = watch(fieldName)
    updateCompany({ id: companyId, [fieldName]: value })
  }

  const handlePatchChannel = (type: string) => {
    if (!companyId) return

    const channels = watch('channels')
    const updatedChannel = channels.find(ch => ch.type === type)

    if (updatedChannel) {
      const updatedChannels = channels
        .filter(channel => channel.content.trim() !== '')
        .map(channel => {
          if (channel.type === type) {
            return updatedChannel
          }
          return channel
        })

      updateCompany({ id: companyId, channels: updatedChannels })
    }
  }

  const getChannelIndexByType = (type: string) => {
    const channels = watch('channels')
    return channels.findIndex(ch => ch.type === type)
  }

  return (
    <>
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
        {/* Añadir nombre de la empresa */}
        <Typography variant='h6' fontWeight='bold' sx={{ alignSelf: 'start', marginTop: 0 }}>
          Nombre de la Empresa o Emprendimiento
        </Typography>
        <CustomTextField
          inputProps={{ 'data-testid': 'nombre-empresa' }}
          fullWidth
          placeholder='Señalar el nombre de la empresa'
          {...register('name', {
            minLength: { value: 2, message: 'El nombre debe tener al menos 2 caracteres.' },
            maxLength: { value: 64, message: 'El nombre debe tener máximo 64 caracteres.' },
            validate: value => value.trim().length > 0 || 'El nombre no debe ser solo espacios en blanco.',
            onBlur: () => {
              const value = watch('name')
              if (!value.trim()) {
                toast.error('El nombre no debe ser solo espacios en blanco.')
              } else if (value.trim().length < 2) {
                toast.error('El nombre debe tener al menos 2 caracteres.')
              } else if (value.trim().length > 64) {
                toast.error('El nombre debe tener máximo 64 caracteres.')
              } else {
                handlePatchField('name')
              }
            }
          })}
          error={!!errors.name}
          helperText={errors.name?.message}
          sx={{ marginTop: 2 }}
          readOnly ={isReadOnly}
        />
        {/* Añadir Subittulo */}
        <Typography variant='h6' fontWeight='bold' sx={{ alignSelf: 'start', marginTop: 4 }}>
          Subtítulo descriptivo de la Empresa
        </Typography>
        <CustomTextField
          inputProps={{ 'data-testid': 'subtitulo-empresa' }}
          fullWidth
          multiline
          rows={3}
          placeholder='Inserte una descripción breve sobre la Empresa, que sea persuasiva respecto de su visión y misión.'
          {...register('description', {
            onBlur: () => {
              const value = watch('description')
              if (!value.trim()) {
                toast.error('El subtítulo no debe ser solo espacios en blanco.')
              } else if (value.trim().length < 1) {
                toast.error('El subtítulo debe tener al menos 1 caracter.')
              } else if (value.trim().length > 600) {
                toast.error('El subtítulo debe tener máximo 600 caracteres.')
              } else {
                handlePatchField('description')
              }
            }
          })}
          error={!!errors.description}
          helperText={errors.description?.message}
          sx={{ marginTop: 2 }}
          readOnly ={isReadOnly}
        />
      </Grid>
      {/* Añadir imagen de acerca de nosotros */}
      <Grid item xs={12} sm={6}>
        <CompanyImage
          labelName={'Foto de Acerca de Nosotros'}
          subtitle='Se permiten archivos en formato JPG o PNG. Para un mejor resultado se sugiere un tamaño de 350×350 px y un peso máximo de 5 MB.'
          type={'aboutUsImage'}
          readOnly ={isReadOnly}
          id={companyId}
          values={initialValues?.company?.companyFileStorages}
          data_testidSubir='subir-foto-acercaDe'
          data_testidEliminar='eliminar-foto-acercaDe'
        />
      </Grid>
      <Divider
        sx={{
          marginTop: 4,
          marginLeft: 8,
          marginRight: 8,
          borderColor: '#e0e0e0',
          borderWidth: '1px',
          width: '90%'
        }}
      />
      {/* Parte de nuestro equipo */}
      <Grid item xs={12} sm={6}>
        <Typography variant='h6' fontWeight='bold' sx={{ alignSelf: 'start', marginTop: 2 }}>
          Nuestro Equipo
        </Typography>
        <CustomTextField
          inputProps={{ 'data-testid': 'equipo-descripcion' }}
          fullWidth
          multiline
          rows={2}
          placeholder='Inserte un mensaje que describa el espíritu del equipo detrás del proyecto.'
          {...register('teamDescription', {
            onBlur: () => {
              const value = watch('teamDescription')
              if (!value.trim()) {
                toast.error('La descripción no debe ser solo espacios en blanco.')
              } else if (value.trim().length < 1) {
                toast.error('La descripción debe tener al menos 1 caracter.')
              } else if (value.trim().length > 255) {
                toast.error('La descripción debe tener máximo 255 caracteres.')
              } else {
                handlePatchField('teamDescription')
              }
            }
          })}
          error={!!errors.teamDescription}
          helperText={errors.teamDescription?.message}
          sx={{ marginTop: 2 }}
          readOnly ={isReadOnly}
        />
      </Grid>
      {/* Miembros para adicionar */}
      <Grid item xs={12} sm={6}>
        <AddMember labelName={'Adicionar Miembro'} data={initialValues} />
        {}
      </Grid>
      <Divider
        sx={{
          marginTop: 4,
          marginLeft: 8,
          marginRight: 8,
          borderColor: '#e0e0e0',
          borderWidth: '1px',
          width: '90%'
        }}
      />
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
        {/* Contactenos */}
        <Typography variant='h6' fontWeight='bold' sx={{ alignSelf: 'start', marginTop: 2 }}>
          Contáctenos
        </Typography>

        <Grid container alignItems='center' spacing={2} sx={{ marginTop: 2 }}>
          <Grid item>
            <i className={classnames('tabler-mail', 'text-primary text-[1.5rem]')} />
          </Grid>
          <Grid item xs>
            <CustomTextField
              inputProps={{ 'data-testid': 'email-empresa' }}
              fullWidth
              readOnly ={isReadOnly}
              placeholder='Inserte el correo de contacto de la empresa'
              {...register(`channels.${getChannelIndexByType('email')}.content`, {
                pattern: {
                  value: /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/,
                  message: 'Debe ser un email válido.'
                }
              })}
              error={!!errors.channels?.[getChannelIndexByType('email')]?.content}
              helperText={errors.channels?.[getChannelIndexByType('email')]?.content?.message}
              InputProps={{
                endAdornment: (
                  <InputAdornment
                    position='end'
                    sx={{
                      paddingLeft: '8px',
                      borderLeft: '1px solid',
                      borderColor: 'divider',
                      height: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    <Button
                      variant='text'
                      size='small'
                      data-testid='guardar-email'
                      onClick={() => {
                        const value = watch(`channels.${getChannelIndexByType('email')}.content`)
                        if (value.trim().length > 255) {
                          toast.error('El correo no debe exceder los 255 caracteres.')
                        } else if (!/^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(value.trim())) {
                          toast.error('Debe ser un email válido.')
                        } else {
                          handlePatchChannel('email')
                          toast.success('Correo actualizado correctamente.')
                        }
                      }}
                      sx={{
                        minWidth: 'auto',
                        padding: '4px 8px',
                        textTransform: 'none',
                        fontSize: '0.875rem'
                      }}
                    >
                      Guardar
                    </Button>
                  </InputAdornment>
                )
              }}
            />
          </Grid>
        </Grid>
        {/* telefono */}
        <Grid container alignItems='center' spacing={2} sx={{ marginTop: 2 }}>
          <Grid item>
            <i className={classnames('tabler-phone', 'text-primary text-[1.5rem]')} />
          </Grid>

          <Grid item xs>
            <CustomTextField
              inputProps={{ 'data-testid': 'telefono-empresa' }}
              fullWidth
              readOnly ={isReadOnly}
              allowPhoneChars
              placeholder='Inserte el teléfono de contacto de la empresa'
              {...register(`channels.${getChannelIndexByType('phone')}.content`, {
                pattern: {
                  value: /^[0-9+\s]+$/,
                  message: 'El número de teléfono es inválido. Solo se permiten números, "+" y espacios.'
                },
                validate: value =>
                  !value ||
                  (value.length >= 8 && value.length <= 15) ||
                  'El número de teléfono debe tener entre 8 y 15 dígitos.'
              })}
              error={!!errors.channels?.[getChannelIndexByType('phone')]?.content}
              helperText={errors.channels?.[getChannelIndexByType('phone')]?.content?.message}
              InputProps={{
                endAdornment: (
                  <InputAdornment
                    position='end'
                    sx={{
                      paddingLeft: '8px',
                      borderLeft: '1px solid',
                      borderColor: 'divider',
                      height: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    <Button
                      variant='text'
                      size='small'
                      data-testid='guardar-telefono'
                      onClick={() => {
                        const value = watch(`channels.${getChannelIndexByType('phone')}.content`)
                        const regexPhone = /^[0-9+\s]+$/
                        if (!regexPhone.test(value)) {
                          toast.error('El número de teléfono es inválido. Solo se permiten números, "+" y espacios.')
                        } else if (value.length < 8 || value.length > 15) {
                          toast.error('El número de teléfono debe tener entre 8 y 15 dígitos.')
                        } else {
                          handlePatchChannel('phone')
                          toast.success('Número de teléfono actualizado correctamente.')
                        }
                      }}
                      sx={{
                        minWidth: 'auto',
                        padding: '4px 8px',
                        textTransform: 'none',
                        fontSize: '0.875rem'
                      }}
                    >
                      Guardar
                    </Button>
                  </InputAdornment>
                )
              }}
            />
          </Grid>
        </Grid>
        {/* localizacion */}
        <Grid container alignItems='center' spacing={2} sx={{ marginTop: 2 }}>
          <Grid item>
            <i className={classnames('tabler-live-view', 'text-primary text-[1.5rem]')} />
          </Grid>

          <Grid item xs>
            <OpenDialogOnElementClick
              element={Button}
              disableButton ={isReadOnly}
              elementProps={{
                variant: 'contained',
                color: 'primary',
                children: 'Ubicar localización',
                'aria-label': 'Otorgar verificacion del Usuario'
              }}
              dialog={AñadirMapaDialog}
              dialogProps={{
                data: {
                  id: companyId,
                  location: initialValues?.company?.locations || {
                    latitude: 0,
                    longitude: 0,
                    address: ''
                  },
                  company: true,
                  
                }
              }}
              data_testid='ubicar-localizacion'
            />
          </Grid>
        </Grid>
      </Grid>
      {/* imagen de la compañia */}
      <Grid item xs={12} sm={6}>
        <CompanyImage
        readOnly ={isReadOnly}
          labelName={'Foto general de Contactos'}
          type={'contactsImage'}
          subtitle='Se permiten archivos en formato JPG o PNG. Para un mejor resultado se sugiere un tamaño de 530×500 px y un peso máximo de 5 MB.'
          id={companyId}
          values={initialValues?.company?.companyFileStorages}
          data_testidSubir='subir-foto-contactos'
          data_testidEliminar='eliminar-foto-contactos'
        />
      </Grid>
      <Divider
        sx={{
          marginTop: 4,
          marginLeft: 8,
          marginRight: 8,
          borderColor: '#e0e0e0',
          borderWidth: '1px',
          width: '90%'
        }}
      />
      {/* redes sociales */}
      <Grid item xs={12}>
        <Typography variant='h6' fontWeight='bold' sx={{ alignSelf: 'start' }}>
          Redes Sociales
        </Typography>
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
          inputProps={{ 'data-testid': 'linkedin-empresa' }}
          fullWidth
          readOnly ={isReadOnly}
          label='Link de Perfil de LinkedIn'
          placeholder='www.linkedin.com/in/john-doe/'
          {...register(`channels.${getChannelIndexByType('linkedin')}.content`, {
            pattern: {
              value: /^(https?:\/\/)?([\w-]+\.)+[\w-]+(\/[\w-]*)*\/?$/,
              message: 'Debe ser un enlace válido (por ejemplo, https://example.com).'
            },
            onBlur: e => {
              const value = e.target.value
              const regexUrl = /^(https?:\/\/)?([\w-]+\.)+[\w-]+(\/[\w\-./?%&=]*)?(\?.*)?$/
              if (value.length > 255) {
                toast.error('El enlace no debe exceder los 255 caracteres.')
              } else if (value && !regexUrl.test(value)) {
                toast.error('Debe ser un enlace válido.')
              } else {
                handlePatchChannel('linkedin')
              }
            }
          })}
          error={!!errors.channels?.[getChannelIndexByType('linkedin')]?.content}
          helperText={errors.channels?.[getChannelIndexByType('linkedin')]?.content?.message}
          sx={{ marginTop: 2 }}
        />
        <CustomTextField
          inputProps={{ 'data-testid': 'twitter-empresa' }}
          fullWidth
          readOnly ={isReadOnly}
          label='Nombre de Usuario en X'
          placeholder='@John_Doe'
          {...register(`channels.${getChannelIndexByType('twitter')}.content`, {
            pattern: {
              value: /^(https?:\/\/)?([\w-]+\.)+[\w-]+(\/[\w-]*)*\/?$/,
              message: 'Debe ser un enlace válido (por ejemplo, https://example.com).'
            },
            onBlur: e => {
              const value = e.target.value
              const regexUrl = /^(https?:\/\/)?([\w-]+\.)+[\w-]+(\/[\w\-./?%&=]*)?(\?.*)?$/
              if (value.length > 255) {
                toast.error('El enlace no debe exceder los 255 caracteres.')
              } else if (value && !regexUrl.test(value)) {
                toast.error('Debe ser un enlace válido.')
              } else {
                handlePatchChannel('twitter')
              }
            }
          })}
          error={!!errors.channels?.[getChannelIndexByType('twitter')]?.content}
          helperText={errors.channels?.[getChannelIndexByType('twitter')]?.content?.message}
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
          inputProps={{ 'data-testid': 'facebook-empresa' }}
          fullWidth
          readOnly ={isReadOnly}
          label='Link Usuario en Facebook'
          placeholder='John Doe   '
          {...register(`channels.${getChannelIndexByType('facebook')}.content`, {
            onBlur: e => {
              const value = e.target.value
              const regexUrl = /^(https?:\/\/)?([\w-]+\.)+[\w-]+(\/[\w\-./?%&=]*)?(\?.*)?$/
              if (value.length > 255) {
                toast.error('El enlace no debe exceder los 255 caracteres.')
              } else if (value && !regexUrl.test(value)) {
                toast.error('Debe ser un enlace válido.')
              } else {
                handlePatchChannel('facebook')
              }
            }
          })}
          error={!!errors.channels?.[getChannelIndexByType('facebook')]?.content}
          helperText={errors.channels?.[getChannelIndexByType('facebook')]?.content?.message}
          sx={{ marginTop: 2 }}
        />

        <CustomTextField
          inputProps={{ 'data-testid': 'instagram-empresa' }}
          fullWidth
          readOnly ={isReadOnly}
          label='Link de Usuario en Instagram'
          placeholder='@John_Doe'
          {...register(`channels.${getChannelIndexByType('instagram')}.content`, {
            onBlur: e => {
              const value = e.target.value
              const regexUrl = /^(https?:\/\/)?([\w-]+\.)+[\w-]+(\/[\w\-./?%&=]*)?(\?.*)?$/
              if (value.length > 255) {
                toast.error('El enlace no debe exceder los 255 caracteres.')
              } else if (value && !regexUrl.test(value)) {
                toast.error('Debe ser un enlace válido.')
              } else {
                handlePatchChannel('instagram')
              }
            }
          })}
          error={!!errors.channels?.[getChannelIndexByType('instagram')]?.content}
          helperText={errors.channels?.[getChannelIndexByType('instagram')]?.content?.message}
          sx={{ marginTop: 2 }}
        />
      </Grid>
      <Divider
        sx={{
          marginTop: 8,
          marginLeft: 8,
          marginRight: 8,
          borderColor: 'divider',
          borderWidth: '1px',
          width: '90%'
        }}
      />
    </>
  )
}
