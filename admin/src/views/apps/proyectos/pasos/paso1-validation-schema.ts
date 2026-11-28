import * as yup from 'yup'

export const paso1Schema = yup.object().shape({
  // name: yup.string().trim() .transform(value => (value === '' ? undefined : value)).min(4, 'Mínimo 4 caracteres').max(64, 'Máximo 64 caracteres').notRequired(),
  // lastName: yup
  //   .string()
  //   .trim()
  //   .transform(value => (value === '' ? undefined : value))
  //   .min(4, 'Mínimo 4 caracteres')
  //   .max(64, 'Máximo 64 caracteres')
  //   .notRequired(),
  // phone: yup.string().min(7, 'Mínimo 7 caracteres').max(15, 'Máximo 15 caracteres') .transform(value => (value === '' ? undefined : value)).notRequired(),
  // homeAddress: yup
  //   .string()
  //   .trim()
  //   .min(3, 'Mínimo 3 caracteres')
  //   .transform(value => (value === '' ? undefined : value))
  //   .max(100, 'Máximo 100 caracteres')
  //   .notRequired(),
  // region: yup
  //   .string()
  //   .trim()
  //   .transform(value => (value === '' ? undefined : value))
  //   .min(3, 'Mínimo 3 caracteres')
  //   .max(32, 'Máximo 32 caracteres')
  //   .notRequired(),
  // email: yup.string().trim().required('email requerido').min(3, 'Mínimo 3 caracteres').max(100, 'Máximo 100 caracteres').notRequired(),
})
