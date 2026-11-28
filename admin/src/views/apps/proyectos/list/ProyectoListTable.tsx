'use client'

// React Imports
import { useState, useMemo, useEffect } from 'react'

// Next Imports
import Link from 'next/link'

// MUI Imports
import Card from '@mui/material/Card'
// import CardContent from '@mui/material/CardContent'
// import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
// import Checkbox from '@mui/material/Checkbox'
import Chip from '@mui/material/Chip'
import IconButton from '@mui/material/IconButton'
import { format } from 'date-fns'

import classnames from 'classnames'
import { rankItem } from '@tanstack/match-sorter-utils'
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
  getFilteredRowModel,
  getFacetedRowModel,
  getFacetedUniqueValues,
  getFacetedMinMaxValues,
  getPaginationRowModel,
  getSortedRowModel
} from '@tanstack/react-table'
import type { ColumnDef, FilterFn, SortingFnOption } from '@tanstack/react-table'
import type { RankingInfo } from '@tanstack/match-sorter-utils'

import TablePaginationComponent from '@components/TablePaginationComponent'

import tableStyles from '@core/styles/table.module.css'
import { Project } from '@/types/types'
import { Button, CardContent, CardHeader, CircularProgress, TablePagination, Tooltip } from '@mui/material'
import CustomTextField from '@/@core/components/mui/TextField'
import { useCreateProjectMutation } from '@/peticiones/projects'
import { useRouter } from 'next/navigation'
import { colorEstadoProyecto, traducirEstadoProyecto } from '@/helpers/traducirDeBack'
import OpenDialogOnElementClick from '@/components/dialogs/OpenDialogOnElementClick'
import { es } from 'date-fns/locale'
import CancelarProyectoDialog from '@/components/dialogs/cancelarProyecto'
import CambiarEstadoDialog from '@/components/dialogs/cambiar-estado'
import ConnectWalletButton from '../verify/verifyWallet'
// import OptionMenu from '@/@core/components/option-menu'

declare module '@tanstack/table-core' {
  interface FilterFns {
    fuzzy: FilterFn<unknown>
  }
  interface FilterMeta {
    itemRank: RankingInfo
  }
}

// type InvoiceTypeWithAction = InvoiceType & {
//   action?: string
// }

// type InvoiceStatusObj = {
//   [key: string]: {
//     icon: string
//     color: ThemeColor
//   }
// }

