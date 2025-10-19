import { forwardRef } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";

interface PhoneInputProps {
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  className?: string;
  "data-testid"?: string;
}

const COUNTRY_CODES = [
  { code: "+52", country: "MX", label: "🇲🇽 México (+52)" },
  { code: "+1", country: "US", label: "🇺🇸 USA (+1)" },
];

export const PhoneInput = forwardRef<HTMLInputElement, PhoneInputProps>(
  ({ value = "", onChange, placeholder = "5551234567", className, ...props }, ref) => {
    // Parse existing value to extract country code and number
    const parsePhoneValue = (val: string) => {
      if (!val) return { countryCode: "+52", number: "" };
      
      // Check if value starts with a country code
      for (const { code } of COUNTRY_CODES) {
        if (val.startsWith(code)) {
          return {
            countryCode: code,
            number: val.slice(code.length).trim(),
          };
        }
      }
      
      // Default to Mexico if no country code found
      return { countryCode: "+52", number: val };
    };

    const { countryCode, number } = parsePhoneValue(value);

    const handleCountryCodeChange = (newCode: string) => {
      const fullValue = number ? `${newCode} ${number}` : newCode;
      onChange?.(fullValue);
    };

    const handleNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const newNumber = e.target.value.replace(/[^0-9]/g, ""); // Only numbers
      const fullValue = newNumber ? `${countryCode} ${newNumber}` : countryCode;
      onChange?.(fullValue);
    };

    return (
      <div className={`flex gap-2 ${className || ""}`}>
        <Select value={countryCode} onValueChange={handleCountryCodeChange}>
          <SelectTrigger className="w-[140px]" data-testid={`${props["data-testid"]}-country-select`}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {COUNTRY_CODES.map(({ code, label }) => (
              <SelectItem key={code} value={code}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          ref={ref}
          type="tel"
          value={number}
          onChange={handleNumberChange}
          placeholder={placeholder}
          className="flex-1"
          data-testid={props["data-testid"]}
        />
      </div>
    );
  }
);

PhoneInput.displayName = "PhoneInput";
