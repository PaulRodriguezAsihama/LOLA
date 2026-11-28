import React, { useState } from 'react'
import { Grid, Typography, Button, Box } from '@mui/material'

type FontSelectorProps = {
  fonts: string[] // Lista de fuentes
  onSelect: (font: string) => void // Callback para manejar la selección
}

const FontSelector: React.FC<FontSelectorProps> = ({ fonts, onSelect }) => {
  const [selectedFont, setSelectedFont] = useState<string | null>(null)

  const handleFontClick = (font: string) => {
    setSelectedFont(font)
    onSelect(font)
  }

  return (
    <Box>
      <Typography variant="h6" sx={{ mb: 2 }}>
        Seleccionar Tipo de Letra
      </Typography>
      <Grid container spacing={2}>
        {fonts.map((font, index) => (
          <Grid item key={index} xs={6}>
            <Button
              onClick={() => handleFontClick(font)}
              sx={{
                width: '100%',
                textTransform: 'none',
                fontFamily: font,
                border: selectedFont === font ? '2px solid black' : '1px solid #ccc',
                '&:hover': {
                  opacity: 0.8
                }
              }}
            >
              {font}
            </Button>
          </Grid>
        ))}
      </Grid>
      {selectedFont && (
        <Typography variant="body2" sx={{ mt: 2, fontFamily: selectedFont }}>
          Letra seleccionada: <strong>{selectedFont}</strong>
        </Typography>
      )}
    </Box>
  )
}

export default FontSelector
