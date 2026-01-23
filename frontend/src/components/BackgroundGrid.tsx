/**
 * React Bits-inspired subtle background grid pattern
 * Monochrome design with animated grid lines
 */
export function BackgroundGrid() {
  return (
    <div className="fixed inset-0 -z-10 opacity-[0.02] pointer-events-none">
      <div 
        className="absolute inset-0"
        style={{
          backgroundImage: `
            linear-gradient(to right, currentColor 1px, transparent 1px),
            linear-gradient(to bottom, currentColor 1px, transparent 1px)
          `,
          backgroundSize: '48px 48px',
          animation: 'gradient 20s ease infinite',
        }}
      />
    </div>
  );
}
