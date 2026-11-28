import * as yup from 'yup'
const allowedChannelTypes = ['linkedin', 'facebook', 'instagram', 'twitter'] as const
const regexUrl = /^https?:\/\/([\w\-]+\.)+[a-z]{2,6}(\/[\w\-./?%&=]*)?$/;

export const adicionarmiembroValidationSchema = yup.object().shape({
  name: yup
    .string()
    .trim()
    .transform(value => (value === '' ? undefined : value))
    .matches(/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/, 'El nombre solo debe contener letras')
    .min(3, 'Mínimo 3 caracteres')
    .max(64, 'Máximo 64 caracteres')
    .required('El nombre es requerido'),
  lastName: yup
    .string()
    .trim()
    .transform(value => (value === '' ? undefined : value))
    .matches(/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/, 'El apellido solo debe contener letras')
    .min(3, 'Mínimo 3 caracteres')
    .max(64, 'Máximo 64 caracteres')
    .required('El apellido es requerido'),
  email: yup
    .string()
    .trim()
    .min(3, 'Mínimo 3 caracteres')
    .max(100, 'Máximo 100 caracteres')
    .email('Debe ser un email')
    .required('El email es requerido'),
  position: yup
    .string()
    .trim()
    .min(3, 'Mínimo 3 caracteres')
    .transform(value => (value === '' ? undefined : value))
    .max(100, 'Máximo 100 caracteres')
    .required('La posición es requerida'),
  experience: yup
    .string()
    .trim()
    .min(3, 'Mínimo 3 caracteres')
    .transform(value => (value === '' ? undefined : value))
    .max(100, 'Máximo 100 caracteres')
    .required('La experiencia es requerida'),
  channels: yup.array().of(
    yup.object().shape({
      type: yup
        .string()
        .oneOf(allowedChannelTypes, 'Tipo de canal no válido')
        .required('El tipo de canal es obligatorio'),
      content: yup
        .string()
        .test('linkedin-required', 'El enlace de LinkedIn es obligatorio', function (value) {
          const { type } = this.parent 
          if (type === 'linkedin') {
            return !!value?.trim() 
          }
          return true 
        })
        .test(
          'valid-url',
          'Debe ser un enlace válido (por ejemplo, https://example.com).',
          value => !value || regexUrl.test(value) 
        )
    })
  ),
  image: yup
    .mixed()
    .test('required', 'La imagen es obligatoria', function (value) {
      const { isUpdate } = this.options.context || {}
      if (isUpdate) {
        return true
      }
      return !!value
    })
    .test('fileType', 'El archivo debe ser una imagen', value => {
      if (!value || typeof value === 'string') return true
      return value instanceof File && value.type.startsWith('image/')
    })
})