const fuzzyFilter: FilterFn<any> = (row, columnId, value, addMeta) => {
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

const columnHelper = createColumnHelper<Project>()

const dateSortFn: SortingFnOption<Project> = (rowA, rowB, columnId) => {
  const dateA = rowA.getValue<Date | null>(columnId)
  const dateB = rowB.getValue<Date | null>(columnId)

  if (!dateA && !dateB) return 0
  if (!dateA) return 1
  if (!dateB) return -1

  return dateA.getTime() - dateB.getTime()
}

const ProyectoListTable = ({ projectsData, role }: { projectsData?: Project[]; role: any }) => {
  // States
  // const [status] = useState<InvoiceType['invoiceStatus']>('')
  const router = useRouter()
  const { mutate: createProject, isLoading: creating } = useCreateProjectMutation()
  const userRole = role
  const [rowSelection, setRowSelection] = useState({})
  const [data, setData] = useState(...[projectsData])
  const [filteredData, setFilteredData] = useState(data)
  const [globalFilter, setGlobalFilter] = useState('')
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false)
  const [selectedProject, setSelectedProject] = useState<Project | null>(null)

  useEffect(() => {
    if (projectsData) {
      const updatedData = projectsData.map((item, index) => ({
        ...item,
        nro: index + 1
      }))
      setData(updatedData)
      setFilteredData(updatedData)
    }
  }, [projectsData])

  const handleDeleteProject = (projectId: string) => {
    setData(prevData => prevData?.filter(project => project.id !== projectId))
    setFilteredData(prevData => prevData?.filter(project => project.id !== projectId))
    setOpenDeleteDialog(false)
  }

  const columns = useMemo<ColumnDef<Project, any>[]>(
    () => [
      columnHelper.accessor('isCorrect', {
        header: () => (
          <div className='text-center w-full'>
            <i className='tabler-trending-up ' />
          </div>
        ),
        cell: ({ row }) => (
          <div className='flex items-center justify-center'>
            <div>
              <i
                className={
                  row?.original?.isCorrect == false
                    ? 'tabler-alert-triangle text-error'
                    : 'tabler-checks text-success'
                }
              />
            </div>
          </div>
        ),
        enableSorting: false
      }),
      columnHelper.accessor(row => row?.headerTitle || 'Sin título', {
        id: 'headerTitle',
        header: 'Proyecto',
        sortingFn: 'alphanumeric',
        enableSorting: true,
        enableGlobalFilter: true,
        cell: ({ row }) => (
          <div className='flex items-center gap-3'>
            <div className='flex flex-col'>
              <Typography className='font-medium' color='text.primary'>
                {row.original.headerTitle || 'Sin título'}
              </Typography>
              <Typography variant='body2'>{row.original.company?.name || 'No tiene nombre'}</Typography>
            </div>
            {row.original.isCollateralLocked && (
              <Tooltip title='Si no deposita la garantía antes de tiempo la campaña se cancelará' arrow>
                <i className='tabler-alert-triangle-filled text-error' />
              </Tooltip>
            )}
          </div>
        )
      }),

      columnHelper.accessor(
        row => {
          const startDate = row.campaigns?.[0]?.startDate
          return startDate ? new Date(startDate) : null
        },
        {
          id: 'startDate',
          header: () => <div className='text-center w-full'>FECHA DE LANZAMIENTO</div>,
          enableSorting: true,
          enableGlobalFilter: false,
          sortingFn: dateSortFn,
          cell: ({ row }) => {
            const startDate = row.original?.campaigns?.[0]?.startDate
            if (!startDate)
              return <Typography className='flex items-center justify-center'>Sin fecha de lanzamiento</Typography>
            const [year, month, day] = startDate.split('T')[0].split('-')
            const dateObj = new Date(Number(year), Number(month) - 1, Number(day))

            const formattedDate = format(dateObj, 'dd MMM yyyy', { locale: es })
            return <Typography className='flex items-center justify-center'>{formattedDate}</Typography>
          }
        }
      ),
      columnHelper.accessor('state', {
        header: () => <div className='text-center w-full'>ESTADO</div>,
        enableSorting: true,
        enableGlobalFilter: false,
        cell: ({ row }) => (
          <div className='flex items-center justify-center'>
            <Chip
              label={traducirEstadoProyecto(
                row?.original?.state == 'active' ? row?.original?.campaigns?.[0]?.state : row?.original?.state
              )}
              color={colorEstadoProyecto(
                row?.original?.state == 'active' ? row?.original?.campaigns?.[0]?.state : row?.original?.state
              )}
              size='small'
              variant='filled'
              className='capitalize'
            />
          </div>
        )
      }),
      columnHelper.accessor('action', {
        header: () => <div className='text-center w-full'>Acciones</div>,
        cell: ({ row }) => (
          <div className='flex items-center justify-center'>
            <Tooltip title='Editar'>
              <IconButton>
                <Link href={`proyectos/${row.original.id}/edit`} className='flex'>
                  <i className='tabler-edit text-textSecondary' />
                </Link>
              </IconButton>
            </Tooltip>

            {row.original.state == 'active' &&
            !['TARGET_REACHED', 'SUCCESS', 'FAILED', 'CANCELLED'].includes(
              row.original?.campaigns?.[0]?.state || ''
            ) ? (
              <OpenDialogOnElementClick
                element={props => (
                  <Tooltip title='Cambiar fechas o eliminar campaña' arrow>
                    <IconButton {...props}>
                      <i className='tabler-file-orientation text-textSecondary' />
                    </IconButton>
                  </Tooltip>
                )}
                elementProps={{
                  'aria-label': 'Eliminar'
                }}
                dialog={CambiarEstadoDialog}
                dialogProps={{ data: row.original }}
              />
            ) : null}

            {row.original.state == 'draft' || row.original.state == 'inPostRequest' ? (
              <Tooltip title='Eliminar'>
                <IconButton
                  onClick={() => {
                    setSelectedProject(row.original)
                    setOpenDeleteDialog(true)
                  }}
                >
                  <i className='tabler-trash text-textSecondary' />
                </IconButton>
              </Tooltip>
            ) : null}
          </div>
        ),
        enableSorting: false
      })
    ],

    [data, filteredData]
  )

  const table = useReactTable({
    data: filteredData || [],
    columns,
    filterFns: {
      fuzzy: fuzzyFilter
    },
    state: {
      rowSelection,
      globalFilter
    },
    initialState: {
      pagination: {
        pageSize: 10
      }
    },
    enableRowSelection: true,
    globalFilterFn: fuzzyFilter,
    onRowSelectionChange: setRowSelection,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getFacetedRowModel: getFacetedRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
    getFacetedMinMaxValues: getFacetedMinMaxValues()
  })
  const handleCreateProject = () => {
    createProject(undefined, {
      onSuccess: data => {
        router.push(`proyectos/${data.id}/edit`)
      }
    })
  }

  return (
    <>
      <CardHeader
        title={
          <div>
            <Typography color='primary'>Proyectos </Typography>
            <Typography color='primary' className='font-bold'>
              / Lista
            </Typography>
          </div>
        }
        sx={{ marginBottom: 4, padding: 0 }}
      />
      <Card>
        <CardContent>
          <div className='grid grid-cols-1 sm:grid-cols-3 gap-4'>
            <DebouncedInput
              value={globalFilter ?? ''}
              onChange={value => setGlobalFilter(String(value))}
              placeholder='Buscar'
              className='w-full'
            />
            <div className='flex justify-center'>
              <div className='w-[70%]'>
                <ConnectWalletButton />
              </div>
            </div>
            <div className='flex justify-center'>
              <div className='w-[70%]'>
                <Button
                  variant='contained'
                  data-testid='boton-crear-proyecto'
                  startIcon={<i className='tabler-plus' />}
                  onClick={handleCreateProject}
                  className='w-full'
                >
                  {creating ? <CircularProgress size={20} color='inherit' /> : 'Crear Proyecto'}
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
      <div className='mt-5'></div>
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
                            className={classnames({
                              'flex items-center': header.column.getIsSorted(),
                              'cursor-pointer select-none': header.column.getCanSort()
                            })}
                            onClick={header.column.getToggleSortingHandler()}
                          >
                            <div className='flex items-center gap-2'>
                              {flexRender(header.column.columnDef.header, header.getContext())}
                              {header.column.getCanSort() && (
                                <div className='flex  flex-col items-center justify-center'>
                                  <i
                                    className={`tabler-chevron-up text-sm ${
                                      header.column.getIsSorted() === 'asc' ? 'text-textPrimary' : 'text-textSecondary'
                                    }`}
                                  />
                                  <i
                                    className={`tabler-chevron-down text-sm ${
                                      header.column.getIsSorted() === 'desc' ? 'text-textPrimary' : 'text-textSecondary'
                                    }`}
                                  />
                                </div>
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
                  .getRowModel()
                  .rows.slice(0, table.getState().pagination.pageSize)
                  .map(row => {
                    return (
                      <tr key={row.id} className={classnames({ selected: row.getIsSelected() })}>
                        {row.getVisibleCells().map(cell => (
                          <td key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>
                        ))}
                      </tr>
                    )
                  })}
              </tbody>
            )}
          </table>
        </div>
        <TablePagination
          component={() => <TablePaginationComponent table={table} />}
          count={table.getFilteredRowModel().rows.length}
          rowsPerPage={table.getState().pagination.pageSize}
          page={table.getState().pagination.pageIndex}
          onPageChange={(_, page) => table.setPageIndex(page)}
        />
      </Card>
      {openDeleteDialog && selectedProject && (
        <CancelarProyectoDialog
          open={openDeleteDialog}
          setOpen={setOpenDeleteDialog}
          data={{ id: selectedProject.id }}
          onDelete={() => handleDeleteProject(selectedProject.id)}
        />
      )}
    </>
  )
}

export default ProyectoListTable
