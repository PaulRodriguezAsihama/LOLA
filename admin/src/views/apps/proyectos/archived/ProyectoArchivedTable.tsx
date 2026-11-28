'use client'

import { useState, useMemo, useEffect } from 'react'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'

import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import TextField from '@mui/material/TextField'
import TablePagination from '@mui/material/TablePagination'
import Tooltip from '@mui/material/Tooltip'

import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
} from '@tanstack/react-table'
import type { ColumnDef } from '@tanstack/react-table'

import TablePaginationComponent from '@components/TablePaginationComponent'
import tableStyles from '@core/styles/table.module.css'
import CustomTextField from '@/@core/components/mui/TextField'
import { useRouter } from 'next/navigation'
import { colorEstadoProyecto, traducirEstadoProyecto } from '@/helpers/traducirDeBack'
import { Project } from '@/types/types'
import { useRestoreProjectMutation, useHardDeleteProjectMutation } from '@/peticiones/projects'
import { toast } from 'react-toastify'
import { rankItem } from '@tanstack/match-sorter-utils'
import type { RankingInfo } from '@tanstack/match-sorter-utils'
import type { FilterFn } from '@tanstack/react-table'

declare module '@tanstack/table-core' {
  interface FilterFns {
    fuzzy: FilterFn<unknown>
  }
  interface FilterMeta {
    itemRank: RankingInfo
  }
}

const fuzzyFilter: FilterFn<unknown> = (row, columnId, value, addMeta) => {
  const itemRank = rankItem(String(row.getValue(columnId) ?? ''), String(value ?? ''))
  addMeta!({ itemRank })
  return itemRank.passed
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
  const [value, setValue] = useState(initialValue)

  useEffect(() => {
    setValue(initialValue)
  }, [initialValue])

  useEffect(() => {
    const timeout = setTimeout(() => {
      onChange(value)
    }, debounce)

    return () => clearTimeout(timeout)
  }, [value])

  return <CustomTextField {...props} value={value} onChange={e => setValue(e.target.value)} />
}

const columnHelper = createColumnHelper<Project>()

