import clsx from "clsx";
import React from "react";

type RangeInputVariant = "small" | "medium" | "large";

interface RangeInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  variant?: RangeInputVariant;
}

export function RangeInput({
  variant = "medium",
  className = "",
  style,
  ...props
}: RangeInputProps) {
  const getVariantStyles = () => {
    switch (variant) {
      case "small":
        return `
          h-1
          [&::-webkit-slider-thumb]:w-5
          [&::-webkit-slider-thumb]:h-4
        `;
      case "large":
        return `
          h-2
          [&::-webkit-slider-thumb]:w-7
          [&::-webkit-slider-thumb]:h-5
        `;
      case "medium":
      default:
        return `
          h-1.5
          [&::-webkit-slider-thumb]:w-6
          [&::-webkit-slider-thumb]:h-4.5
        `;
    }
  };

  const baseStyles = `
    w-full
    rounded-full
    appearance-none
    bg-slate-200
    outline-none
    accent-blue-500
    cursor-pointer
    transition-all duration-200 ease-in-out
    focus:accent-blue-600
    focus:outline-none focus:ring-2 focus:ring-blue-500/20
    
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
  `;

  // Calculate percentage for filled track background
  const min = Number(props.min || 0);
  const max = Number(props.max || 100);
  const val = Number(props.value || 0);
  const percentage = max > min ? ((val - min) / (max - min)) * 100 : 0;

  const trackStyle = {
    background: `linear-gradient(to right, #bfdbfe ${percentage}%, #f1f5f9 ${percentage}%)`,
    ...style
  };

  return (
    <input
      type="range"
      className={clsx(baseStyles, getVariantStyles(), className)}
      style={trackStyle}
      {...props}
    />
  );
}
