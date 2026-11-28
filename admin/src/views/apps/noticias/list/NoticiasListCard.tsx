'use client'

import { useEffect, useState } from 'react'

import Card from '@mui/material/Card'
import Grid from '@mui/material/Grid'
import CardContent from '@mui/material/CardContent'

import Button from '@mui/material/Button'
import Divider from '@mui/material/Divider'

import { News } from '@/types/types'

import { CardHeader, MenuItem, Select, CardMedia, Typography, Box, IconButton, CircularProgress } from '@mui/material'
import CustomTextField from '@/@core/components/mui/TextField'
import EliminarNoticiaDialog from '@/components/dialogs/eliminarNoticia'
import { useRouter } from 'next/navigation'
import { useCreateNewActualMutation } from '@/peticiones/news'
import CardPaginationComponent from '@/components/CardPaginationComponent'

type IProps = {
  id: any
  initialValues?: News[]
}

const DebouncedInput = ({
  value: initialValue,
  onChange,
  debounce = 500,
  ...props
}: {
  value: string | number
  onChange: (value: string | number) => void
  debounce?: number
} & Omit<any, 'onChange'>) => {
  // States
  const [value, setValue] = useState(initialValue)

  useEffect(() => {
    setValue(initialValue)
  }, [initialValue])

  useEffect(() => {
    const timeout = setTimeout(() => {
      onChange(value)
    }, debounce)

    return () => clearTimeout(timeout)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])

  return <CustomTextField {...props} value={value} onChange={e => setValue(e.target.value)} />
}

