/** The MAD Beauty logo, redrawn from src/assets/brand/logo-original.png. It takes the text colour around it. */
export function Logo({ beauty = false, className }: { beauty?: boolean; className?: string }) {
  return (
    <svg viewBox={beauty ? "57 141 346 180" : "57 141 346 134"} role="img" aria-label="MAD Beauty" className={className}>
      <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="15.3"><path d="M115 149.8C121 162 125.6 184 125.6 205C125.6 241 107 267 82 267C72 267 65.6 260 65.6 249.5C65.6 237 76 228.7 90 228.7C98 228.7 106 231 114 235M126 214C127 192 137 180.2 152 180.2C165 180.2 172.7 189 172.7 203L171.5 240.8M172.7 210C172.7 192 183 180.2 197.5 180.2C212 180.2 220.5 190 220.5 206C220.5 246 246 266.5 278 266.5C290 266.5 299 263.7 306 259.4M307.4 181.6V240.6M394.3 149.8V240.6"/><ellipse cx="278.3" cy="210.8" rx="29.1" ry="29.9"/><ellipse cx="365.2" cy="210.8" rx="29.1" ry="29.9"/></g>
      {beauty && (<path fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="4.5" d="M148.5 302.4V317.1H155.4A4 4 0 0 0 155.4 309.3H148.5M154.8 309.3A3.45 3.45 0 0 0 154.8 302.4H148.5M189.6 302.4H179.6V317.1H190M179.6 309.7H188.6M207.9 317.1L214.8 302.4L221.6 317.1M210.4 312.4H219M239.4 302.4V310.8A6.2 6.2 0 0 0 251.8 310.8V302.4M269.9 302.4H281.4M275.7 302.4V317.1M300.7 302.4L306.2 310.4L311.8 302.4M306.2 310.4V317.1"/>)}
    </svg>
  );
}
