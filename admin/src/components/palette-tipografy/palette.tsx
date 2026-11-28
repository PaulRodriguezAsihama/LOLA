import React, { useState } from 'react'
import { Grid, Typography, Button, Box } from '@mui/material'

type PaletteSelectorProps = {
  palettes: string[] 
  onSelect: (color: string) => void 
}

const PaletteSelector: React.FC<PaletteSelectorProps> = ({ palettes, onSelect }) => {
  const [selectedColor, setSelectedColor] = useState<string | null>(null)

  const handleColorClick = (color: string) => {
    setSelectedColor(color)
    onSelect(color)
  }

  return (
    <Box>
      <Typography variant="h6" sx={{ mb: 2 }}>
        Seleccionar Paleta de Colores
      </Typography>
      <Grid container spacing={2}>
        {palettes.map((color, index) => (
          <Grid item key={index} xs={3}>
            <Button
              onClick={() => handleColorClick(color)}
              sx={{
                width: '100%',
                height: 50,
                backgroundColor: color,
                border: selectedColor === color ? '2px solid black' : 'none',
                '&:hover': {
                  opacity: 0.8
                }
              }}
            />
          </Grid>
        ))}
      </Grid>
      {selectedColor && (
        <Typography variant="body2" sx={{ mt: 2 }}>
          Color seleccionado: <strong>{selectedColor}</strong>
        </Typography>
      )}
    </Box>
  )
}

export default PaletteSelector
