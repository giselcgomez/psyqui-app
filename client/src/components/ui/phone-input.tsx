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
            background: none !important;
            background-color: transparent !important;
            margin: 0 !important;
            opacity: 1 !important;
          }
          .PhoneInputCountryIcon {
            width: 20px !important;
            height: 20px !important;
            border: none !important;
            box-shadow: none !important;
            background: none !important;
          }
          .PhoneInputCountryIconImg {
            max-width: 20px !important;
            max-height: 20px !important;
            border: none !important;
            box-shadow: none !important;
            display: block !important;
          }
          .PhoneInputCountrySelectArrow {
            display: none !important;
          }
          .PhoneInput {
            display: flex !important;
            align-items: center !important;
            gap: 6px !important;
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
          className="flex items-center gap-1.5"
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
