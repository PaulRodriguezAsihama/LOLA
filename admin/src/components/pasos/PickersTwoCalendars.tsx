'use client'

// React Imports
import React, { forwardRef } from 'react'

// MUI Imports
import { Grid } from '@mui/material'
import type { TextFieldProps } from '@mui/material/TextField'

// Third-party Imports
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
// Component Imports
import AppReactDatepicker from '@/libs/styles/AppReactDatepicker'
import CustomTextField from '@core/components/mui/TextField'

type PickersTwoCalendarsProps = {
  start: Date | null
  end: Date | null
  canChangeStart?: boolean
  canChangeEnd?: boolean
  onDateRangeChange: (start: Date | null, end: Date | null) => void
}


const CustomInputStart = forwardRef<HTMLInputElement, TextFieldProps & { dateValue?: Date }>(
  ({ dateValue, label, ...rest }, ref) => {
    const displayValue = dateValue ? format(dateValue, 'dd/MM/yyyy') : ''
    return (
      <CustomTextField
        {...rest}
        fullWidth
        inputRef={ref}
        label={label}
        value={displayValue}
          />
    )
  }
)
CustomInputStart.displayName = 'CustomInputStart'

const CustomInputEnd = forwardRef<HTMLInputElement, TextFieldProps & { dateValue?: Date }>(
  ({ dateValue, label, ...rest }, ref) => {
    const displayValue = dateValue ? format(dateValue, 'dd/MM/yyyy') : ''
    return <CustomTextField {...rest} fullWidth inputRef={ref} label={label} value={displayValue} />
  }
)
CustomInputEnd.displayName = 'CustomInputEnd'

const PickersTwoCalendars = ({
  start,
  end,
  canChangeStart = true,
  canChangeEnd = true,
  onDateRangeChange
}: PickersTwoCalendarsProps) => {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const handleChangeStart = (date: Date | null) => {
    if (date && date < today) {
      alert('La fecha de inicio no puede ser menor al día de hoy.')
      return
    }
    onDateRangeChange(date, end)
  }

  const handleChangeEnd = (date: Date | null) => {
    if (date && start && date <= start) {
      alert('La fecha de fin debe ser mayor a la fecha de inicio.')
      return
    }
    onDateRangeChange(start, date)
  }

  return (
    <Grid container spacing={3}>
       <Grid item xs={12} sm={6}>
        <AppReactDatepicker
          selected={start || undefined}
          onChange={handleChangeStart}
          disabled={!canChangeStart}
          monthsShown={1}
          locale={es}
          minDate={today}
          customInput={<CustomInputStart label='Fecha inicio' dateValue={start as Date | undefined} />}
        />
      </Grid>

      <Grid item xs={12} sm={6}>
      <AppReactDatepicker
          selected={end || undefined}
          onChange={handleChangeEnd}
          disabled={!canChangeEnd}
          monthsShown={1}
          locale={es}
          minDate={start || today}
          customInput={<CustomInputEnd label='Fecha fin' dateValue={end as Date | undefined} />}
        />
      </Grid>
    </Grid>
  )
}

export default PickersTwoCalendars
