'use client'

import Dialog from '@mui/material/Dialog'
import Button from '@mui/material/Button'
import DialogTitle from '@mui/material/DialogTitle'
import DialogActions from '@mui/material/DialogActions'

import DialogCloseButton from '../DialogCloseButton'
import { CircularProgress } from '@mui/material'
import { CampaignMilestone } from '@/types/types'
import { useDeleteNewMutation } from '@/peticiones/news'


type EditUserInfoData = {
  type?: string
  id: string
  data_testidSubir?: string
  milestone?: CampaignMilestone
}

type EditUserInfoProps = {
  open: boolean
  setOpen: (open: boolean) => void
  data: EditUserInfoData
  onDelete: () => void
}

const EliminarNoticiaDialog = ({ open, setOpen, data, onDelete }: EditUserInfoProps) => {
  const { mutate: deleteNew, isLoading: deletingNew } = useDeleteNewMutation()
  const handleClose = () => {
    setOpen(false)
  }

  const onSubmit = () => {
    deleteNew(
      {
        id: data.id
      },
      {
        onSuccess: () => {
          onDelete()
          handleClose()
        },
        // onError: () => {
        //   toast.error('Hubo un error al eliminar')
        // }
      }
    )
  }

  return (
    <Dialog
      fullWidth
      open={open}
      onClose={handleClose}
      maxWidth='sm'
      scroll='body'
      sx={{ '& .MuiDialog-paper': { overflow: 'visible' } }}
    >
      <DialogCloseButton onClick={handleClose} disableRipple>
        <i className='tabler-x' />
      </DialogCloseButton>
      <DialogTitle variant='h4' className='flex gap-2 flex-col text-center text-bold sm:pbs-16 sm:pbe-6 sm:pli-16'>
        {`¿Seguro que desea eliminar la noticia?`}
      </DialogTitle>

      <DialogActions className='justify-center pbs-0 sm:pbe-16 sm:pli-16'>
        <>
          <Button
            variant='contained'
            color='error'
            data-testid='eliminar-noticia'
            onClick={onSubmit}
            disabled={deletingNew}
          >
            {deletingNew ? <CircularProgress color='inherit' /> : 'Eliminar'}
          </Button>
          <Button
            variant='outlined'
            color='primary'
            onClick={handleClose}
            disabled={deletingNew}
            data-testid='cancelar-eliminar-noticia'
          >
            Cancelar
          </Button>
        </>
      </DialogActions>
    </Dialog>
  )
}

export default EliminarNoticiaDialog
