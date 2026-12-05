/**
 * Layout for the (auth) route group — no navigation bar.
 * Provides a centered, dark background perfect for login/register pages.
 */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden">
      {/* Decorative bokeh orbs */}
      <div
        aria-hidden="true"
        className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] rounded-full pointer-events-none"
        style={{
          background: "radial-gradient(circle, rgba(200,169,110,0.07) 0%, transparent 70%)",
        }}
      />
      <div
        aria-hidden="true"
        className="absolute bottom-[-10%] right-[-5%] w-[400px] h-[400px] rounded-full pointer-events-none"
        style={{
          background: "radial-gradient(circle, rgba(192,77,51,0.06) 0%, transparent 70%)",
        }}
      />
      {/* Floating mini polaroids decoration */}
      <div
        aria-hidden="true"
        className="absolute top-20 left-12 w-24 h-28 opacity-10 pointer-events-none"
        style={{
          background: "#fdf8f0",
          borderRadius: "2px",
          transform: "rotate(-12deg)",
          boxShadow: "4px 4px 12px rgba(0,0,0,0.4)",
        }}
      />
      <div
        aria-hidden="true"
        className="absolute bottom-32 left-24 w-20 h-24 opacity-10 pointer-events-none"
        style={{
          background: "#fdf8f0",
          borderRadius: "2px",
          transform: "rotate(8deg)",
          boxShadow: "4px 4px 12px rgba(0,0,0,0.4)",
        }}
      />
      <div
        aria-hidden="true"
        className="absolute top-32 right-16 w-28 h-32 opacity-10 pointer-events-none"
        style={{
          background: "#fdf8f0",
          borderRadius: "2px",
          transform: "rotate(15deg)",
          boxShadow: "4px 4px 12px rgba(0,0,0,0.4)",
        }}
      />
      <div
        aria-hidden="true"
        className="absolute bottom-20 right-32 w-20 h-24 opacity-10 pointer-events-none"
        style={{
          background: "#fdf8f0",
          borderRadius: "2px",
          transform: "rotate(-6deg)",
          boxShadow: "4px 4px 12px rgba(0,0,0,0.4)",
        }}
      />

      <div className="relative z-10 w-full max-w-md px-4">{children}</div>
    </div>
  );
}
