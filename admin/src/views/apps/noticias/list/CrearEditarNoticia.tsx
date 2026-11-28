'use client'

import { useEffect, useRef, useState } from 'react'

import Card from '@mui/material/Card'
import Grid from '@mui/material/Grid'

import Button from '@mui/material/Button'

import { News } from '@/types/types'
import { CardContent, CardHeader, CircularProgress, styled, Typography } from '@mui/material'

import CustomTextField from '@/@core/components/mui/TextField'
import EditorTexto from '@/components/editar-texto/EditorTexto'
import AppReactDatepicker from '@/libs/styles/AppReactDatepicker'
import { es } from 'date-fns/locale'
import { toast } from 'react-toastify'
import { usePatchPublishNewMutation, useUpdateNew1Mutation } from '@/peticiones/news'

type IProps = {
  idProyecto?: any
  initialValues?: News
}
const PreviewContainer = styled('div')(({ theme }) => ({
  display: 'flex',
  gap: theme.spacing(2),
  alignItems: 'center'
}))

const ImageBox = styled('div')(({ theme }) => ({
  width: 250,
  height: 250,
  borderRadius: theme.shape.borderRadius,
  backgroundColor: 'background.default',
  border: `1px solid ${theme.palette.divider}`,
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  overflow: 'hidden',
  [theme.breakpoints.down('sm')]: {
    width: 200,
    height: 200
  }
}))

const FilePreview = styled('img')({
  width: '100%',
  height: '100%',
  objectFit: 'cover'
})

const MAX_IMAGE_SIZE_MB = 5
const MAX_IMAGE_SIZE_BYTES = MAX_IMAGE_SIZE_MB * 1024 * 1024
const youtubeRegex = /^(https?:\/\/)?(www\.)?(youtube\.com(\/.*)?|youtu\.be(\/.*)?)$/

