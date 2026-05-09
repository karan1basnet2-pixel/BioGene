import { useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

interface GeneInfo {
  name: string;
  description: string;
  ncbiId?: string;
  organism?: string;
  function?: string;
}

interface SimResult {
  plantWins: boolean;
  riskScore: number;
  plantAdvantage: number;
  pathogenPressure: number;
  generations: { gen: number; plant: number; pathogen: number }[];
  plantGeneInfo?: GeneInfo;
  pathogenGeneInfo?: GeneInfo;
  summary: string;
}

function NcbiGeneCard({ gene, color }: { gene: GeneInfo; color: "emerald" | "rose" }) {
  const accent = color === "emerald" ? "emerald" : "rose";
  return (
    <div className={`bg-${accent}-50 border border-${accent}-200 rounded-2xl p-4`}>
      <div className={`text-xs uppercase tracking-widest text-${accent}-600 mb-1`}>
        {color === "emerald" ? "🌿 Resistance Gene" : "🦠 Virulence Gene"}
      </div>
      <div className="font-bold text-lg text-emerald-950">{gene.name}</div>
      {gene.organism && <div className="text-xs italic text-emerald-500 mb-1">{gene.organism}</div>}
      <div className="text-sm text-emerald-700">{gene.description}</div>
      {gene.function && (
        <div className={`mt-2 text-xs text-${accent}-700 border-t border-${accent}-100 pt-2 leading-relaxed`}>
          {gene.function.slice(0, 180)}{gene.function.length > 180 ? "..." : ""}
        </div>
      )}
      {gene.ncbiId && (
        <a
          href={`https://www.ncbi.nlm.nih.gov/gene/${gene.ncbiId}`}
          target="_blank"
          rel="noreferrer"
          className="mt-2 inline-flex items-center gap-x-1 text-xs text-blue-600 hover:underline"
        >
          NCBI Gene #{gene.ncbiId} →
        </a>
      )}
    </div>
  );
}

const PRESET_PAIRS = [
  { plantGene: "RPS2", pathogenGene: "AvrRpt2", label: "Arabidopsis–Pseudomonas" },
  { plantGene: "Pto", pathogenGene: "AvrPto", label: "Tomato–Pseudomonas" },
  { plantGene: "Pi21", pathogenGene: "AVR-Pi9", label: "Rice–Magnaporthe" },
  { plantGene: "Yr18", pathogenGene: "PstSP13", label: "Wheat–Yellow Rust" },
  { plantGene: "Rpi-blb1", pathogenGene: "Avr3a", label: "Potato–Late Blight" },
];

export default function GeneSimulator() {
  const [plantGene, setPlantGene] = useState("RPS2");
  const [pathogenGene, setPathogenGene] = useState("AvrRpt2");
  const [plantSize, setPlantSize] = useState(250);
  const [diseaseSize, setDiseaseSize] = useState(5200);
  const [plantStrength, setPlantStrength] = useState(75);
  const [pathogenStrength, setPathogenStrength] = useState(65);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<SimResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function runSimulation() {
    setRunning(true);
    setResult(null);
    setError(null);
    try {
      const res = await fetch("/api/plant/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plantGene,
          pathogenGene,
          plantStrength,
          pathogenStrength,
          plantGenomeSize: plantSize,
          pathogenGenomeSize: diseaseSize,
        }),
      });
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        throw new Error(err?.error ?? `Server error ${res.status}`);
      }
      const data = (await res.json()) as SimResult;
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Simulation failed. Please try again.");
    } finally {
      setRunning(false);
    }
  }

  function applyPreset(preset: typeof PRESET_PAIRS[0]) {
    setPlantGene(preset.plantGene);
    setPathogenGene(preset.pathogenGene);
  }

  return (
    <section id="simulation" className="bg-white py-20">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center mb-12">
          <span className="inline-block bg-amber-100 text-amber-700 text-sm font-semibold px-4 py-2 rounded-3xl">
            🧬 EVOLUTION SIMULATOR
          </span>
          <h2 className="text-4xl font-bold tracking-tight mt-3 text-emerald-950">Gene Battle Simulator</h2>
          <p className="text-emerald-700 mt-2">
            Simulate the evolutionary arms race between plant resistance genes and pathogen virulence genes — enriched with live NCBI data
          </p>
        </div>

        <div className="mb-8">
          <div className="text-sm font-medium text-emerald-700 mb-3">Quick presets (known gene pairs):</div>
          <div className="flex flex-wrap gap-2">
            {PRESET_PAIRS.map((p) => (
              <button
                key={p.label}
                onClick={() => applyPreset(p)}
                className={`px-4 py-2 rounded-2xl text-sm border transition-all ${
                  plantGene === p.plantGene && pathogenGene === p.pathogenGene
                    ? "bg-emerald-600 text-white border-emerald-600"
                    : "bg-white text-emerald-700 border-emerald-200 hover:border-emerald-400"
                }`}
              >
                {p.label} ({p.plantGene} vs {p.pathogenGene})
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 bg-emerald-50 rounded-3xl p-8">
            <h3 className="font-semibold mb-6 text-xl text-emerald-950">Simulation Parameters</h3>
            <div className="space-y-8">
              <div>
                <label className="block text-emerald-700 text-sm font-semibold mb-2 uppercase tracking-wide">
                  Plant Resistance Gene
                </label>
                <input
                  value={plantGene}
                  onChange={(e) => setPlantGene(e.target.value)}
                  className="w-full bg-white border border-emerald-200 focus:border-emerald-500 rounded-2xl px-5 py-4 outline-none transition-colors font-medium"
                  placeholder="e.g. RPS2, Pto, Pi21"
                />
                <div className="grid grid-cols-2 gap-4 mt-4">
                  <div>
                    <label className="block text-xs text-emerald-600 mb-1">Genome Size (Mb)</label>
                    <input
                      type="number"
                      value={plantSize}
                      onChange={(e) => setPlantSize(Number(e.target.value))}
                      className="w-full bg-white border border-emerald-200 focus:border-emerald-500 rounded-2xl px-4 py-3 outline-none transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-emerald-600 mb-1">
                      Resistance Strength: <span className="font-bold text-emerald-700">{plantStrength}</span>
                    </label>
                    <input
                      type="range"
                      min={1}
                      max={100}
                      value={plantStrength}
                      onChange={(e) => setPlantStrength(Number(e.target.value))}
                      className="w-full accent-emerald-600 mt-2"
                    />
                    <div className="flex justify-between text-xs text-emerald-500 mt-1">
                      <span>Weak</span><span>Strong</span>
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-emerald-700 text-sm font-semibold mb-2 uppercase tracking-wide">
                  Pathogen Virulence Gene
                </label>
                <input
                  value={pathogenGene}
                  onChange={(e) => setPathogenGene(e.target.value)}
                  className="w-full bg-white border border-emerald-200 focus:border-emerald-500 rounded-2xl px-5 py-4 outline-none transition-colors font-medium"
                  placeholder="e.g. AvrRpt2, AvrPto"
                />
                <div className="grid grid-cols-2 gap-4 mt-4">
                  <div>
                    <label className="block text-xs text-emerald-600 mb-1">Pathogen Genome Size (kb)</label>
                    <input
                      type="number"
                      value={diseaseSize}
                      onChange={(e) => setDiseaseSize(Number(e.target.value))}
                      className="w-full bg-white border border-emerald-200 focus:border-emerald-500 rounded-2xl px-4 py-3 outline-none transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-emerald-600 mb-1">
                      Virulence Strength: <span className="font-bold text-rose-600">{pathogenStrength}</span>
                    </label>
                    <input
                      type="range"
                      min={1}
                      max={100}
                      value={pathogenStrength}
                      onChange={(e) => setPathogenStrength(Number(e.target.value))}
                      className="w-full accent-rose-500 mt-2"
                    />
                    <div className="flex justify-between text-xs text-emerald-500 mt-1">
                      <span>Low</span><span>High</span>
                    </div>
                  </div>
                </div>
              </div>

              <button
                onClick={runSimulation}
                disabled={running || !plantGene || !pathogenGene}
                className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-bold py-6 rounded-3xl text-lg shadow-lg shadow-emerald-500/30 hover:scale-[1.02] disabled:opacity-70 disabled:cursor-wait transition-all flex items-center justify-center gap-x-3"
              >
                {running ? (
                  <>
                    <span className="animate-spin text-xl">⚙️</span>
                    <span>Running NCBI lookup + AI summary...</span>
                  </>
                ) : (
                  <>
                    <span>▶</span>
                    <span>RUN 50 GENERATION SIMULATION</span>
                  </>
                )}
              </button>

              {error && (
                <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 text-rose-700 text-sm">
                  ⚠️ {error}
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-7 min-h-[500px]">
            {!result && !running ? (
              <div className="h-full flex items-center justify-center text-center">
                <div>
                  <div className="text-8xl mb-6">🧬</div>
                  <p className="font-medium text-emerald-500 text-lg">Configure parameters and run simulation</p>
                  <p className="text-sm text-emerald-400 mt-2">Genes are looked up live in NCBI and an AI summary is generated</p>
                </div>
              </div>
            ) : running ? (
              <div className="h-full flex items-center justify-center">
                <div className="text-center space-y-3">
                  <div className="text-6xl animate-bounce mb-4">🔬</div>
                  <p className="text-emerald-700 font-semibold">Running evolutionary simulation...</p>
                  <div className="space-y-1 text-sm text-emerald-500">
                    <p className="animate-pulse">🔍 Fetching {plantGene} from NCBI Gene database...</p>
                    <p className="animate-pulse" style={{ animationDelay: "0.3s" }}>🔍 Fetching {pathogenGene} from NCBI Gene database...</p>
                    <p className="animate-pulse" style={{ animationDelay: "0.6s" }}>📊 Modeling 50 generation coevolution...</p>
                    <p className="animate-pulse" style={{ animationDelay: "0.9s" }}>🤖 Generating AI outcome summary...</p>
                  </div>
                </div>
              </div>
            ) : result ? (
              <div className="bg-white border border-emerald-100 rounded-3xl p-8 space-y-6">
                <div className="flex flex-wrap justify-between items-start gap-4">
                  <span className={`inline-block px-5 py-2 text-sm font-bold rounded-3xl ${
                    result.plantWins ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"
                  }`}>
                    {result.plantWins ? "🌿 PLANT WINS — R-gene dominant" : "🦠 PATHOGEN WINS — Virulence breakthrough"}
                  </span>
                  <div className="text-right">
                    <div className="text-xs text-emerald-500 uppercase tracking-widest">Final Risk Factor</div>
                    <div className={`text-5xl font-bold ${result.plantWins ? "text-emerald-600" : "text-rose-600"}`}>
                      {result.riskScore}%
                    </div>
                  </div>
                </div>

                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={result.generations}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#d1fae5" />
                      <XAxis dataKey="gen" tick={{ fontSize: 11 }} label={{ value: "Generation", position: "insideBottom", offset: -2, fontSize: 12 }} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} label={{ value: "Fitness (%)", angle: -90, position: "insideLeft", fontSize: 12 }} />
                      <Tooltip formatter={(v: number) => [`${v.toFixed(1)}%`]} labelFormatter={(l) => `Generation ${l}`} />
                      <Legend wrapperStyle={{ paddingTop: 8 }} />
                      <Line type="monotone" dataKey="plant" name={`${result.plantGeneInfo?.name ?? plantGene} Fitness`} stroke="#10b981" strokeWidth={2.5} dot={false} />
                      <Line type="monotone" dataKey="pathogen" name={`${result.pathogenGeneInfo?.name ?? pathogenGene} Virulence`} stroke="#f43f5e" strokeWidth={2.5} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-emerald-50 rounded-2xl p-4">
                    <div className="text-sm font-medium text-emerald-700">Plant Advantage</div>
                    <div className="text-3xl font-bold text-emerald-800 mt-1">{result.plantAdvantage}%</div>
                  </div>
                  <div className="bg-rose-50 rounded-2xl p-4">
                    <div className="text-sm font-medium text-rose-700">Pathogen Pressure</div>
                    <div className="text-3xl font-bold text-rose-800 mt-1">{result.pathogenPressure}%</div>
                  </div>
                </div>

                {result.summary && (
                  <div className="bg-blue-50 border border-blue-100 rounded-2xl p-5">
                    <div className="text-xs uppercase tracking-widest text-blue-600 mb-2">AI Simulation Summary</div>
                    <p className="text-sm text-blue-800 leading-relaxed">{result.summary}</p>
                  </div>
                )}

                {(result.plantGeneInfo || result.pathogenGeneInfo) && (
                  <div className="grid grid-cols-2 gap-4">
                    {result.plantGeneInfo && (
                      <NcbiGeneCard gene={result.plantGeneInfo} color="emerald" />
                    )}
                    {result.pathogenGeneInfo && (
                      <NcbiGeneCard gene={result.pathogenGeneInfo} color="rose" />
                    )}
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
