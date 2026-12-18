import { useState } from 'react'
import { validateForm } from '../../utils/validation'

/** Shared form state + validation for the login and signup screens. */
export default function useAuthForm(initialValues, rules) {
  const [values, setValues] = useState(initialValues)
  const [errors, setErrors] = useState({})
  const [submitted, setSubmitted] = useState(false)

  const field = (name) => ({
    name,
    value: values[name],
    error: errors[name],
    onChange: (e) => {
      setValues((v) => ({ ...v, [name]: e.target.value }))
      setSubmitted(false)
      if (errors[name]) setErrors(({ [name]: _removed, ...rest }) => rest)
    },
  })

  const handleSubmit = (e) => {
    e.preventDefault()
    const nextErrors = validateForm(values, rules)
    setErrors(nextErrors)
    setSubmitted(Object.keys(nextErrors).length === 0)
  }

  return { field, handleSubmit, submitted }
}
