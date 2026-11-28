'use client'

// React Imports
import { useEffect, useState, useMemo } from 'react'

// MUI Imports
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import Typography from '@mui/material/Typography'
import Chip from '@mui/material/Chip'
import IconButton from '@mui/material/IconButton'
import TablePagination from '@mui/material/TablePagination'
import type { TextFieldProps } from '@mui/material/TextField'

// Third-party Imports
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
import type { ColumnDef, FilterFn } from '@tanstack/react-table'
import type { RankingInfo } from '@tanstack/match-sorter-utils'

// Type Imports
import type { ThemeColor } from '@core/types'

// Component Imports

import TablePaginationComponent from '@components/TablePaginationComponent'
import CustomTextField from '@core/components/mui/TextField'

// Style Imports
import tableStyles from '@core/styles/table.module.css'
import { User } from '@/types/types'
import { formatDate, traducirEstado, traducirRol } from '@/helpers/traducirDeBack'
import VerificarUsuarioDialog from '@/components/dialogs/verificar-usuario'
import OpenDialogOnElementClick from '@/components/dialogs/OpenDialogOnElementClick'
import BloquearUsuarioDialog from '@/components/dialogs/bloquear-usuario'
import RolUsuarioDialog from '@/components/dialogs/rol-usuario'

declare module '@tanstack/table-core' {
  interface FilterFns {
    fuzzy: FilterFn<unknown>
  }
  interface FilterMeta {
    itemRank: RankingInfo
  }
}

type UsersTypeWithAction = User & {
  action?: string
}

type UserStatusType = {
  [key: string]: ThemeColor
}

// Styled Components

