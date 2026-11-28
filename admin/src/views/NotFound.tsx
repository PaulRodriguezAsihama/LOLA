'use client'

// Next Imports
import Link from 'next/link'


import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'





const NotFound = () => {

 


  return (
    <div className='flex items-center justify-center w-full min-h-[100dvh] relative p-6 overflow-x-hidden'>
      <div className='flex flex-col items-center text-center mx-auto'>
        <div className='flex flex-col gap-2 max-w-[90vw] sm:max-w-[unset] mb-6'>
          <Typography className='font-medium text-8xl' color='text.primary'>
            404
          </Typography>
          <Typography variant='h4'>Página no encontrada ⚠️</Typography>
          <Typography>No logramos encontrar la página</Typography>
        </div>
        <Link href="/">
          <Button variant="contained">Regresar a Proyectos</Button>
        </Link>
      </div>
    </div>
  )
}

export default NotFound
