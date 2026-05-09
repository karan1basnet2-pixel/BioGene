import { useState, useRef } from "react";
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

interface SimResult {
  plantWins: boolean;
  riskScore: number;
  plantAdvantage: number;
  pathogenPressure: number;
  chartData: { gen: number; plant: number; pathogen: number }[];
  plantGene: string;
  pathogenGene: string;
}

export default function GeneSimulator() {
  const [plantGene, setPlantGene] = useState("RPS2");
  const [pathogenGene, setPathogenGene] = useState("AvrRpt2");
  const [plantSize, setPlantSize] = useState(250);
  const [diseaseSize, setDiseaseSize] = useState(5200);
  const [plantStrength, setPlantStrength] = useState(75);
  const [pathogenStrength, setPathogenStrength] = useState(65);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<SimResult | null>(null);

  function runSimulation() {
    setRunning(true);
    setTimeout(() => {
      const plantScore = plantStrength * (1 + plantSize / 1000);
      const pathogenScore = pathogenStrength * (1 + diseaseSize / 50000);
      const advantage = plantScore / (plantScore + pathogenScore);
      const plantWins = Math.random() < advantage;

      const generations = Array.from({ length: 50 }, (_, i) => i + 1);
      const chartData = generations.map((g) => ({
        gen: g,
        plant: Math.max(20, Math.min(95, 65 + Math.sin(g / 8) * 18 + (plantWins ? g / 3 : -g / 6))),
        pathogen: Math.max(25, Math.min(92, 55 + Math.cos(g / 6) * 22 + (plantWins ? -g / 5 : g / 2.5))),
      }));

      const riskScore = plantWins ? Math.round(Math.random() * 20 + 10) : Math.round(Math.random() * 20 + 55);
      const plantAdv = plantWins ? Math.round(Math.random() * 20 + 70) : Math.round(Math.random() * 20 + 30);
      const pathPressure = plantWins ? Math.round(Math.random() * 15 + 20) : Math.round(Math.random() * 15 + 65);

      setResult({ plantWins, riskScore, plantAdvantage: plantAdv, pathogenPressure: pathPressure, chartData, plantGene, pathogenGene });
      setRunning(false);
    }, 1200);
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
            Simulate evolutionary arms race between plant resistance genes and pathogen virulence genes
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Parameters */}
          <div className="lg:col-span-5 bg-emerald-50 rounded-3xl p-8">
            <h3 className="font-semibold mb-6 text-xl text-emerald-950">Simulation Parameters</h3>
            <div className="space-y-8">
              {/* Plant gene */}
              <div>
                <label className="block text-emerald-700 text-sm font-semibold mb-2 uppercase tracking-wide">
                  Plant Resistance Gene
                </label>
                <input
                  value={plantGene}
                  onChange={(e) => setPlantGene(e.target.value)}
                  className="w-full bg-white border border-emerald-200 focus:border-emerald-500 rounded-2xl px-5 py-4 outline-none transition-colors"
                  placeholder="e.g. RPS2"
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
                      Resistance Strength: <span className="font-semibold text-emerald-700">{plantStrength}</span>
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

              {/* Pathogen gene */}
              <div>
                <label className="block text-emerald-700 text-sm font-semibold mb-2 uppercase tracking-wide">
                  Pathogen Virulence Gene
                </label>
                <input
                  value={pathogenGene}
                  onChange={(e) => setPathogenGene(e.target.value)}
                  className="w-full bg-white border border-emerald-200 focus:border-emerald-500 rounded-2xl px-5 py-4 outline-none transition-colors"
                  placeholder="e.g. AvrRpt2"
                />
                <div className="grid grid-cols-2 gap-4 mt-4">
                  <div>
                    <label className="block text-xs text-emerald-600 mb-1">Disease Genome Size (kb)</label>
                    <input
                      type="number"
                      value={diseaseSize}
                      onChange={(e) => setDiseaseSize(Number(e.target.value))}
                      className="w-full bg-white border border-emerald-200 focus:border-emerald-500 rounded-2xl px-4 py-3 outline-none transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-emerald-600 mb-1">
                      Virulence Strength: <span className="font-semibold text-rose-600">{pathogenStrength}</span>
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
                disabled={running}
                className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-bold py-6 rounded-3xl text-lg shadow-lg shadow-emerald-500/30 hover:scale-[1.02] disabled:opacity-70 transition-all flex items-center justify-center gap-x-3"
              >
                {running ? (
                  <>
                    <span className="animate-spin text-xl">⚙️</span>
                    <span>Simulating...</span>
                  </>
                ) : (
                  <>
                    <span>▶</span>
                    <span>RUN 50 GENERATION SIMULATION</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Results */}
          <div className="lg:col-span-7 min-h-[400px]">
            {!result && !running ? (
              <div className="h-full flex items-center justify-center text-center text-emerald-300">
                <div>
                  <div className="text-8xl mb-6">🧬</div>
                  <p className="font-medium text-emerald-400">Configure parameters and run simulation</p>
                  <p className="text-sm text-emerald-300 mt-1">Results will appear here</p>
                </div>
              </div>
            ) : running ? (
              <div className="h-full flex items-center justify-center">
                <div className="text-center">
                  <div className="text-6xl animate-bounce mb-4">🔬</div>
                  <p className="text-emerald-600 font-medium animate-pulse">Running evolutionary simulation...</p>
                  <p className="text-sm text-emerald-500 mt-1">Processing 50 generations</p>
                </div>
              </div>
            ) : result ? (
              <div className="bg-white border border-emerald-100 rounded-3xl p-8 h-full">
                <div className="flex justify-between items-start mb-6">
                  <span
                    className={`inline-block px-5 py-2 text-sm font-bold rounded-3xl ${
                      result.plantWins
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-rose-100 text-rose-700"
                    }`}
                  >
                    {result.plantWins
                      ? "🌿 PLANT WINS — R-gene dominant"
                      : "🦠 PATHOGEN WINS — Virulence breakthrough"}
                  </span>
                  <div className="text-right">
                    <div className="text-xs text-emerald-500 uppercase tracking-widest">Final Risk Factor</div>
                    <div
                      className={`text-5xl font-bold ${result.plantWins ? "text-emerald-600" : "text-rose-600"}`}
                    >
                      {result.riskScore}%
                    </div>
                  </div>
                </div>

                <div className="h-64 mb-6">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={result.chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#d1fae5" />
                      <XAxis
                        dataKey="gen"
                        label={{ value: "Generation", position: "insideBottom", offset: -2, fontSize: 12 }}
                        tick={{ fontSize: 11 }}
                      />
                      <YAxis
                        domain={[0, 100]}
                        label={{ value: "Relative Fitness (%)", angle: -90, position: "insideLeft", fontSize: 12 }}
                        tick={{ fontSize: 11 }}
                      />
                      <Tooltip
                        formatter={(value: number, name: string) => [`${value.toFixed(1)}%`, name]}
                        labelFormatter={(label) => `Generation ${label}`}
                      />
                      <Legend wrapperStyle={{ paddingTop: 8 }} />
                      <Line
                        type="monotone"
                        dataKey="plant"
                        name={`${result.plantGene} Fitness`}
                        stroke="#10b981"
                        strokeWidth={2.5}
                        dot={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="pathogen"
                        name={`${result.pathogenGene} Virulence`}
                        stroke="#f43f5e"
                        strokeWidth={2.5}
                        dot={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-emerald-50 rounded-2xl p-5">
                    <div className="text-sm font-medium text-emerald-700">Plant Advantage</div>
                    <div className="text-3xl font-bold text-emerald-800 mt-1">{result.plantAdvantage}%</div>
                  </div>
                  <div className="bg-rose-50 rounded-2xl p-5">
                    <div className="text-sm font-medium text-rose-700">Pathogen Pressure</div>
                    <div className="text-3xl font-bold text-rose-800 mt-1">{result.pathogenPressure}%</div>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
