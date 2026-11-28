import { Autocomplete, Chip, TextField, Box, Typography, Grid } from '@mui/material'

import PickersRange from '@/components/pasos/Calendarpicker'
import { useUpdateProjectMutation } from '@/peticiones/projects'
import { useState } from 'react'
import { toast } from 'react-toastify'

export const Step4 = ({ initialValues }: any) => {
  const [tags, setTags] = useState<string[]>(initialValues?.tags || [])
  const [inputValue, setInputValue] = useState<string>('')

  const isReadOnly = initialValues?.state !== 'draft' && initialValues?.state !== 'inPostRequest'
  const {
    mutate: updateProject
    // isLoading: updating
  } = useUpdateProjectMutation()

  const handleAddTag = (newTag: string) => {
    const trimmedTag = newTag.trim()

    if (trimmedTag.length < 2 || trimmedTag.length > 32) {
      toast.error('La etiqueta debe tener entre 2 y 32 caracteres.')
      return
    }

    if (!tags.includes(trimmedTag) && trimmedTag !== '') {
      const updatedTags = [...tags, trimmedTag]
      setTags(updatedTags)
      updateProject({ id: initialValues.id, tags: updatedTags })
    }
    setInputValue('')
  }

  const handleDeleteTag = (tagToDelete: string) => {
    const updatedTags = tags.filter(tag => tag !== tagToDelete)
    setTags(updatedTags)
    updateProject({ id: initialValues.id, tags: updatedTags })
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
        <Typography variant='h5' fontWeight='bold' sx={{ alignSelf: 'start' }}>
          Duración y lanzamiento de ICO
        </Typography>
        <Typography variant='h6' sx={{ alignSelf: 'start' }}>
          Escoja las fechas de inicio y fin del ICO en el calendario (UTC)
        </Typography>
        <PickersRange id={initialValues?.campaigns?.[0]?.id} values={initialValues?.campaigns?.[0]} readOnly ={isReadOnly}/>
      </Grid>

      <Grid item xs={12} sm={6}>
        <Typography variant='h5' fontWeight='bold' sx={{ alignSelf: 'start' }}>
          Etiqueta de Tipo de Proyecto
        </Typography>
        <Autocomplete
          freeSolo
          disabled={isReadOnly}
          options={tags}
          inputValue={inputValue}
          onInputChange={(event, newInputValue) => {
            setInputValue(newInputValue)
          }}
          onKeyDown={e => {
            if (e.key === 'Enter') {
              e.preventDefault()
              handleAddTag(inputValue)
            }
          }}
          renderInput={params => (
            <TextField
              {...params}
              label='Seleccione o añada una etiqueta'
              variant='outlined'
              placeholder='Escriba y presione Enter'
            />
          )}
        />
        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 1,
            border: '1px solid #ccc',
            padding: 2,
            borderRadius: 1,
            minHeight: '100px',
            maxHeight: '200px',
            overflowY: 'auto',
            marginTop: 3
          }}
        >
          {tags.map(tag => (
            <Chip disabled={isReadOnly} key={tag} label={tag} onDelete={() => handleDeleteTag(tag)} sx={{ margin: 0.5 }} />
          ))}
        </Box>
      </Grid>
    </>
  )
}
