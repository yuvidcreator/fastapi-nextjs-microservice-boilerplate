// src/components/ui/simple-checkbox.tsx
"use client";

import * as React from "react";

interface SimpleCheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type' | 'onChange'> {
    id: string;
    checked: boolean;
    onCheckedChange: (checked: boolean) => void;
}

export const SimpleCheckbox = React.forwardRef<HTMLInputElement, SimpleCheckboxProps>(
    ({ id, checked, onCheckedChange, className, ...props }, ref) => {
        const [isChecked, setIsChecked] = React.useState(checked);

        React.useEffect(() => {
            setIsChecked(checked);
        }, [checked]);

        const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
            const newChecked = e.target.checked;
            setIsChecked(newChecked);
            onCheckedChange(newChecked);
        };

        return (
            <input
                ref={ref}
                id={id}
                type="checkbox"
                checked={isChecked}
                onChange={handleChange}
                className={`
          h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary 
          focus:ring-2 focus:ring-offset-2 disabled:opacity-50 
          disabled:cursor-not-allowed cursor-pointer ${className || ''}
        `}
                {...props}
            />
        );
    }
);

SimpleCheckbox.displayName = "SimpleCheckbox";