const NoticiasListCard = ({ initialValues, id }: IProps) => {
  const router = useRouter()
  const [page, setPage] = useState(0)
  const [rowsPerPage, setRowsPerPage] = useState(10)
  const [globalFilter, setGlobalFilter] = useState('')
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false)
  const [selectedNew, setSelectedProject] = useState<News | null>(null)
  const { mutate: createNew, isLoading: creating } = useCreateNewActualMutation()

  const [newsList, setNewsList] = useState<News[]>(initialValues || [])

  const filteredNews = newsList.filter(news => {
    if (!news?.title) return true

    return news.title.toLowerCase().includes(globalFilter.toLowerCase())
  })

  const paginatedNews = filteredNews.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)

  const handleSelectChange = (event: any) => {
    setRowsPerPage(Number(event.target.value))
    setPage(0)
  }

  const handleChangePage = (newPage: number) => {
    setPage(newPage)
  }

  const handleDeleteNew = (id: string) => {
    setNewsList(prevNews => prevNews.filter(news => news.id !== id))
    setOpenDeleteDialog(false)
  }
  return (
    <>
      <CardHeader
        title={
          <div>
            {/* <span className='text-gray-400 text-2xl'>{`${initialValues?.company?.user?.name ? initialValues?.company?.user?.name : ''}  ${initialValues?.company?.user?.lastName ? initialValues?.company?.user?.lastName : ''} `}</span> */}
            <span className='font-bold text-2xl' color='primary'>Lista de Noticias</span>
          </div>
        }
        sx={{ marginBottom: 4, padding: 0 }}
      />

      <div className='flex flex-col sm:flex-row items-center gap-4 is-full sm:is-auto mb-4'>
        <DebouncedInput
          value={globalFilter ?? ''}
          onChange={value => setGlobalFilter(String(value))}
          placeholder='Buscar'
          className='w-full sm:w-[500px] p-0'
        />
      </div>
      {/* {loading ? (
        <CircularProgress size={20} color='inherit' />
      ) : ( */}
      <Card>
        <CardContent>
          <div className='flex flex-col sm:flex-row gap-2 '>
            <Select
              labelId='select-options-label'
              id='select-options'
              value={rowsPerPage}
              onChange={handleSelectChange}
              label='Opciones'
              sx={{
                width: { xs: '100%', sm: 100 },
                height: '40px'
              }}
            >
              <MenuItem value={10}>10</MenuItem>
              <MenuItem value={20}>20</MenuItem>
              <MenuItem value={50}>50</MenuItem>
              <MenuItem value={100}>100</MenuItem>
            </Select>
            <Button
              onClick={() => {
                createNew(
                  { projectId: id },
                  {
                    onSuccess: data => {
                      if (data?.id) {
                        router.push(`/dashboards/noticias/${id}/edit/${data.id}`)
                      }
                    }
                  }
                )
              }}
              disabled={creating}
              data-testid='boton-crear-noticia'
              variant='contained'
              color='success'
              startIcon={<i className='tabler-plus' />}
              sx={{
                width: { xs: '100%', sm: 'auto' },
                textDecoration: 'none'
              }}
            >
              {creating ? <CircularProgress size={20} color='inherit' /> : `Crear noticia`}
            </Button>
          </div>
        </CardContent>
        <Divider />

        <Grid container spacing={3} justifyContent='center' sx={{ marginY: 4, paddingX: 5 }}>
          {paginatedNews.map((item: News) => {
            const today = new Date()
            const postDate = new Date(item.postDate)
            const postDateUTC = new Date(
              postDate.getUTCFullYear(),
              postDate.getUTCMonth(),
              postDate.getUTCDate(),
              postDate.getUTCHours(),
              postDate.getUTCMinutes(),
              postDate.getUTCSeconds()
            )
            const isEditable = (!item.postDate || today < postDateUTC) && item.state !== 'published'
            const eliminar = (!item.postDate || today < postDateUTC)
            return (
              <Grid item xs={12} sm={6} md={4} key={item.id}>
                <Card sx={{ height: '500px', display: 'flex', flexDirection: 'column', position: 'relative' }}>
                  <Box
                    sx={{
                      position: 'absolute',
                      top: 10,
                      right: 10,
                      display: 'flex',
                      gap: 1,
                      zIndex: 2
                    }}
                  >
                    <IconButton
                      size='large'
                      disabled={!isEditable}
                      sx={{ bgcolor: 'background.paper', boxShadow: 1 }}
                      onClick={() => {
                        if (isEditable) {
                          router.push(`/dashboards/noticias/${id}/edit/${item.id}`)
                        }
                      }}
                    >
                      <i
                        className='tabler-pencil'
                        style={{ color: isEditable ? 'var(--mui-palette-primary-main)' : 'var(--mui-palette-text-disabled)', fontSize: '24px' }}
                      ></i>
                    </IconButton>
                    <IconButton
                      size='large'
                      disabled={!eliminar}
                      sx={{ bgcolor: 'background.paper', boxShadow: 1 }}
                      onClick={() => {
                        setSelectedProject(item)
                        setOpenDeleteDialog(true)
                      }}
                    >
                      <i
                        className='tabler-trash'
                        style={{ color: eliminar ? 'var(--mui-palette-error-main)' : 'var(--mui-palette-text-disabled)', fontSize: '24px' }}
                      ></i>
                    </IconButton>
                  </Box>

                  <Box sx={{ position: 'relative' }}>
                    <CardMedia
                      component='img'
                      sx={{
                        height: '250px',
                        objectFit: 'cover'
                      }}
                      image={item.newFileStorages?.[0]?.fileStorage?.linkFile}
                      alt={item.title}
                    />

                    <Box
                      sx={{
                        position: 'absolute',
                        bottom: 0,
                        left: 0,
                        backgroundColor: 'background.paper',
                        padding: '4px 8px',
                        borderTopRightRadius: '8px',
                        boxShadow: '0px 2px 6px rgba(0, 0, 0, 0.1)'
                      }}
                    >
                      <Typography variant='caption'                         color='info.main' fontWeight='bold'>
                        {item.state
                          ? item.state == 'draft'
                            ? 'Borrador'
                            : item.state == 'published'
                              ? 'Publicado'
                              : null
                          : null}
                      </Typography>
                    </Box>
                  </Box>

                  <CardContent sx={{ flexGrow: 1, overflow: 'hidden' }}>
                    <Typography
                      variant='h5'
                      gutterBottom
                      color='primary'
                      sx={{
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                      }}
                    >
                      {item.title}
                    </Typography>
                    <Typography variant='body2'                     color='info' gutterBottom>
                      {item.postDate ? new Date(item.postDate).toISOString().split('T')[0].split('-').reverse().join('-'):null}
                    </Typography>
                    <Typography
                      variant='body1'
                      component='div'
                      color={'#5390D9'}
                      dangerouslySetInnerHTML={{ __html: item.content }}
                      sx={{
                        display: '-webkit-box',
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        WebkitLineClamp: 6,
                        maxHeight: 'calc(6 * 1.5em)',
                        lineHeight: '1.5em'
                      }}
                    />
                  </CardContent>
                </Card>
              </Grid>
            )
          })}
        </Grid>
        <CardPaginationComponent
          page={page}
          rowsPerPage={rowsPerPage}
          totalItems={filteredNews.length}
          onPageChange={handleChangePage}
        />
      </Card>
      {openDeleteDialog && selectedNew && (
        <EliminarNoticiaDialog
          open={openDeleteDialog}
          setOpen={setOpenDeleteDialog}
          data={{ id: selectedNew.id }}
          onDelete={() => handleDeleteNew(selectedNew.id)}
        />
      )}
      {/* )} */}
    </>
  )
}

export default NoticiasListCard
