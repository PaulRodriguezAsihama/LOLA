// React Imports
import { useState, forwardRef, useEffect } from 'react'

// MUI Imports
import { Grid } from '@mui/material'
import type { TextFieldProps } from '@mui/material/TextField'

// Third-party Imports
import { format } from 'date-fns'

// Component Imports
import AppReactDatepicker from '@/libs/styles/AppReactDatepicker'
import CustomTextField from '@core/components/mui/TextField'
import { Campaigns } from '@/types/types'
import { es } from 'date-fns/locale'
import { useUpdateCampaignsMutation } from '@/peticiones/campaigns'

type CustomInputProps = TextFieldProps & {
  label: string
  end: Date | number
  start: Date | number
}
type CompanyImageProps = {
  labelName?: string
  subtitle?: string
  type?: any
  id?: string
  values?: Campaigns
  data_testidSubir?: string
  data_testidEliminar?: string
  readOnly?: boolean
}

const PickersRange = ({
  //   labelName,
  //   subtitle = 'Permitidos archivos JPG, GIF o PNG. Tamaño Prom. de 850×700 px, Tamaño Máx de 800 KB.',
  //   type,
  id,
  values,
  readOnly
  //   data_testidSubir,
  // data_testidEliminar
}: CompanyImageProps) => {
  // States
  // const [startDate, setStartDate] = useState<Date | null | undefined>(new Date())
  // const [endDate, setEndDate] = useState<Date | null | undefined>(addDays(new Date(), 15))
  const [startDateRange, setStartDateRange] = useState<Date | null>(null)
  const [endDateRange, setEndDateRange] = useState<Date | null>(null)
  const {
    mutate: updateCampaign
    // isLoading: updating
  } = useUpdateCampaignsMutation()

  // const handleOnChange = (dates: any) => {
  //   const [start, end] = dates

  //   setStartDate(start)
  //   setEndDate(end)
  // }

  useEffect(() => {
    if (values?.startDate) {
      
      const utcStartDate = new Date(values.startDate.replace('Z', '')) 
      utcStartDate.setHours(0, 0, 0, 0) 

      setStartDateRange(utcStartDate)
    }
    if (values?.endDate) {
      const utcEndDate = new Date(values.endDate.replace('Z', '')) 
      utcEndDate.setHours(23, 59,59, 0)

      setEndDateRange(utcEndDate)
    }
  }, [values])
  

const handleOnChangeRange = (dates: [Date | null, Date | null]) => {
  console.log(dates);
  
  const [start, end] = dates
  if (start) {
    start.setHours(0, 0, 0, 0) 
  }

  if (end) {
    end.setHours(23, 59, 59, 0) 
  }


  setStartDateRange(start)
  setEndDateRange(end)

  if (start && end && id) {
    const formattedStartDate = format(start, 'yyyy-MM-dd')
    const formattedEndDate = format(end, 'yyyy-MM-dd')

    updateCampaign({
      id: id,
      startDate: formattedStartDate,
      endDate: formattedEndDate,
    })
  }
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
          readOnly={readOnly}
          endDate={endDateRange as Date}
          selected={startDateRange}
          startDate={startDateRange as Date}
          shouldCloseOnSelect={false}
          minDate={new Date()}
          locale ={es}
          maxDate={new Date(new Date().setFullYear(new Date().getFullYear() + 2))}
          id='date-range-picker-months'
          onChange={handleOnChangeRange}
          customInput={
            <CustomInput label='' end={endDateRange as Date | number} start={startDateRange as Date | number} />
          }
        />
      </Grid>
    </Grid>
  )
}

export default PickersRange
