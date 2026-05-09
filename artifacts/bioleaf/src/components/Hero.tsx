export default function Hero({ onNavigate }: { onNavigate: (id: string) => void }) {
  return (
    <header
      className="text-white py-20"
      style={{ background: "linear-gradient(135deg, #166534 0%, #4ade80 100%)" }}
    >
      <div className="max-w-5xl mx-auto px-6 text-center">
        <div className="inline-flex items-center gap-x-2 bg-white/20 backdrop-blur-md px-5 py-2 rounded-3xl mb-6">
          <span className="text-xl">🌿</span>
          <span className="font-medium tracking-widest text-sm">
            PROTECTING PLANTS • POWERED BY AI + GENOMICS
          </span>
        </div>

        <h1 className="text-6xl md:text-7xl font-bold tracking-tighter leading-none mb-6">
          Your Plant's<br />Digital Guardian
        </h1>
        <p className="max-w-lg mx-auto text-xl text-emerald-100 mb-10">
          Identify diseases instantly • Simulate gene battles • Harness nature's resistance
        </p>

        <div className="flex flex-wrap justify-center gap-4">
          <button
            onClick={() => onNavigate("sensor")}
            className="bg-white text-emerald-800 hover:bg-emerald-50 px-8 py-4 rounded-3xl font-semibold flex items-center gap-x-3 shadow-xl shadow-emerald-900/30 transition-all"
          >
            <span>📷</span>
            <span>Launch Biophoto Sensor</span>
          </button>
          <button
            onClick={() => onNavigate("simulation")}
            className="bg-transparent border-2 border-white hover:bg-white/10 px-8 py-4 rounded-3xl font-semibold flex items-center gap-x-3 transition-all"
          >
            <span>🧬</span>
            <span>Run Gene Simulation</span>
          </button>
        </div>
      </div>
    </header>
  );
}
