import CustomTextField from '@/@core/components/mui/TextField'
// import { useUpdateCompanyMutation } from '@/peticiones/company'
import { Companie } from '@/types/types'
import { Button, Divider, FormControlLabel, Grid, Radio, RadioGroup, Typography, useMediaQuery } from '@mui/material'

import classnames from 'classnames'
import OpenDialogOnElementClick from '@/components/dialogs/OpenDialogOnElementClick'
import AñadirMapaDialog from '@/components/dialogs/añadir-mapa'
import { useForm } from 'react-hook-form'
import { useTheme } from '@mui/material/styles'
import { useFontsQuery, usePaletteQuery, useUpdateProjectMutation } from '@/peticiones/projects'
import SeleccionarColorDialog from '@/components/dialogs/seleccion-colores'
import SeleccionarLetrasDialog from '@/components/dialogs/seleccion-letras'
import { toast } from 'react-toastify'
import ProjectImage from '../../../../components/pasos/ImagenProyecto'
import PaperProject from '../../../../components/pasos/subirPaper'
import AdicionarDocumentos from '@/components/pasos/añadirDocumentos'
import AdicionarRoadMaps from '@/components/pasos/añadirRoadmap'
import AñadirAudits from '@/components/pasos/AñadirAudits'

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
  headerTitle: string
  headerSubtitle: string
  descrTitle: string
  descrSubtitle: string
  descrVideoLink: string
  isPermanent: boolean
  auditsDescription: string
  newsSubtitle: string
  colorPaletteId: string
  fontId: string
  locations: any
}

