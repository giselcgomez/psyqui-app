import { forwardRef } from "react";
import PhoneInputWithCountry from "react-phone-number-input";
import "react-phone-number-input/style.css";

interface PhoneInputProps {
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  className?: string;
  "data-testid"?: string;
}

export const PhoneInput = forwardRef<HTMLInputElement, PhoneInputProps>(
  ({ value = "", onChange, placeholder = "5551234567", className, ...props }, ref) => {
    return (
      <div className={className}>
        <style>{`
          .PhoneInputCountry {
            padding: 0 !important;
            border: none !important;
            background: transparent !important;
            margin-right: 8px;
          }
          .PhoneInputCountryIcon {
            width: 24px !important;
            height: 24px !important;
            border: none !important;
            box-shadow: none !important;
          }
          .PhoneInputCountryIconImg {
            max-width: 24px !important;
            max-height: 24px !important;
            border: none !important;
            box-shadow: none !important;
          }
          .PhoneInputCountrySelectArrow {
            display: none !important;
          }
        `}</style>
        <PhoneInputWithCountry
          international
          defaultCountry="MX"
          value={value}
          onChange={(val) => onChange?.(val || "")}
          placeholder={placeholder}
          inputComponent={CustomInput}
          data-testid={props["data-testid"]}
          className="flex gap-3"
          countrySelectProps={{
            className: "country-select",
          }}
        />
      </div>
    );
  }
);

PhoneInput.displayName = "PhoneInput";

// Custom input component to match our design system
const CustomInput = forwardRef<HTMLInputElement, any>((props, ref) => {
  return (
    <input
      {...props}
      ref={ref}
      className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
    />
  );
});

CustomInput.displayName = "CustomInput";
