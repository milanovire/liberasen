import { forwardRef, useId, type InputHTMLAttributes, type TextareaHTMLAttributes } from "react";
import "./Input.scss";

interface FieldShellProps {
  label?: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
  htmlFor?: string;
}

const FieldShell = ({ label, error, hint, children, htmlFor }: FieldShellProps) => (
  <div className={`field ${error ? "field--error" : ""}`}>
    {label && (
      <label className="field__label" htmlFor={htmlFor}>
        {label}
      </label>
    )}
    {children}
    {error ? (
      <span className="field__error">{error}</span>
    ) : hint ? (
      <span className="field__hint">{hint}</span>
    ) : null}
  </div>
);

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, id, className = "", ...rest }, ref) => {
    const autoId = useId();
    const inputId = id ?? autoId;
    return (
      <FieldShell label={label} error={error} hint={hint} htmlFor={inputId}>
        <input
          id={inputId}
          ref={ref}
          className={`field__control field__control--input ${className}`}
          {...rest}
        />
      </FieldShell>
    );
  },
);
Input.displayName = "Input";

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, error, hint, id, className = "", ...rest }, ref) => {
    const autoId = useId();
    const inputId = id ?? autoId;
    return (
      <FieldShell label={label} error={error} hint={hint} htmlFor={inputId}>
        <textarea
          id={inputId}
          ref={ref}
          className={`field__control field__control--textarea ${className}`}
          {...rest}
        />
      </FieldShell>
    );
  },
);
Textarea.displayName = "Textarea";

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  hint?: string;
  options: { value: string; label: string }[];
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, hint, options, id, className = "", ...rest }, ref) => {
    const autoId = useId();
    const inputId = id ?? autoId;
    return (
      <FieldShell label={label} error={error} hint={hint} htmlFor={inputId}>
        <select
          id={inputId}
          ref={ref}
          className={`field__control field__control--select ${className}`}
          {...rest}
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </FieldShell>
    );
  },
);
Select.displayName = "Select";
