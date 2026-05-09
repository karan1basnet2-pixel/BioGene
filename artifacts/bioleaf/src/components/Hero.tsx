export default function Hero({ onNavigate }: { onNavigate: (id: string) => void }) {
  const modules = [
    { icon: "📷", label: "Plant ID", sub: "GPT Vision AI" },
    { icon: "🦠", label: "Disease Detection", sub: "GPT Vision AI" },
    { icon: "🔬", label: "Gene Sequences", sub: "NCBI Entrez API" },
    { icon: "📈", label: "Flor Model", sub: "Gene-for-Gene (1955)" },
    { icon: "📊", label: "Risk Charts", sub: "Interactive Recharts" },
    { icon: "🤖", label: "AI Chat", sub: "GPT-5.1" },
  ];

  return (
    <header
      className="text-white py-16"
      style={{ background: "linear-gradient(135deg, #166534 0%, #4ade80 100%)" }}
    >
      <div className="max-w-6xl mx-auto px-6 text-center">
        <div className="inline-flex items-center gap-x-2 bg-white/20 backdrop-blur-md px-5 py-2 rounded-3xl mb-6">
          <span className="text-xl">🌿</span>
          <span className="font-medium tracking-widest text-sm">
            PROTECTING PLANTS • POWERED BY AI + GENOMICS
          </span>
        </div>

        <h1 className="text-5xl md:text-6xl font-bold tracking-tighter leading-none mb-4">
          Your Plant's<br />Digital Guardian
        </h1>
        <p className="max-w-lg mx-auto text-lg text-emerald-100 mb-8">
          Identify diseases instantly • Simulate gene battles using Flor (1955) • Query live NCBI sequences • Chat with plant AI
        </p>

        <div className="flex flex-wrap justify-center gap-3 mb-10">
          <button
            onClick={() => onNavigate("sensor")}
            className="bg-white text-emerald-800 hover:bg-emerald-50 px-6 py-3.5 rounded-3xl font-semibold flex items-center gap-x-2 shadow-xl shadow-emerald-900/30 transition-all text-sm"
          >
            <span>📷</span>
            <span>Launch Biophoto Sensor</span>
          </button>
          <button
            onClick={() => onNavigate("simulation")}
            className="bg-transparent border-2 border-white hover:bg-white/10 px-6 py-3.5 rounded-3xl font-semibold flex items-center gap-x-2 transition-all text-sm"
          >
            <span>🧬</span>
            <span>Run Gene Simulation</span>
          </button>
          <button
            onClick={() => onNavigate("chat")}
            className="bg-white/20 hover:bg-white/30 border border-white/40 px-6 py-3.5 rounded-3xl font-semibold flex items-center gap-x-2 transition-all text-sm"
          >
            <span>🤖</span>
            <span>Plant AI Chat</span>
          </button>
        </div>

        <div className="grid grid-cols-3 md:grid-cols-6 gap-3 max-w-3xl mx-auto">
          {modules.map((m) => (
            <div key={m.label} className="bg-white/10 backdrop-blur-sm rounded-2xl px-3 py-3 border border-white/20">
              <div className="text-2xl mb-1">{m.icon}</div>
              <div className="text-xs font-semibold">{m.label}</div>
              <div className="text-xs text-emerald-200 mt-0.5">{m.sub}</div>
            </div>
          ))}
        </div>
      </div>
    </header>
  );
}