const CrearEditarNoticia = ({ initialValues, idProyecto }: IProps) => {
  const [localData, setLocalData] = useState<any>(initialValues)
  const redireccionLink = `/dashboards/noticias/${idProyecto}`

  const [selectedDate, setSelectedDate] = useState<Date | null>(null)
  const [title, setTitle] = useState('')
  const [editorContent, setEditorContent] = useState('')
  const [tagsValue, setTagsValue] = useState('')
  const [videoLink, setVideoLink] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [preloadedImage, setPreloadedImage] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const today = new Date()
  today.setDate(today.getDate() + 1)
  const maxDate = new Date()
  maxDate.setFullYear(maxDate.getFullYear() + 1)

  const { mutate: publishNew, isLoading: publishing } = usePatchPublishNewMutation()
  const { mutate: updateNew, isLoading: updating } = useUpdateNew1Mutation()

  useEffect(() => {
    if (initialValues) {
      if (initialValues.title) setTitle(initialValues.title)

      if (initialValues.content) {
        setEditorContent(initialValues.content)
      }

      if (initialValues.postDate) {
        const parsedDate = new Date(initialValues.postDate)

        setSelectedDate(new Date(parsedDate.getUTCFullYear(), parsedDate.getUTCMonth(), parsedDate.getUTCDate()))
      }

      if (initialValues.videoLink) setVideoLink(initialValues.videoLink)

      if (initialValues.tags && Array.isArray(initialValues.tags)) {
        setTagsValue(initialValues.tags.join(', '))
      }
      if (initialValues.newFileStorages && initialValues.newFileStorages.length > 0) {
        const newImageStorage = initialValues.newFileStorages.find(storage => storage.tag === 'newImage')
        if (newImageStorage && newImageStorage.fileStorage?.linkFile) {
          setPreloadedImage(newImageStorage.fileStorage.linkFile)
        }
      }
    }
  }, [initialValues])

  const handlePublish = async () => {
    publishNew(
      { id: initialValues?.id },
      {
        onSuccess: () => {
          window.location.href = redireccionLink
        }
      }
    )
  }
  const handlePartialUpdate = async (changedData: Partial<News>, newImageFile?: File | null) => {
    if (!Object.keys(changedData).length && !newImageFile) {
      return
    }

    const formData = new FormData()

    if (Object.keys(changedData).length > 0) {
      formData.append('newData', JSON.stringify(changedData))
    }

    if (newImageFile) {
      formData.append('newImage', newImageFile)
    }

    updateNew(
      { id: initialValues?.id, formData },
      {
        onSuccess: () => {
          const merged = { ...localData, ...changedData }
          setLocalData(merged)

          if (newImageFile) {
            const newUrl = URL.createObjectURL(newImageFile)
            setPreloadedImage(newUrl)
            setFile(null)
            if (fileInputRef.current) {
              fileInputRef.current.value = ''
            }
          }
        }
      }
    )
  }

  const handleDateBlur = () => {
    if (!selectedDate) return

    const currentPostDate = localData.postDate?.split('T')[0] ?? ''
    const selectedDateISO = selectedDate.toISOString().split('T')[0]
    const todayISO = new Date().toISOString().split('T')[0]

    if (selectedDateISO === currentPostDate) {
      return
    }

    if (selectedDateISO < todayISO) {
      toast.warning('La fecha de publicación no puede ser anterior a hoy.')
      return
    }
    if (selectedDateISO > maxDate.toISOString().split('T')[0]) {
      toast.warning('La fecha de publicación no puede ser mayor a 1 año desde hoy.')
      return
    }

    const changedData: Partial<News> = {
      postDate: selectedDateISO
    }
    handlePartialUpdate(changedData)
  }

  const handleTitleBlur = () => {
    const trimmedTitle = title.trim()
    if (trimmedTitle === localData.title) {
      return
    }

    if (!trimmedTitle) {
      toast.warning('El título de la noticia no puede estar vacío.')
      return
    }
    if (trimmedTitle.length > 64) {
      toast.warning('El título excede el máximo de 64 caracteres.')
      return
    }
    if (trimmedTitle.length < 2) {
      toast.warning('El título debe ser mayor a 2 caracteres.')
      return
    }

    const changedData: Partial<News> = { title: trimmedTitle }
    handlePartialUpdate(changedData)
  }

  const handleContentBlur = (htmlRecibido: string) => {
    const strippedContent = htmlRecibido.replace(/<[^>]*>/g, '').trim()

    if (htmlRecibido === localData.content) {
      return
    }
    if (!strippedContent) {
      toast.warning('El contenido de la noticia no puede estar vacío.')
      return
    }

    const changedData: Partial<News> = { content: htmlRecibido }
    handlePartialUpdate(changedData)
  }

  const handleTagsBlur = () => {
    const initialTagsString = (localData.tags || []).join(', ')
    if (tagsValue === initialTagsString) {
      return
    }

    const tagsArray = tagsValue
      .split(',')
      .map(tag => tag.trim())
      .filter(tag => tag !== '')

    if (tagsArray.length === 0) {
      toast.warning('Por favor, ingrese al menos un tag válido.')
      return
    }

    if (tagsArray.some(tag => tag.length < 3 || tag.length > 20)) {
      toast.warning(`Cada tag debe tener entre 3 y 20 caracteres.`)
      return
    }
    if (tagsArray.some(tag => !tag.startsWith('#'))) {
      toast.warning('Todos los tags deben comenzar con "#". Separa cada una con ",".')
      return
    }

    const changedData: Partial<News> = { tags: tagsArray }
    handlePartialUpdate(changedData)
  }

  const handleVideoBlur = () => {
    const trimmedVideoLink = videoLink.trim()

    if (trimmedVideoLink === (localData.videoLink || '')) {
      return
    }

    if (trimmedVideoLink.length > 0 && trimmedVideoLink.length < 3) {
      toast.warning('El enlace de video debe tener al menos 3 caracteres.');
      return;
    }

    if (trimmedVideoLink.length > 64) {
      toast.warning('El enlace de video no puede superar los 64 caracteres.');
      return;
    }

    if (trimmedVideoLink  && !youtubeRegex.test(trimmedVideoLink)) {
      toast.warning('Por favor, ingrese un enlace de video válido de YouTube.')
      return
    }

    const changedData: Partial<News> ={ videoLink: trimmedVideoLink || '' };
    handlePartialUpdate(changedData)
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return

    const selectedFile = e.target.files[0]

    if (selectedFile.size > MAX_IMAGE_SIZE_BYTES) {
      toast.warning(`La imagen no debe superar los ${MAX_IMAGE_SIZE_MB} MB.`)
      e.target.value = ''
      return
    }

    const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg']
    if (!allowedTypes.includes(selectedFile.type)) {
      toast.warning('Solo se permiten archivos PNG, JPG o JPEG.')
      e.target.value = ''
      return
    }

    setFile(selectedFile)
    setPreloadedImage(null)

    handlePartialUpdate({}, selectedFile)
  }

  return (
    <>
      <CardHeader
        title={
          <div>
            {!initialValues ? (
              <span className='text-gray-700 text-2xl'>Crear Noticia</span>
            ) : (
              <span className='font-bold text-[#214e6e] text-2xl'>Editar Noticia</span>
            )}
          </div>
        }
        sx={{ marginBottom: 4, padding: 0 }}
      />

      <Card className='grid grid-cols-1 sm:grid-cols-3 gap-4 items-center mb-4 py-3 px-3'>
        <CustomTextField
          inputProps={{ 'data-testid': 'añade-etiqueta' }}
          fullWidth
          placeholder='Añada una o más etiquetas separado por "," '
          sx={{ marginTop: 2 }}
          value={tagsValue}
          onChange={e => setTagsValue(e.target.value)}
          onBlur={handleTagsBlur}
        />

        <Button
          variant='contained'
          onClick={handlePublish}
          data-testid='boton-publicar'
          disabled={publishing || updating}
          className='px-4 py-2  '
          startIcon={<i className='tabler-world-upload' />}
          sx={{
            width: { xs: '100%', sm: '70%' },
            textDecoration: 'none',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            margin: '0 auto'
          }}
        >
          {publishing || updating ? <CircularProgress color='inherit' /> : `Publicar`}
        </Button>
      </Card>
      {/* {loading ? (
        <CircularProgress size={20} color='inherit' />
      ) : ( */}
      <Card className='pl-9 pr-5 pb-10 pt-5'>
        <Grid item xs={12}>
          <Typography variant='h6' fontWeight='bold' sx={{ marginBottom: 1, width: '50%' }}>
            Seleccione la fecha de publicación
          </Typography>
          <AppReactDatepicker
            selected={selectedDate}
            showYearDropdown
            locale={es}
            showMonthDropdown
            onChange={(date: Date | null) => setSelectedDate(date)}
            onBlur={handleDateBlur}
            placeholderText='DD/MM/YYYY'
            dateFormat={'dd-MM-yyyy'}
            minDate={today}
            maxDate={maxDate}
            customInput={
              <CustomTextField
                fullWidth
                inputProps={{ 'data-testid': 'fecha-de-publicacion' }}
                value={selectedDate || ''}
                sx={{
                  width: {
                    xs: '100%',
                    sm: '20%'
                  }
                }}
              />
            }
          />
        </Grid>
        <Grid item xs={12}>
          <Typography
            variant='h6'
            fontWeight='bold'
            sx={{
              marginTop: 3,
              marginBottom: 1
            }}
          >
            Coloque el título de la noticia
          </Typography>
          <CustomTextField
            inputProps={{ 'data-testid': 'titulo-noticia' }}
            placeholder='Inserte el título'
            sx={{
              width: {
                xs: '100%',
                sm: '80%'
              }
            }}
            value={title}
            onChange={e => setTitle(e.target.value)}
            onBlur={handleTitleBlur}
          />
        </Grid>

        <Grid
          id='content-to-capture'
          container
          direction='column'
          spacing={2}
          justifyContent='flex-start'
          alignItems='flex-start'
          sx={{ marginY: 5 }}
        >
          <EditorTexto
            onContentChange={value => setEditorContent(value)}
            initialHtml={editorContent}
            onEditorBlur={handleContentBlur}
          />
        </Grid>
        <Grid
          id='content-to-capture'
          container
          direction='column'
          spacing={2}
          justifyContent='flex-start'
          alignItems='flex-start'
          sx={{ marginY: 5 }}
        >
          <div style={{ marginLeft: 6 }}>
            <Typography variant='h6' fontWeight='bold' sx={{ alignSelf: 'start', marginTop: 2 }}>
              {`Añadir imagen`}
            </Typography>
            <CardContent>
              <PreviewContainer style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start' }}>
                <ImageBox>
                  {file ? (
                    <FilePreview src={URL.createObjectURL(file)} alt='Preview' />
                  ) : preloadedImage ? (
                    <FilePreview src={preloadedImage} alt='Imagen' />
                  ) : (
                    <Typography color='text.disabled'>Sin imagen</Typography>
                  )}
                </ImageBox>

                <div style={{ flex: '1', display: 'flex', flexDirection: 'column', marginLeft: '16px' }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '8px' }}>
                    <Button
                      variant='contained'
                      onClick={() => fileInputRef.current?.click()}
                      disabled={publishing || updating}
                    >
                      {publishing || updating ? <CircularProgress color='inherit' /> : 'Subir Foto'}
                    </Button>
                  </div>
                </div>
              </PreviewContainer>

              <input
                ref={fileInputRef}
                data-testid={"imagen-noticia"}
                type='file'
                accept='image/*'
                style={{ display: 'none' }}
                onChange={handleFileChange}
              />
            </CardContent>
          </div>
        </Grid>
        <Grid item xs={12}>
          <Typography variant='h6' fontWeight='bold' sx={{ marginBottom: 1 }}>
            Link del video
          </Typography>
          <CustomTextField
            inputProps={{ 'data-testid': 'link-video' }}
            placeholder='Inserte el link del video'
            onChange={e => setVideoLink(e.target.value)}
            onBlur={handleVideoBlur}
            sx={{
              width: {
                xs: '100%',
                sm: '80%'
              }
            }}
            value={videoLink}
          />
        </Grid>
      </Card>
      {/* )} */}
    </>
  )
}

export default CrearEditarNoticia