const fuzzyFilter: FilterFn<any> = (row, columnId, value, addMeta) => {
  // Rank the item
  const itemRank = rankItem(row.getValue(columnId), value)

  // Store the itemRank info
  addMeta({
    itemRank
  })

  // Return if the item should be filtered in/out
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
} & Omit<TextFieldProps, 'onChange'>) => {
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

const userStatusObj: UserStatusType = {
  accepted: 'success',
  pending: 'warning',
  rejected: 'secondary',
  bloqueado: 'error'
}

// Column Definitions
const columnHelper = createColumnHelper<UsersTypeWithAction>()

const UsuarioListTable = ({ tableData }: { tableData?: User[]; limit?: number }) => {
  // States

  const [rowSelection, setRowSelection] = useState({})
  const [data, setData] = useState(...[tableData])
  const [filteredData, setFilteredData] = useState(data)
  const [globalFilter, setGlobalFilter] = useState('')

  useEffect(() => {
    if (tableData) {
      const updatedData = tableData.map((item, index) => ({
        ...item,
        nro: index + 1 // Genera el índice de la fila
      }))
      setData(updatedData)
      setFilteredData(updatedData)
    }
  }, [tableData])

  // Hooks

  const columns = useMemo<ColumnDef<UsersTypeWithAction, any>[]>(
    () => [
      columnHelper.accessor('nro', {
        header: 'NRO.',
        enableSorting: true,
        cell: ({ row }) => <div className='text-center'>{row.index + 1}</div>
      }),
      columnHelper.accessor('name', {
        header: 'USUARIO',
        enableSorting: true,
        cell: ({ row }) => {
          const { name, lastName } = row.original

          let displayName = 'Sin nombre'
          if (name && lastName) {
            displayName = `${name} ${lastName}`
          } else if (name) {
            displayName = name
          } else if (lastName) {
            displayName = lastName
          }
          return (
            <div className='flex items-center gap-4'>
              <div className='flex flex-col '>
                <Typography color='text.primary' className='font-medium'>
                  {displayName}
                </Typography>
                <Typography variant='body2'>{row.original.email ? row.original.email : 'Sin email'}</Typography>
              </div>
            </div>
          )
        }
      }),

      columnHelper.accessor('createdAt', {
        header: 'FECHA DE REGISTRO',
        enableSorting: true,
        cell: ({ row }) => (
          <div className='flex items-center gap-2'>
            {/* <Icon
              className={userRoleObj[row.original.role].icon}
              sx={{ color: `var(--mui-palette-${userRoleObj[row.original.role].color}-main)` }}
            /> */}
            <Typography className='capitalize' color='text.primary'>
              {row.original.createdAt ? formatDate(row.original.createdAt) : 'Sin Fecha'}
            </Typography>
          </div>
        )
      }),
      columnHelper.accessor(row => row.identityRequests?.[0]?.state || 'Sin estado', {
        header: 'Estado',
        enableSorting: false,
        cell: ({ row }) => (
          <div className='flex items-center gap-3'>
            <Chip
              variant='tonal'
              label={
                row.original?.blocked == true
                  ? 'Bloqueado'
                  : row.original?.identityRequests?.[0]?.state
                    ? traducirEstado(row.original?.identityRequests?.[0]?.state)
                    : 'Sin Estado'
              }
              size='small'
              color={
                userStatusObj[
                  row.original?.blocked == true
                    ? 'bloqueado'
                    : row.original?.identityRequests?.[0]?.state
                      ? row.original?.identityRequests?.[0]?.state
                      : ''
                ]
              }
              className='capitalize'
            />
          </div>
        )
      }),
      columnHelper.accessor('role', {
        header: 'ROL',
        enableSorting: false,
        cell: ({ row }) => (
          <div className='flex items-center gap-2'>
            {/* <Icon
              className={userRoleObj[row.original.role].icon}
              sx={{ color: `var(--mui-palette-${userRoleObj[row.original.role].color}-main)` }}
            /> */}
            <Typography className='capitalize' color='text.primary'>
              {row.original.role ? traducirRol(row.original.role) : 'Sin Rol'}
            </Typography>
          </div>
        )
      }),

      columnHelper.accessor('action', {
        header: 'ACCIONES',
        enableSorting: false,
        cell: ({ row }) => (
          <div className='flex items-center'>
            <OpenDialogOnElementClick
              element={IconButton}
              elementProps={{
                'aria-label': 'View Edit',
                children: <i className='tabler-eye text-textSecondary' />
              }}
              dialog={VerificarUsuarioDialog}
              dialogProps={{ data: row.original }}
            />
            {row.original.role == 'ADM' ? (
              <OpenDialogOnElementClick
                element={IconButton}
                elementProps={{
                  'aria-label': 'View Block',
                  children: <i className='tabler-lock text-textSecondary' />
                }}
                dialog={BloquearUsuarioDialog}
                dialogProps={{ data: row.original }}
              />
            ) : null}
            {row.original?.identityRequests?.[0]?.state == 'accepted' ? (
              <OpenDialogOnElementClick
                element={IconButton}
                elementProps={{
                  'aria-label': 'View Role',
                  children: <i className='tabler-user-shield text-textSecondary' />
                }}
                dialog={RolUsuarioDialog}
                dialogProps={{ data: row.original }}
              />
            ) : null}
          </div>
        )
      })
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, filteredData]
  )

  const table = useReactTable({
    data: filteredData as User[],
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
    getCoreRowModel: getCoreRowModel(),
    onGlobalFilterChange: setGlobalFilter,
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
        className='pbe-4'
        title={
          <div>
            <span className='text-gray-400 text-2xl'>Usuarios </span>
            <span className='font-bold text-[#214e6e] text-2xl'>/ Lista</span>
          </div>
        }
        sx={{ marginBottom: 2, padding: 0 }}
      />
      <Card>
        <div className='flex justify-between flex-col items-start md:flex-row md:items-center p-6 border-bs gap-4'>
          <div className='flex flex-col sm:flex-row w-full sm:w-[400px] lg:w-[600px] items-start sm:items-center gap-4'>
            <DebouncedInput
              value={globalFilter ?? ''}
              onChange={value => setGlobalFilter(String(value))}
              placeholder='Buscar Usuario'
              className='w-full sm:w-[400px] lg:w-[600px]'
            />
          </div>
        </div>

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

            {table.getFilteredRowModel().rows.length === 0 ? (
              <tbody>
                <tr>
                  <td colSpan={table.getVisibleFlatColumns().length} className='text-center'>
                    No existen datos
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
          onPageChange={(_, page) => {
            table.setPageIndex(page)
          }}
        />
      </Card>
    </>
  )
}

export default UsuarioListTable
