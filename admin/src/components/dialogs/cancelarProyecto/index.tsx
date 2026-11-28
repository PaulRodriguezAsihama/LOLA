'use client'

import Dialog from '@mui/material/Dialog'
import Button from '@mui/material/Button'
import DialogTitle from '@mui/material/DialogTitle'
import DialogActions from '@mui/material/DialogActions'
// import Typography from '@mui/material/Typography'

// Component Imports
import DialogCloseButton from '../DialogCloseButton'
import { toast } from 'react-toastify'
import { CircularProgress } from '@mui/material'
import { CampaignMilestone } from '@/types/types'
import { useDeleteProjectMutation } from '@/peticiones/projects'
// import OpenDialogOnElementClick from '../OpenDialogOnElementClick'
// import OtorgarVerificacionUsuarioDialog from '../otorgar-verificacion'
// import DenegarVerificacionUsuarioDialog from '../denegar-verificacion'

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

const CancelarProyectoDialog = ({ open, setOpen, data, onDelete }: EditUserInfoProps) => {
  const { mutate: deleteProject, isLoading: deletingProject } = useDeleteProjectMutation()

  const handleClose = () => {
    setOpen(false)
  }

  const onSubmit = () => {
    deleteProject(
      {
        id: data.id
      },
      {
        onSuccess: () => {
          onDelete()
          handleClose()
        },
        onError: () => {
          toast.error('Hubo un error al eliminar')
        }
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
        {`¿Seguro que desea eliminar el proyecto?`}
      </DialogTitle>

      <DialogActions className='justify-center pbs-0 sm:pbe-16 sm:pli-16'>
        <>
          <Button
            variant='contained'
            color='error'
            data-testid='eliminar-proyecto'
            onClick={onSubmit}
            disabled={deletingProject}
          >
            {deletingProject ? <CircularProgress color='inherit' /> : 'Eliminar'}
          </Button>
          <Button
            variant='outlined'
            color='success'
            onClick={handleClose}
            disabled={deletingProject}
            data-testid='cancelar-eliminar-proyecto'
          >
            Cancelar
          </Button>
        </>
      </DialogActions>
    </Dialog>
  )
}

export default CancelarProyectoDialog
