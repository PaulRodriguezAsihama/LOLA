'use client'

import { useState, useMemo, useEffect } from 'react'

import Link from 'next/link'

import Card from '@mui/material/Card'

import Typography from '@mui/material/Typography'

import Chip from '@mui/material/Chip'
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
import { Button, CardContent, CardHeader, TablePagination } from '@mui/material'
import CustomTextField from '@/@core/components/mui/TextField'

import { colorEstadoProyecto, traducirEstadoProyecto } from '@/helpers/traducirDeBack'
import { es } from 'date-fns/locale'

declare module '@tanstack/table-core' {
  interface FilterFns {
    fuzzy: FilterFn<unknown>
  }
  interface FilterMeta {
    itemRank: RankingInfo
  }
}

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

const dateSortFn: SortingFnOption<Project> = (rowA, rowB, columnId) => {
  const dateA = rowA.getValue<Date | null>(columnId)
  const dateB = rowB.getValue<Date | null>(columnId)

  if (!dateA && !dateB) return 0

  if (!dateA) return 1

  if (!dateB) return -1

  return dateA.getTime() - dateB.getTime()
}

const ProyectoNoticiasListTable = ({ projectsData }: { projectsData?: Project[] }) => {
  const [rowSelection, setRowSelection] = useState({})
  const [data, setData] = useState(...[projectsData])
  const [filteredData, setFilteredData] = useState(data)
  const [globalFilter, setGlobalFilter] = useState('')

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

  const columns = useMemo<ColumnDef<Project, any>[]>(
    () => [
      columnHelper.accessor('nro', {
        header: () => <div className='text-center w-full'>NRO.</div>,
        enableSorting: true,
        cell: ({ row }) => (
          <div className='flex items-center justify-center'>
            <div className='text-center'>
              <Typography className='font-medium text-center' color='text.primary'>
                {row.index + 1}
              </Typography>
            </div>
          </div>
        )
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
            <Button
              className='px-4 py-2 bg-[#50B986] text-white hover:bg-[#3e976e] transition-colors duration-200'
              disabled={row?.original?.state !== 'active'}
            >
              <Link href={`noticias/${row.original.id}`} className='flex text-white'>
                Noticias
              </Link>
            </Button>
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

  return (
    <>
      <CardHeader
        title={
          <div>
            <span className='text-gray-400 text-2xl'>Proyectos </span>
            <span className='font-bold text-[#214e6e] text-2xl'>/ Noticias</span>
          </div>
        }
        sx={{ marginBottom: 4, padding: 0 }}
      />
      <Card>
        <CardContent>
          <div className='flex flex-col sm:flex-row items-center gap-4 is-full sm:is-auto'>
            <DebouncedInput
              value={globalFilter ?? ''}
              onChange={value => setGlobalFilter(String(value))}
              placeholder='Buscar'
              className='w-full sm:w-[500px]'
            />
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
                                      header.column.getIsSorted() === 'asc' ? 'text-black' : 'text-gray-400'
                                    }`}
                                  />
                                  <i
                                    className={`tabler-chevron-down text-sm ${
                                      header.column.getIsSorted() === 'desc' ? 'text-black' : 'text-gray-400'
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
    </>
  )
}

export default ProyectoNoticiasListTable
