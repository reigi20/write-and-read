/**
 * FILE: components/Field.tsx - a label + input + error message, reused by every form.
 * htmlFor/id connect the label to the input (clicking the label focuses it; screen readers read it).
 * aria-invalid / aria-describedby tell assistive technology that the field has an error and where its text is.
 */
import type { InputHTMLAttributes } from 'react';

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  id: string;
  error?: string;
}

export default function Field({ label, id, error, ...props }: FieldProps) {
  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
      </label>
      <input
        id={id}
        className="input"
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        {...props}
      />
      {error && (
        <p id={`${id}-error`} className="mt-1 text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
