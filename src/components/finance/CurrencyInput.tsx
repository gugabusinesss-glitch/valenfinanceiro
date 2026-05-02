import { forwardRef, useState, useEffect } from 'react'
import { Input } from '../ui/input'
import { cn } from '../../lib/utils'

interface CurrencyInputProps {
  value?: number
  onChange?: (value: number) => void
  className?: string
  placeholder?: string
  disabled?: boolean
}

export const CurrencyInput = forwardRef<HTMLInputElement, CurrencyInputProps>(
  ({ value, onChange, className, placeholder = 'R$ 0,00', disabled }, ref) => {
    const [display, setDisplay] = useState('')

    useEffect(() => {
      if (value !== undefined && value > 0) {
        setDisplay(formatDisplay(value))
      } else {
        setDisplay('')
      }
    }, [value])

    function formatDisplay(num: number): string {
      return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(num)
    }

    function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
      const raw = e.target.value.replace(/[^\d]/g, '')
      const num = parseInt(raw || '0', 10) / 100
      setDisplay(raw ? formatDisplay(num) : '')
      onChange?.(num)
    }

    return (
      <Input
        ref={ref}
        type="text"
        inputMode="numeric"
        value={display}
        onChange={handleChange}
        placeholder={placeholder}
        disabled={disabled}
        className={cn(className)}
      />
    )
  }
)
CurrencyInput.displayName = 'CurrencyInput'
