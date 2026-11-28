// React imports
import { forwardRef } from 'react'

// MUI imports
import Autocomplete from '@mui/material/Autocomplete'
import type { AutocompleteProps } from '@mui/material/Autocomplete'

const CustomAutocomplete = forwardRef<any, AutocompleteProps<any, any, any, any, any>>(
  (props, ref) => {
    return (
      // eslint-disable-next-line lines-around-comment
      <Autocomplete {...props} ref={ref} />
    )
  }
) as typeof Autocomplete

export default CustomAutocomplete
