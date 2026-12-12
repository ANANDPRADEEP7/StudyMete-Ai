import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';

export function FormField({
  id,
  label,
  type = 'text',
  error,
  helper,
  className = '',
  ...props
}) {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === 'password';
  const inputType = isPassword && showPassword ? 'text' : type;
  const errorText = Array.isArray(error) ? error[0] : error;

  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="block text-xs font-medium text-slate-700">
          {label}
        </label>
      )}
      <div className="relative mt-1.5">
        <input
          id={id}
          type={inputType}
          className={`block w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-colors ${
            isPassword ? 'pr-10' : ''
          } ${
            errorText
              ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/20'
              : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20'
          }`}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-600 cursor-pointer"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            tabIndex={-1}
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        )}
      </div>
      {errorText ? (
        <p className="mt-1 text-xs text-rose-600">{errorText}</p>
      ) : helper ? (
        <p className="mt-1 text-xs text-slate-400">{helper}</p>
      ) : null}
    </div>
  );
}

