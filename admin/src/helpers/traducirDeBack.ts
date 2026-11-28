export const traducirEstado = (estado: string | undefined) => {
  switch (estado) {
    case 'pending':
      return 'Sin Verificar'

    case 'accepted':
      return 'Verificado'

    case 'rejected':
      return 'Verificación Denegada'
  }
}
export const traducirEstadoProyecto = (estado: string | undefined) => {
  switch (estado) {
    case 'draft':
      return 'Borrador'
    case 'inPostRequest':
      return 'En solicitud'
    case 'active':
      return 'Activo'
    case 'closed':
      return 'Cerrado'
    case 'aborted':
      return 'Abortado'
    case 'NOT_STARTED':
      return 'No comenzó'
    case 'ACTIVE':
      return 'Activo'
    case 'MIN_REACHED':
      return 'Meta mínima Alcanzada'
    case 'TARGET_REACHED':
      return 'Meta Alcanzada'
    case 'SUCCESS':
      return 'Exitoso'
    case 'FAILED':
      return 'Fallo'
    case 'CANCELLED':
      return 'Cancelado'
  }
}

export const colorEstadoProyecto = (estado: string | undefined) => {
  switch (estado) {
    case 'draft':
      return 'secondary'

    case 'inPostRequest':
      return 'warning'

    case 'active':
      return 'success'
    case 'closed':
      return 'error'
    case 'aborted':
      return 'error'
    case 'NOT_STARTED':
      return 'primary'
    case 'ACTIVE':
      return 'info'
    case 'MIN_REACHED':
      return 'info'
    case 'TARGET_REACHED':
      return 'success'
    case 'SUCCESS':
      return 'success'
    case 'FAILED':
      return 'error'
    case 'CANCELLED':
      return 'error'
  }
}
export const traducirRol = (rol: string | undefined) => {
  switch (rol) {
    case 'USER':
      return 'Usuario'

    case 'ADM':
      return 'Administrador'

    case 'SUPER':
      return 'Super Usuario'
  }
}

export const formatDate = (dateString: string) => {
  if (!dateString) return 'Sin fecha'
  const date = new Date(dateString)
  const day = date.getDate().toString().padStart(2, '0')
  const month = date.toLocaleString('default', { month: 'short' }).toUpperCase()
  const capitalizedMonth = month.charAt(0).toUpperCase() + month.slice(1).toLowerCase()
  const year = date.getFullYear()
  return `${day} ${capitalizedMonth} ${year}`
}
