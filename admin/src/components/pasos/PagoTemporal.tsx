'use client'

// React Imports

import Typography from '@mui/material/Typography'

import {
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  IconButton,
  CircularProgress
} from '@mui/material'

import OpenDialogOnElementClick from '../dialogs/OpenDialogOnElementClick'
import AñadirPagoDialog from '../dialogs/añadirPago'
import { TemporalPayment } from '@/types/types'
import { useEffect, useState } from 'react'
import { useDeletePaymentsMutation } from '@/peticiones/campaigns'
type CompanyImageProps = {
  labelName?: string
  subtitle?: string
  type?: any
  initialValues?: any
  id?: string
  values?: TemporalPayment[]
  data_testidSubir?: string
  data_testidEliminar?: string
  readOnly?: boolean
}

const PagoTemporal = ({
  //   labelName,
  //   subtitle = 'Permitidos archivos JPG, GIF o PNG. Tamaño Prom. de 850×700 px, Tamaño Máx de 800 KB.',
  //   type,
  id,
  values,
  readOnly,
  initialValues,
  //   data_testidSubir,
  data_testidEliminar
}: CompanyImageProps) => {
  // States
  const [payments, setPayments] = useState<TemporalPayment[]>([])
  const { mutate: deletePayments, isLoading } = useDeletePaymentsMutation()
  const [validationMessage, setValidationMessage] = useState<string | null>(null)
  useEffect(() => {
    if (values?.length) {
      const sorted = [...values].sort((a, b) => new Date(a.paymentDate).getTime() - new Date(b.paymentDate).getTime())
      setPayments(sorted)
    }
  }, [values])

  useEffect(() => {
    const totalRatio = payments.reduce((sum, payment) => sum + (payment.ratio || 0), 0)
    if (totalRatio > 100) {
      setValidationMessage('La suma del capital estimado a devolver no debe exceder el 100%.')
    } else if (totalRatio < 100) {
      setValidationMessage('La suma del capital estimado a devolver debe ser igual a 100%.')
    } else {
      setValidationMessage(null) // Suma válida
    }
  }, [payments])

  const handleDelete = (paymentId: string) => {
    deletePayments(
      { id: paymentId },
      {
        onSuccess: () => {
          setPayments(prevPayments => prevPayments.filter(payment => payment.id !== paymentId))
        },
        onError: () => {
          console.error('Error al eliminar el pago')
        }
      }
    )
  }

  return (
    <>
      <div
        style={{
          marginLeft: 5,
          marginBottom: 5
        }}
      >
        <Typography fontWeight='bold' sx={{ alignSelf: 'start' }}>
          Cantidad de pagos
        </Typography>
        <OpenDialogOnElementClick
          element={Button}
          disableButton={readOnly}
          elementProps={{
            variant: 'contained',
            color: 'primary',
            children: 'Añadir nuevo pago',
            'aria-label': 'Otorgar verificacion del Usuario'
          }}
          dialog={AñadirPagoDialog}
          dialogProps={{
            data: {
              id: id,
              values: initialValues
            }
          }}
          data_testid='añadir-pago-tabla'
        />
        {validationMessage && (
          <Typography variant='body2' color='error' sx={{ marginTop: 1 }} data-testid='mensaje-validacion'>
            {validationMessage}
          </Typography>
        )}
      </div>
      <TableContainer
        component={Paper}
        sx={{
          border: '1px solid rgba(0, 0, 0, 0.12)',
          borderRadius: '4px',
          overflowX: 'auto',
          width: '100%'
        }}
      >
        <Table
          sx={{
            '& .MuiTableCell-root': {
              border: '1px solid rgba(0, 0, 0, 0.12)',
              textAlign: 'center'
            },
            '& .MuiTableRow-root': {
              justifyContent: 'center'
            }
          }}
        >
          <TableHead>
            <TableRow>
              <TableCell># de Pago</TableCell>
              <TableCell>Fecha de Pago</TableCell>
              <TableCell>% Capital Estimado a Devolver</TableCell>
              <TableCell>% Ganancias Estimadas a Entregar</TableCell>
              <TableCell>Eliminar</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {payments.map((row, index) => {
              const date = new Date(row.paymentDate)
              const formattedDate = `${date.getUTCDate()} ${date.toLocaleString('es-ES', { month: 'short', timeZone: 'UTC' })} ${date.getUTCFullYear()}`


              return (
                <TableRow key={row.id}>
                  <TableCell>{index + 1}</TableCell>
                  <TableCell>{formattedDate}</TableCell>
                  <TableCell>{row.ratio}%</TableCell>
                  <TableCell>{row.profitability}%</TableCell>
                  <TableCell>
                    <IconButton
                      disabled={readOnly || isLoading}
                      aria-label='Eliminar pago'
                      onClick={() => handleDelete(row.id)}
                      data-testid={data_testidEliminar}
                    >
                      {isLoading ? <CircularProgress color='inherit' /> : <i className='tabler-trash' />}
                    </IconButton>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </TableContainer>
    </>
  )
}

export default PagoTemporal