const ProyectoArchivedTable = ({ projectsData, role }: { projectsData?: Project[]; role: any }) => {
  const router = useRouter()
  const { mutate: restoreProject, isLoading: restoring } = useRestoreProjectMutation()
  const { mutate: hardDeleteProject, isLoading: deleting } = useHardDeleteProjectMutation()

  const [data, setData] = useState(...[projectsData])
  const [globalFilter, setGlobalFilter] = useState('')

  const [openRestoreDialog, setOpenRestoreDialog] = useState(false)
  const [selectedProject, setSelectedProject] = useState<Project | null>(null)
  const [restoreReason, setRestoreReason] = useState('')

  const [openHardDeleteDialog, setOpenHardDeleteDialog] = useState(false)
  const [hardDeleteProjectItem, setHardDeleteProjectItem] = useState<Project | null>(null)
  const [hardDeleteReason, setHardDeleteReason] = useState('')

  useEffect(() => {
    if (projectsData) {
      setData(projectsData)
    }
  }, [projectsData])

  const handleRestore = () => {
    if (!selectedProject) return
    restoreProject(
      { id: selectedProject.id, reason: restoreReason },
      {
        onSuccess: () => {
          setData(prev => prev?.filter(p => p.id !== selectedProject.id) || [])
          setOpenRestoreDialog(false)
          setRestoreReason('')
          setSelectedProject(null)
        },
        onError: () => {
          toast.error('No fue posible restaurar el proyecto')
        }
      }
    )
  }

  const handleHardDelete = () => {
    if (!hardDeleteProjectItem) return
    hardDeleteProject(
      { id: hardDeleteProjectItem.id, reason: hardDeleteReason },
      {
        onSuccess: () => {
          setData(prev => prev?.filter(p => p.id !== hardDeleteProjectItem.id) || [])
          setOpenHardDeleteDialog(false)
          setHardDeleteReason('')
          setHardDeleteProjectItem(null)
        },
        onError: () => {
          toast.error('No fue posible eliminar el proyecto permanentemente')
        }
      }
    )
  }

  const columns = useMemo<ColumnDef<Project, any>[]>(
    () => [
      columnHelper.accessor(row => row?.headerTitle || 'Sin título', {
      id: 'headerTitle',
      header: 'Proyecto',
      cell: ({ row }) => (
        <div className='flex items-center gap-3'>
          <div className='flex flex-col'>
            <Typography className='font-medium' color='text.primary'>
              {row.original.headerTitle || 'Sin título'}
            </Typography>
            <Typography variant='body2'>{row.original.company?.name || 'No tiene nombre'}</Typography>
          </div>
        </div>
      )
    }),
    columnHelper.accessor('state', {
      header: () => <div className='text-center w-full'>ESTADO</div>,
      cell: ({ row }) => (
        <div className='flex items-center justify-center'>
          <Chip
            label={traducirEstadoProyecto('closed')}
            color={colorEstadoProyecto('closed')}
            size='small'
            variant='filled'
            className='capitalize'
          />
        </div>
      )
    }),
    columnHelper.accessor(row => row?.deletedAt, {
      id: 'deletedAt',
      header: () => <div className='text-center w-full'>FECHA DE BORRADO</div>,
      cell: ({ row }) => {
        const deletedAt = row.original?.deletedAt
        if (!deletedAt) return <Typography className='flex items-center justify-center'>—</Typography>
        const date = new Date(deletedAt)
        const formatted = format(date, 'dd MMM yyyy', { locale: es })
        return <Typography className='flex items-center justify-center'>{formatted}</Typography>
      }
    }),
    columnHelper.accessor(row => row?.deletedBy, {
      id: 'deletedBy',
      header: () => <div className='text-center w-full'>BORRADO POR</div>,
      cell: ({ row }) => (
        <Typography className='flex items-center justify-center'>
          {row.original.deletedBy ? 'SUPER' : '—'}
        </Typography>
      )
    }),
    columnHelper.accessor('action', {
      header: () => <div className='text-center w-full'>Acciones</div>,
      cell: ({ row }) => (
        <div className='flex items-center justify-center gap-2'>
          <Tooltip title='Ver detalle'>
            <IconButton onClick={() => router.push(`/dashboards/proyectos/${row.original.id}`)}>
              <i className='tabler-eye text-textSecondary' />
            </IconButton>
          </Tooltip>
          <Tooltip title='Restaurar'>
            <IconButton
              onClick={() => {
                setSelectedProject(row.original)
                setOpenRestoreDialog(true)
              }}
            >
              <i className='tabler-rotate-clockwise text-success' />
            </IconButton>
          </Tooltip>
          <Tooltip title='Eliminar permanentemente'>
            <IconButton
              onClick={() => {
                setHardDeleteProjectItem(row.original)
                setOpenHardDeleteDialog(true)
              }}
            >
              <i className='tabler-trash text-error' />
            </IconButton>
          </Tooltip>
        </div>
      ),
      enableSorting: false
    })
  ], [])

  const table = useReactTable({
    data: data || [],
    columns,
    filterFns: {
      fuzzy: fuzzyFilter
    },
    state: {
      globalFilter
    },
    initialState: {
      pagination: {
        pageSize: 10
      }
    },
    enableRowSelection: true,
    globalFilterFn: 'includesString',
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  })

  return (
    <>
      <CardHeader
        title={
          <div>
            <Typography color='primary'>Proyectos </Typography>
            <Typography color='primary' className='font-bold'>
              / Antiguos
            </Typography>
          </div>
        }
        sx={{ marginBottom: 4, padding: 0 }}
      />
      <Card>
        <CardContent>
          <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
            <DebouncedInput
              value={globalFilter ?? ''}
              onChange={value => setGlobalFilter(String(value))}
              placeholder='Buscar'
              className='w-full'
            />
          </div>
        </CardContent>
      </Card>
      <div className='mt-4' />
      <Card>
        <div className='overflow-x-auto'>
          <table className={tableStyles.table}>
            <thead>
              {table.getHeaderGroups().map(headerGroup => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map(header => (
                    <th key={header.id}>
                      {header.isPlaceholder ? null : (
                        <>
                          <div
                            className={
                              'flex items-center' +
                              (header.column.getIsSorted()
                                ? ' select-none cursor-pointer'
                                : '')
                            }
                            onClick={header.column.getToggleSortingHandler()}
                          >
                            <div className='flex items-center gap-2'>
                              {flexRender(header.column.columnDef.header, header.getContext())}
                              {header.column.getCanSort() && (
                                <i
                                  className={`tabler-chevron-up text-sm ${
                                    header.column.getIsSorted() === 'asc'
                                      ? 'text-textPrimary'
                                      : 'text-textSecondary'
                                  }`}
                                />
                              )}
                              {header.column.getCanSort() && (
                                <i
                                  className={`tabler-chevron-down text-sm ${
                                    header.column.getIsSorted() === 'desc'
                                      ? 'text-textPrimary'
                                      : 'text-textSecondary'
                                  }`}
                                />
                              )}
                            </div>
                          </div>
                        </>
                      )}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            {table?.getFilteredRowModel()?.rows.length === 0 ? (
              <tbody>
                <tr>
                  <td colSpan={table.getVisibleFlatColumns().length} className='text-center'>
                    No existen datos disponibles
                  </td>
                </tr>
              </tbody>
            ) : (
              <tbody>
                {table
                  .getPaginationRowModel()
                  .rows.slice(0, table.getState().pagination.pageSize)
                  .map(row => (
                    <tr key={row.id}>
                      {row.getVisibleCells().map(cell => (
                        <td key={cell.id}>
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </td>
                      ))}
                    </tr>
                  ))}
              </tbody>
            )}
          </table>
        </div>
        <TablePagination
          component={() => <TablePaginationComponent table={table as any} />}
          count={table.getFilteredRowModel().rows.length}
          rowsPerPage={table.getState().pagination.pageSize}
          page={table.getState().pagination.pageIndex}
          onPageChange={(_, page) => table.setPageIndex(page)}
        />
      </Card>

      {openRestoreDialog && selectedProject && (
        <Dialog fullWidth open={openRestoreDialog} onClose={() => setOpenRestoreDialog(false)} maxWidth='sm'>
          <DialogContent className='flex flex-col gap-4'>
            <Typography variant='h6'>
              Restaurar proyecto: {selectedProject.headerTitle || 'Sin título'}
            </Typography>
            <Typography>
              Ingresá el motivo de la restauración (opcional):
            </Typography>
            <TextField
              label='Motivo'
              placeholder='Ej: Error de publicación, proyecto rechazado...'
              value={restoreReason}
              onChange={e => setRestoreReason(e.target.value)}
              multiline
              rows={3}
              fullWidth
            />
          </DialogContent>
          <DialogActions>
            <Button variant='outlined' color='secondary' onClick={() => setOpenRestoreDialog(false)}>
              Cancelar
            </Button>
            <Button
              variant='contained'
              color='success'
              onClick={handleRestore}
              disabled={restoring}
            >
              {restoring ? 'Restaurando...' : 'Restaurar'}
            </Button>
          </DialogActions>
        </Dialog>
      )}

      {openHardDeleteDialog && hardDeleteProjectItem && (
        <Dialog fullWidth open={openHardDeleteDialog} onClose={() => setOpenHardDeleteDialog(false)} maxWidth='sm'>
          <DialogContent className='flex flex-col gap-4'>
            <Typography variant='h6' color='error'>
              Eliminar permanentemente
            </Typography>
            <Typography>
              Estás a punto de eliminar permanentemente el proyecto:
              <strong> {hardDeleteProjectItem.headerTitle || 'Sin título'}</strong>
            </Typography>
            <Typography color='error'>
              Esta acción no se puede deshacer. Los archivos adjuntos y los registros on-chain relacionados serán eliminados.
            </Typography>
            <TextField
              label='Motivo *'
              placeholder='Explique por qué se elimina permanentemente'
              value={hardDeleteReason}
              onChange={e => setHardDeleteReason(e.target.value)}
              multiline
              rows={3}
              fullWidth
              required
            />
          </DialogContent>
          <DialogActions>
            <Button variant='outlined' color='secondary' onClick={() => setOpenHardDeleteDialog(false)}>
              Cancelar
            </Button>
            <Button
              variant='contained'
              color='error'
              onClick={handleHardDelete}
              disabled={deleting || !hardDeleteReason.trim()}
            >
              {deleting ? 'Eliminando...' : 'Eliminar permanentemente'}
            </Button>
          </DialogActions>
        </Dialog>
      )}
    </>
  )
}

export default ProyectoArchivedTable
