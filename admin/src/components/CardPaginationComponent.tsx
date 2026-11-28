'use client'

// MUI Imports
import Pagination from '@mui/material/Pagination'
// import Typography from '@mui/material/Typography'
import { Box } from '@mui/material'

interface CardPaginationProps {
  page: number
  rowsPerPage: number
  totalItems: number
  onPageChange: (newPage: number) => void
}

const CardPaginationComponent = ({
  page,
  rowsPerPage,
  totalItems,
  onPageChange
}: CardPaginationProps) => {
  const totalPages = Math.ceil(totalItems / rowsPerPage)


  const handlePaginationChange = (_: React.ChangeEvent<unknown>, newMuiPage: number) => {
    onPageChange(newMuiPage - 1) 
  }

  return (
    <Box className='flex justify-end items-center flex-wrap pli-6 border-bs bs-auto plb-[12.5px] gap-2'>
      <Pagination
        shape='rounded'
        color='primary'
        variant='tonal'
        count={totalPages}
        page={page + 1} 
        onChange={handlePaginationChange}
        showFirstButton
        showLastButton
      />
    </Box>
  )
}

export default CardPaginationComponent
