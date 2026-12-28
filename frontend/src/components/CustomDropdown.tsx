import { useState } from "react";
import { ChevronDown } from "lucide-react";

interface CustomDropdownProps {
  value: string;
  options: { value: string; label: string }[];
  ariaLabel: string;
  className?: string;
  onChange: (value: string) => void;
}

export const CustomDropdown = ({ value, options, ariaLabel, className = "", onChange }: CustomDropdownProps) => {
  const [open, setOpen] = useState(false);
  const selected = options.find((option) => option.value === value)?.label;
  return <div className={`app-dropdown ${className}`}><button type="button" className="app-dropdown-trigger" aria-label={ariaLabel} aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((current) => !current)}><span>{selected}</span><ChevronDown size={16} /></button>{open && <div className="app-dropdown-options" role="listbox">{options.map((option) => <button type="button" role="option" aria-selected={value === option.value} className={value === option.value ? "app-dropdown-option selected" : "app-dropdown-option"} key={option.value} onClick={() => { onChange(option.value); setOpen(false); }}>{option.label}</button>)}</div>}</div>;
};
