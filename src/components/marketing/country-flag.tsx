/**
 * Small flags for the two countries we operate in, drawn as SVG so they look the same on every device
 * (flag emoji show as the letters "IN" and "AE" on Windows). Decorative: the country name is always
 * written beside them.
 */
export function CountryFlag({ country, className = "h-3.5 w-5" }: { country: "India" | "UAE"; className?: string }) {
  if (country === "India") {
    return (
      <svg viewBox="0 0 30 20" className={`${className} shrink-0 rounded-[2px] ring-1 ring-black/10`} aria-hidden="true" focusable="false">
        <rect width="30" height="20" fill="#fff" />
        <rect width="30" height="6.67" fill="#FF9933" />
        <rect y="13.33" width="30" height="6.67" fill="#138808" />
        <circle cx="15" cy="10" r="2.6" fill="none" stroke="#000080" strokeWidth="0.6" />
        <circle cx="15" cy="10" r="0.5" fill="#000080" />
        {Array.from({ length: 12 }, (_, index) => {
          const angle = (index * Math.PI) / 6;
          return (
            <line
              key={index}
              x1={15 + Math.cos(angle) * 0.6}
              y1={10 + Math.sin(angle) * 0.6}
              x2={15 + Math.cos(angle) * 2.6}
              y2={10 + Math.sin(angle) * 2.6}
              stroke="#000080"
              strokeWidth="0.3"
            />
          );
        })}
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 30 20" className={`${className} shrink-0 rounded-[2px] ring-1 ring-black/10`} aria-hidden="true" focusable="false">
      <rect width="30" height="6.67" fill="#00732F" />
      <rect y="6.67" width="30" height="6.67" fill="#fff" />
      <rect y="13.33" width="30" height="6.67" fill="#000" />
      <rect width="7.5" height="20" fill="#FF0000" />
    </svg>
  );
}
