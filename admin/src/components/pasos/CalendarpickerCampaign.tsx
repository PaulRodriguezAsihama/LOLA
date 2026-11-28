// React Imports
import {  forwardRef,  } from 'react'

// MUI Imports
import { Grid } from '@mui/material'
import type { TextFieldProps } from '@mui/material/TextField'

// Third-party Imports
import { format } from 'date-fns'

// Component Imports
import AppReactDatepicker from '@/libs/styles/AppReactDatepicker'
import CustomTextField from '@core/components/mui/TextField'


type CustomInputProps = TextFieldProps & {
  label: string
  end: Date | number
  start: Date | number
}

const PickersRangeCampaign = ({
  onDateRangeChange,
  start,
  end,
  readOnly,
  canChangeStart = true,
  canChangeEnd = true
}: {
  onDateRangeChange: (start: Date | null, end: Date | null) => void
  start: Date | null
  end: Date | null
  readOnly?: boolean
  canChangeStart?: boolean
  canChangeEnd?: boolean
}) => {
  // States

  const handleOnChangeRange = (dates: [Date | null, Date | null]) => {
    const [newStart, newEnd] = dates

    let finalStart = start
    let finalEnd = end

    if (canChangeStart && newStart) {
      const s = new Date(newStart)
      s.setHours(0, 0, 0, 0)
      finalStart = s
    }

    if (canChangeEnd && newEnd) {
      const e = new Date(newEnd)
      e.setHours(0, 0, 0, 0)
      finalEnd = e
    }


    onDateRangeChange(finalStart, finalEnd)
  }

  const CustomInput = forwardRef((props: CustomInputProps, ref) => {
    const { label, start, end, ...rest } = props

    const startDate = start ? format(start, 'dd/MM/yyyy') : ''
    const endDate = end ? ` - ${format(end, 'dd/MM/yyyy')}` : ''

    const value = `${startDate}${endDate !== null ? endDate : ''}`

    return <CustomTextField fullWidth inputRef={ref} {...rest} label={label} value={value} />
  })

  return (
    <Grid container spacing={6}>
      <Grid item xs={12}>
        <AppReactDatepicker
          selectsRange
          monthsShown={2}
          shouldCloseOnSelect={false}
          readOnly={readOnly}
          startDate={start || undefined} // si start es null, pasa undefined
          endDate={end || undefined}
          onChange={handleOnChangeRange}
          id='date-range-picker-months-campaign'
          customInput={<CustomInput label='' end={end as Date | number} start={start as Date | number} />}
        />
      </Grid>
    </Grid>
  )
}

export default PickersRangeCampaign