// const channelTypes = ['email', 'phone', 'linkedin', 'facebook', 'twitter', 'instagram']
export const Step2 = ({ initialValues }: any) => {
  const isReadOnly = initialValues?.state !== 'draft' && initialValues?.state !== 'inPostRequest'
  const {
    mutate: updateProject
    // isLoading: updating
  } = useUpdateProjectMutation()

  const {
    paletteData
    // isLoading
    // error
  } = usePaletteQuery({
    // parent: null,
  })

  const {
    fontkindData
    // isLoading:fontLoading
    // error
  } = useFontsQuery({
    // parent: null,
  })

  // console.log(paletteData)
  // console.log(fontkindData)

  const defaultValues: FormValues = {
    headerTitle: '',
    headerSubtitle: '',
    descrTitle: '',
    descrSubtitle: '',
    descrVideoLink: '',
    isPermanent: false,
    auditsDescription: '',
    newsSubtitle: '',
    colorPaletteId: '',
    fontId: '',
    locations: {
      latitude: 0,
      longitude: 0,
      address: ''
    }
  }

  const getInitialValues = (initialValues?: IProps['initialValues']) => {
    if (!initialValues) {
      return defaultValues
    }

    return {
      ...defaultValues,
      headerTitle: initialValues?.headerTitle || '',
      headerSubtitle: initialValues?.headerSubtitle || '',
      descrTitle: initialValues?.descrTitle || '',
      descrSubtitle: initialValues?.descrSubtitle || '',
      descrVideoLink: initialValues?.descrVideoLink || '',
      isPermanent: initialValues?.isPermanent || false,
      auditsDescription: initialValues?.auditsDescription || '',
      newsSubtitle: initialValues?.newsSubtitle || '',
      colorPaletteId: initialValues?.colorPaletteId || '',
      fontId: initialValues?.fontId || ''
    }
  }
  const {
    register,
    // handleSubmit,
    // control,
    watch,
    // reset,
    setValue,
    formState: { errors }
  } = useForm<FormValues>({
    //@ts-ignore
    defaultValues: getInitialValues(initialValues)
  })

  const id = initialValues?.id

  const handlePatchField = (fieldName: keyof FormValues) => {
    if (!id) return
    const value = watch(fieldName)
    updateProject({ id: id, [fieldName]: value })
  }

  // Actualiza un canal específico
  // const handlePatchChannel = (type: string) => {
  //   if (!companyId) return

  //   const channels = watch('channels')
  //   const updatedChannel = channels.find(ch => ch.type === type)

  //   if (updatedChannel) {
  //     const updatedChannels = channels
  //       .filter(channel => channel.content.trim() !== '')
  //       .map(channel => {
  //         if (channel.type === type) {
  //           return updatedChannel
  //         }
  //         return channel
  //       })

  //     updateCompany({ id: companyId, channels: updatedChannels })
  //   }
  // }

  // const getChannelIndexByType = (type: string) => {
  //   const channels = watch('channels')
  //   return channels.findIndex(ch => ch.type === type)
  // }
  const theme = useTheme()
  const isSmallScreen = useMediaQuery(theme.breakpoints.down('md'))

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
        <Typography variant='h6' fontWeight='bold' sx={{ alignSelf: 'start' }}>
          Título de Proyecto
        </Typography>
        <CustomTextField
          inputProps={{ 'data-testid': 'titulo-proyecto' }}
          fullWidth
          readOnly={isReadOnly}
          placeholder='Título de Proyecto que implique que es una ICO'
          {...register('headerTitle', {
            minLength: { value: 2, message: 'El título debe tener al menos 2 caracteres.' },
            maxLength: { value: 64, message: 'El título debe tener máximo 64 caracteres.' },
            validate: value => value.trim().length > 0 || 'El título no debe ser solo espacios en blanco.',
            onBlur: () => {
              const value = watch('headerTitle')
              if (!value.trim()) {
                toast.error('El título del proyecto no debe ser solo espacios en blanco.')
              } else if (value.trim().length < 2) {
                toast.error('El título del proyecto debe tener al menos 2 caracteres.')
              } else if (value.trim().length > 64) {
                toast.error('El título del proyecto debe tener máximo 64 caracteres.')
              } else {
                handlePatchField('headerTitle')
              }
            }
          })}
          error={!!errors.headerTitle}
          helperText={errors.headerTitle?.message}
          sx={{ marginTop: 0 }}
        />
        <Typography variant='h6' fontWeight='bold' sx={{ alignSelf: 'start', marginTop: 4 }}>
          Subtítulo de Proyecto
        </Typography>
        <CustomTextField
          inputProps={{ 'data-testid': 'subtitulo-proyecto' }}
          fullWidth
          readOnly={isReadOnly}
          multiline
          rows={3}
          placeholder='Inserte una descripción breve sobre la Empresa, que sea persuasiva respecto de su visión y misión.'
          {...register('headerSubtitle', {
            minLength: { value: 2, message: 'El subtítulo debe tener al menos 2 caracteres.' },
            maxLength: { value: 256, message: 'El subtítulo debe tener máximo 256 caracteres.' },
            validate: value => value.trim().length > 0 || 'El subtítulo no debe ser solo espacios en blanco.',
            onBlur: () => {
              const value = watch('headerSubtitle')
              if (!value.trim()) {
                toast.error('El subtítulo del proyecto no debe ser solo espacios en blanco.')
              } else if (value.trim().length < 2) {
                toast.error('El subtítulo del proyecto debe tener al menos 2 caracteres.')
              } else if (value.trim().length > 256) {
                toast.error('El subtítulo del proyecto debe tener máximo 256 caracteres.')
              } else {
                handlePatchField('headerSubtitle')
              }
            }
          })}
          error={!!errors.headerSubtitle}
          helperText={errors.headerSubtitle?.message}
          sx={{ marginTop: 2 }}
        />
        <Grid container alignItems='start' spacing={2} sx={{ marginTop: 4 }}>
          <Grid item xs>
            <OpenDialogOnElementClick
              element={Button}
              disableButton={isReadOnly}
              elementProps={{
                variant: 'contained',
                color: 'primary',
                children: 'Ubicar localización',
                'aria-label': 'Otorgar verificacion del Usuario'
              }}
              dialog={AñadirMapaDialog}
              dialogProps={{
                data: {
                  id: id,
                  location: initialValues?.locations || {
                    latitude: 0,
                    longitude: 0,
                    address: ''
                  },
                  company: false
                }
              }}
              data_testid='ubicar-localizacion-proyecto'
            />
          </Grid>
        </Grid>
      </Grid>
      <Grid item xs={12} sm={6}>
        <ProjectImage
          labelName={'Foto de Cabecera'}
          subtitle='Se permiten archivos en formato JPG o PNG. Para un mejor resultado se sugiere un tamaño de 350×350 px y un peso máximo de 5 MB.'
          type={'headerImage'}
          id={id}
          readOnly={isReadOnly}
          values={initialValues?.projectFileStorages}
          data_testidSubir='subir-foto-cabecera'
          data_testidEliminar='eliminar-foto-cabecera'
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
      <Grid item xs={12} sm={6}>
        <Typography sx={{ marginTop: 4 }} variant='h6' color='primary'>
          ¿De qué trata el Proyecto?
        </Typography>
        <Grid
          item
          xs={12}
          sx={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'start',
            height: '100%'
          }}
        >
          <Typography variant='h6' fontWeight='bold' sx={{ alignSelf: 'start' }}>
            Título que describa el Proyecto
          </Typography>
          <CustomTextField
            inputProps={{ 'data-testid': 'titulo-descripcion-proyecto' }}
            fullWidth
            readOnly={isReadOnly}
            placeholder='Título que describa brevemente de qué trata el Proyecto.'
            {...register('descrTitle', {
              minLength: { value: 2, message: 'El título que describa debe tener al menos 2 caracteres.' },
              maxLength: { value: 64, message: 'El título que describa debe tener máximo 64 caracteres.' },
              validate: value =>
                value.trim().length > 0 || 'El título que describa no debe ser solo espacios en blanco.',
              onBlur: () => {
                const value = watch('descrTitle')
                if (!value.trim()) {
                  toast.error('El título que describa el proyecto no debe ser solo espacios en blanco.')
                } else if (value.trim().length < 2) {
                  toast.error('El título que describa el proyecto debe tener al menos 2 caracteres.')
                } else if (value.trim().length > 64) {
                  toast.error('El título que describa el proyecto debe tener máximo 64 caracteres.')
                } else {
                  handlePatchField('descrTitle')
                }
              }
            })}
            error={!!errors.descrTitle}
            helperText={errors.descrTitle?.message}
            sx={{ marginTop: 0 }}
          />
          <Typography variant='h6' fontWeight='bold' sx={{ alignSelf: 'start', marginTop: 4 }}>
            Subtítulo de Proyecto
          </Typography>
          <CustomTextField
            inputProps={{ 'data-testid': 'subtitulo-descripcion-proyecto' }}
            fullWidth
            multiline
            rows={3}
            readOnly={isReadOnly}
            placeholder='Escriba la descripción del proyecto, a qué se dedica, qué es el proyecto que sea llamativo y convincente para el inversor.'
            {...register('descrSubtitle', {
              minLength: { value: 2, message: 'El subtítulo que describa debe tener al menos 2 caracteres.' },
              maxLength: { value: 256, message: 'El subtítulo que describa debe tener máximo 256 caracteres.' },
              validate: value =>
                value.trim().length > 0 || 'El subtítulo que describa no debe ser solo espacios en blanco.',
              onBlur: () => {
                const value = watch('descrSubtitle')
                if (!value.trim()) {
                  toast.error('El subtítulo que describa el proyecto no debe ser solo espacios en blanco.')
                } else if (value.trim().length < 2) {
                  toast.error('El subtítulo que describa el proyecto debe tener al menos 2 caracteres.')
                } else if (value.trim().length > 256) {
                  toast.error('El subtítulo que describa el proyecto debe tener máximo 256 caracteres.')
                } else {
                  handlePatchField('descrSubtitle')
                }
              }
            })}
            error={!!errors.descrSubtitle}
            helperText={errors.descrSubtitle?.message}
            sx={{ marginTop: 2 }}
          />
          <Typography variant='h6' fontWeight='bold' sx={{ alignSelf: 'start', marginTop: 2 }}>
            Subir White Paper
          </Typography>
          <Typography variant='h6' fontWeight='bold' sx={{ alignSelf: 'start', marginTop: 4 }}>
            <PaperProject
              type={'paper'}
              id={id}
              readOnly={isReadOnly}
              values={initialValues?.projectFileStorages?.find((item: any) => item.tag === 'paper')}
              data_testidSubir='subir-doc-paper'
            />
          </Typography>
        </Grid>
      </Grid>
      <Grid item xs={12} sm={6}>
        <Grid
          item
          xs={12}
          sx={{
            display: 'flex',
            flexDirection: 'column',
            marginTop: isSmallScreen ? 2 : 12
          }}
        >
          <Typography variant='h6' fontWeight='bold' sx={{ alignSelf: 'start', marginTop: 2 }}>
            Tipo de proyecto
          </Typography>
          <RadioGroup
            row
            name='isPermanent'
            data-testid='radio-proyecto'
            value={watch('isPermanent') === true ? 'true' : watch('isPermanent') === false ? 'false' : ''}
            onChange={e => {
              const booleanValue = e.target.value === 'true'
              setValue('isPermanent', booleanValue)
              handlePatchField('isPermanent')
            }}
          >
            <FormControlLabel
              value='false'
              control={
                <Radio
                  disabled={isReadOnly}
                  inputProps={
                    { 'data-testid': 'data_radio-tipo-temporal' } as React.InputHTMLAttributes<HTMLInputElement>
                  }
                />
              }
              label='Temporal'
            />
            <FormControlLabel
              value='true'
              control={
                <Radio
                  disabled={isReadOnly}
                  inputProps={
                    { 'data-testid': 'data_radio-tipo-perpetuo' } as React.InputHTMLAttributes<HTMLInputElement>
                  }
                />
              }
              label='Perpetuo'
            />
          </RadioGroup>

          <Typography variant='h6' fontWeight='bold' sx={{ alignSelf: 'start', marginTop: 2 }}>
            Video de descripción
          </Typography>
          <Grid container alignItems='center' spacing={2} sx={{ marginTop: 2 }}>
            <Grid item>
              <i className={classnames('tabler-link', 'text-primary text-[1.5rem]')} />
            </Grid>
            <Grid item xs>
              <CustomTextField
                readOnly={isReadOnly}
                fullWidth
                inputProps={{ 'data-testid': 'link-video' }}
                placeholder='https://www.youtube.com/'
                {...register('descrVideoLink', {
                  minLength: { value: 2, message: 'El link del video debe tener al menos 2 caracteres.' },
                  maxLength: { value: 256, message: 'El link del video debe tener máximo 256 caracteres.' },
                  validate: value => {
                    if (!value.trim()) {
                      return 'El link del video no debe ser solo espacios en blanco.'
                    }
                    const youtubeRegex = /^(https?:\/\/)?(www\.)?(youtube\.com(\/.*)?|youtu\.be(\/.*)?)$/

                    // const youtubeRegex = /^(https?:\/\/)?(www\.)?(youtube\.com|youtu\.be)\/.+$/
                    if (!youtubeRegex.test(value)) {
                      return 'El link ingresado no es un enlace válido de YouTube.'
                    }
                    return true
                  },

                  onBlur: () => {
                    const value = watch('descrVideoLink')
                    if (!value.trim()) {
                      toast.error('El link del video del proyecto no debe ser solo espacios en blanco.')
                    } else if (value.trim().length < 2) {
                      toast.error('El link del video del proyecto debe tener al menos 2 caracteres.')
                    } else if (value.trim().length > 256) {
                      toast.error('El link del video del proyecto debe tener máximo 256 caracteres.')
                    } else if (!/^(https?:\/\/)?(www\.)?(youtube\.com(\/.*)?|youtu\.be(\/.*)?)$/.test(value)) {
                      toast.error('El link ingresado no es un enlace válido de YouTube.')
                    } else {
                      handlePatchField('descrVideoLink')
                    }
                  }
                })}
                error={!!errors.descrVideoLink}
                helperText={errors.descrVideoLink?.message}
                sx={{ marginTop: 0 }}
              />
            </Grid>
          </Grid>
        </Grid>
      </Grid>
      <Divider
        sx={{
          marginTop: 8,
          marginLeft: 8,
          marginRight: 8,
          borderColor: '#e0e0e0',
          borderWidth: '1px',
          width: '90%'
        }}
      />
      <Grid item xs={12} sm={6}>
        <AdicionarDocumentos
          readOnly={isReadOnly}
          type={'addDocuments'}
          id={id}
          data_testidSubir='subir-documentos-adicionales'
          values={initialValues?.projectFileStorages?.filter((item: any) => item.tag === 'addDocuments')}
          data_testidAbrir='abrir-dialog-adicionales'
          data_testidEliminar='eliminar-documentos-adicionales'
        />
      </Grid>
      <Grid item xs={12} sm={6}>
        <AdicionarRoadMaps
          readOnly={isReadOnly}
          id={initialValues?.campaigns?.[0]?.id}
          data_testidSubir='subir-roadmap'
          values={initialValues?.campaigns?.[0]?.milestones}
          data_testidAbrir='abrir-dialog-roadmpap'
          data_testidEliminar='eliminar-roadmap'
        />
      </Grid>
      <Divider
        sx={{
          marginTop: 8,
          marginLeft: 8,
          marginRight: 8,
          borderColor: '#e0e0e0',
          borderWidth: '1px',
          width: '90%'
        }}
      />
      <Grid item xs={12}>
        <Typography variant='h6' fontWeight='bold' sx={{ alignSelf: 'start' }} color='primary'>
          Nuestros Audits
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
        <Typography variant='h6' fontWeight='bold' sx={{ alignSelf: 'start' }}>
          Subtítulo de la sección Audits
        </Typography>
        <CustomTextField
          fullWidth
          readOnly={isReadOnly}
          inputProps={{ 'data-testid': 'subtitulo-seccion-audits' }}
          multiline
          rows={3}
          {...register('auditsDescription', {
            minLength: { value: 2, message: 'El subtítulo de audits debe tener al menos 2 caracteres.' },
            maxLength: { value: 256, message: 'El subtítulo de audits debe tener máximo 256 caracteres.' },
            validate: value => value.trim().length > 0 || 'El subtítulo de audits no debe ser solo espacios en blanco.',
            onBlur: () => {
              const value = watch('auditsDescription')
              if (!value.trim()) {
                toast.error('El subtítulo de audits del proyecto no debe ser solo espacios en blanco.')
              } else if (value.trim().length < 2) {
                toast.error('El subtítulo de audits del proyecto debe tener al menos 2 caracteres.')
              } else if (value.trim().length > 256) {
                toast.error('El subtítulo de audits del proyecto debe tener máximo 256 caracteres.')
              } else {
                handlePatchField('auditsDescription')
              }
            }
          })}
          error={!!errors.auditsDescription}
          helperText={errors.auditsDescription?.message}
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
          alignItems: 'start',
          justifyContent: 'start',
          textAlign: 'start',
          height: '100%'
        }}
      >
        <AñadirAudits
          type={'audit'}
          readOnly={isReadOnly}
          id={id}
          data_testidSubir='subir-audit'
          data_testidAbrir='abrir-dialog-audit'
          data_testidEliminar='eliminar-audit'
          values={initialValues?.audits}
        />
      </Grid>
      <Divider
        sx={{
          marginTop: 8,
          marginLeft: 8,
          marginRight: 8,
          borderColor: '#e0e0e0',
          borderWidth: '1px',
          width: '90%'
        }}
      />
      <Grid item xs={12}>
        <Typography variant='h6' fontWeight='bold' sx={{ alignSelf: 'start' }} color='primary'>
          Sección Noticias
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
        <Typography variant='h6' fontWeight='bold' sx={{ alignSelf: 'start', marginTop: 2 }}>
          Subtítulo de la sección noticias
        </Typography>
        <CustomTextField
          fullWidth
          readOnly={isReadOnly}
          inputProps={{ 'data-testid': 'subtitulo-seccion-noticias' }}
          multiline
          rows={3}
          placeholder='Escriba un subtitulo general para la sección noticias '
          {...register('newsSubtitle', {
            minLength: { value: 2, message: 'El subtítulo de noticias debe tener al menos 2 caracteres.' },
            maxLength: { value: 256, message: 'El subtítulo de noticias debe tener máximo 256 caracteres.' },
            validate: value =>
              value.trim().length > 0 || 'El subtítulo de noticias no debe ser solo espacios en blanco.',
            onBlur: () => {
              const value = watch('newsSubtitle')
              if (!value.trim()) {
                toast.error('El subtítulo de noticias del proyecto no debe ser solo espacios en blanco.')
              } else if (value.trim().length < 2) {
                toast.error('El subtítulo de noticias del proyecto debe tener al menos 2 caracteres.')
              } else if (value.trim().length > 256) {
                toast.error('El subtítulo de noticias del proyecto debe tener máximo 256 caracteres.')
              } else {
                handlePatchField('newsSubtitle')
              }
            }
          })}
          error={!!errors.newsSubtitle}
          helperText={errors.newsSubtitle?.message}
          sx={{ marginTop: 2 }}
        />
      </Grid>
      <Grid item xs={12} sm={6}>
        <ProjectImage
          readOnly={isReadOnly}
          labelName={'Imagen general de noticias'}
          type={'newsImage'}
          id={id}
          values={initialValues?.projectFileStorages}
          data_testidSubir='subir-foto-general-noticias'
          data_testidEliminar='eliminar-foto-general-noticias'
        />
      </Grid>
      <Divider
        sx={{
          marginTop: 8,
          marginLeft: 8,
          marginRight: 8,
          borderColor: '#e0e0e0',
          borderWidth: '1px',
          width: '90%'
        }}
      />
      <Grid item xs={12}>
        <Typography variant='h6' fontWeight='bold' sx={{ alignSelf: 'start' }} color='primary'>
          Ajustes de Página
        </Typography>
        <Grid container alignItems='center' spacing={3} sx={{ marginTop: 2 }}>
          <Grid item>
            <Typography variant='h6' fontWeight='bold' sx={{ alignSelf: 'start', marginLeft: 4 }}>
              Paleta de colores
            </Typography>
          </Grid>

          <Grid item xs>
            <OpenDialogOnElementClick
              element={Button}
              disableButton={isReadOnly}
              elementProps={{
                variant: 'contained',
                style: { backgroundColor: 'rgba(var(--mui-palette-text-disabledChannel) / 0.3)' },

                'aria-label': 'Paleta de colores',
                children: <i className='tabler-palette text-primary backdrop-grayscale-0' />
              }}
              dialog={SeleccionarColorDialog}
              dialogProps={{
                data: paletteData,
                colorId: initialValues?.colorPaletteId,
                id
              }}
              data_testid={'data_abrir-paleta-colores'}
            />
          </Grid>
        </Grid>{' '}
        <Grid container alignItems='center' spacing={2} sx={{ marginTop: 2 }}>
          <Grid item>
            <Typography variant='h6' fontWeight='bold' sx={{ alignSelf: 'start', marginLeft: 4 }}>
              Tipo de Letra
            </Typography>
          </Grid>

          <Grid item xs>
            <OpenDialogOnElementClick
              element={Button}
              disableButton={isReadOnly}
              elementProps={{
                variant: 'contained',
                style: { backgroundColor: 'rgba(var(--mui-palette-text-disabledChannel) / 0.3)', marginLeft: 5 },

                'aria-label': 'Tipo de fuente',
                children: <i className='tabler-text-size text-primary backdrop-grayscale-0' />
              }}
              dialog={SeleccionarLetrasDialog}
              dialogProps={{
                data: fontkindData,
                id,
                fontId: initialValues?.fontId
              }}
              data_testid={'data_abrir-tipo-letra'}
            />
          </Grid>
        </Grid>
      </Grid>
    </>
  )
}
