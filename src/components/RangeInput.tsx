import clsx from "clsx";
import React, { memo } from "react";

type RangeInputVariant = "small" | "medium" | "large";

interface RangeInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  variant?: RangeInputVariant;
  /** Accessible label for screen readers (required if no visible label) */
  "aria-label"?: string;
}

const VARIANT_CLASSES: Record<RangeInputVariant, string> = {
  small: `
    h-1
    [&::-webkit-slider-thumb]:w-5  [&::-webkit-slider-thumb]:h-4
    [&::-moz-range-thumb]:w-5     [&::-moz-range-thumb]:h-4
  `,
  medium: `
    h-1.5
    [&::-webkit-slider-thumb]:w-6  [&::-webkit-slider-thumb]:h-4.5
    [&::-moz-range-thumb]:w-6     [&::-moz-range-thumb]:h-4.5
  `,
  large: `
    h-2
    [&::-webkit-slider-thumb]:w-7  [&::-webkit-slider-thumb]:h-5
    [&::-moz-range-thumb]:w-7     [&::-moz-range-thumb]:h-5
  `,
};

const BASE_STYLES = `
  w-full rounded-full appearance-none bg-slate-200
  outline-none accent-blue-500 cursor-pointer
  transition-all duration-200 ease-in-out
  focus:accent-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20

  [&::-webkit-slider-thumb]:appearance-none
  [&::-webkit-slider-thumb]:rounded-[9px]
  [&::-webkit-slider-thumb]:bg-blue-400
  [&::-webkit-slider-thumb]:shadow-md
  [&::-webkit-slider-thumb]:border-2
  [&::-webkit-slider-thumb]:border-white
  [&::-webkit-slider-thumb]:cursor-pointer
  [&::-webkit-slider-thumb]:transition-all
  [&::-webkit-slider-thumb]:duration-150
  [&::-webkit-slider-thumb]:ease-out
  hover:[&::-webkit-slider-thumb]:scale-110
  hover:[&::-webkit-slider-thumb]:bg-blue-600
  active:[&::-webkit-slider-thumb]:scale-95
  active:[&::-webkit-slider-thumb]:bg-blue-600
  active:[&::-webkit-slider-thumb]:ring-4
  active:[&::-webkit-slider-thumb]:ring-blue-500/30

  [&::-moz-range-thumb]:appearance-none
  [&::-moz-range-thumb]:rounded-[9px]
  [&::-moz-range-thumb]:bg-blue-400
  [&::-moz-range-thumb]:shadow-md
  [&::-moz-range-thumb]:border-2
  [&::-moz-range-thumb]:border-white
  [&::-moz-range-thumb]:cursor-pointer
  [&::-moz-range-thumb]:transition-all
  [&::-moz-range-thumb]:duration-150
  [&::-moz-range-thumb]:ease-out
  hover:[&::-moz-range-thumb]:scale-110
  hover:[&::-moz-range-thumb]:bg-blue-600
  active:[&::-moz-range-thumb]:scale-95
  active:[&::-moz-range-thumb]:bg-blue-600

  [&::-moz-range-track]:rounded-full
  [&::-moz-range-track]:bg-transparent
`;

export const RangeInput = memo(function RangeInput({
  variant = "medium",
  className = "",
  style,
  ...props
}: RangeInputProps) {
  // Calculate percentage for filled track background
  const min = Number(props.min ?? 0);
  const max = Number(props.max ?? 100);
  const val = Number(props.value ?? 0);
  const percentage = max > min ? ((val - min) / (max - min)) * 100 : 0;

  const trackStyle: React.CSSProperties = {
    background: `linear-gradient(to right, #bfdbfe ${percentage}%, #f1f5f9 ${percentage}%)`,
    ...style,
  };

  return (
    <input
      type="range"
      role="slider"
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={val}
      className={clsx(BASE_STYLES, VARIANT_CLASSES[variant], className)}
      style={trackStyle}
      {...props}
    />
  );
});
