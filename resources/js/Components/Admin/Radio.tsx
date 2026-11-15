import { forwardRef, InputHTMLAttributes } from 'react';

interface RadioProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
    label?: string;
}

export const Radio = forwardRef<HTMLInputElement, RadioProps>(
    ({ label, className = '', disabled, checked, ...props }, ref) => {
        return (
            <label
                className={`
                    inline-flex items-center gap-2 cursor-pointer select-none
                    ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
                    ${className}
                `}
            >
                <span className="relative inline-flex items-center justify-center">
                    <input
                        ref={ref}
                        type="radio"
                        checked={checked}
                        disabled={disabled}
                        className="peer sr-only"
                        {...props}
                    />
                    <span
                        className={`
                            w-5 h-5 rounded-full border-2 flex items-center justify-center
                            transition-colors
                            border-slate-300 bg-white
                            peer-focus-visible:ring-2 peer-focus-visible:ring-violet-500/40 peer-focus-visible:ring-offset-1
                            peer-checked:border-violet-600
                            dark:border-slate-600 dark:bg-slate-950
                            dark:peer-checked:border-violet-500
                        `}
                    >
                        <span
                            className={`
                                w-2.5 h-2.5 rounded-full transition-opacity
                                bg-gradient-to-br from-violet-600 to-indigo-600
                                ${checked ? 'opacity-100' : 'opacity-0'}
                            `}
                        />
                    </span>
                </span>
                {label && (
                    <span className="text-xs text-slate-600 dark:text-slate-400">
                        {label}
                    </span>
                )}
            </label>
        );
    }
);

Radio.displayName = 'Radio';