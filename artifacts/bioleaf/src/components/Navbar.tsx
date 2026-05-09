export default function Navbar({ onNavigate }: { onNavigate: (id: string) => void }) {
  return (
    <nav className="bg-white border-b border-emerald-100 shadow-sm sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-x-3">
          <div className="w-10 h-10 bg-emerald-600 rounded-2xl flex items-center justify-center text-white text-2xl shadow-inner">
            🌱
          </div>
          <div>
            <span className="font-bold text-2xl tracking-tight text-emerald-800">BIO-GENE AI</span>
            <span className="text-emerald-600 text-sm font-medium block -mt-1">Plant Guardian</span>
          </div>
        </div>

        <div className="flex items-center gap-x-6 text-sm font-medium">
          {[
            { label: "Biophoto Sensor", id: "sensor" },
            { label: "Gene Simulation", id: "simulation" },
            { label: "AI Chat", id: "chat" },
            { label: "About", id: "about" },
          ].map((link) => (
            <button
              key={link.id}
              onClick={() => onNavigate(link.id)}
              className="relative text-emerald-700 hover:text-emerald-900 transition-colors after:absolute after:bottom-[-2px] after:left-0 after:h-[2px] after:w-0 after:bg-emerald-400 after:transition-all hover:after:w-full"
            >
              {link.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-x-2">
          <div className="bg-emerald-100 text-emerald-700 text-xs px-3 py-1.5 rounded-3xl flex items-center gap-x-1.5 font-medium">
            <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
            LIVE NCBI
          </div>
        </div>
      </div>
    </nav>
  );
}
