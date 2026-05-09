import { useState } from "react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  AreaChart, Area, ReferenceLine,
} from "recharts";

interface GeneInfo {
  name: string;
  description: string;
  ncbiId?: string;
  organism?: string;
  function?: string;
}

interface GenerationPoint {
  gen: number;
  plant: number;
  pathogen: number;
  infectionRate?: number;
  rAlleleFreq?: number;
  avrAlleleFreq?: number;
}

interface SimResult {
  plantWins: boolean;
  riskScore: number;
  plantAdvantage: number;
  pathogenPressure: number;
  generations: GenerationPoint[];
  plantGeneInfo?: GeneInfo;
  pathogenGeneInfo?: GeneInfo;
  summary: string;
}

interface SequenceData {
  geneId: string;
  nucleotideId: string;
  fasta: string;
  ncbiUrl: string;
}

const PRESET_PAIRS = [
  { plantGene: "RPS2", pathogenGene: "AvrRpt2", label: "Arabidopsis–Pseudomonas", organism: "arabidopsis" },
  { plantGene: "Pto", pathogenGene: "AvrPto", label: "Tomato–Pseudomonas", organism: "solanum" },
  { plantGene: "Pi21", pathogenGene: "AVR-Pi9", label: "Rice–Magnaporthe", organism: "oryza" },
  { plantGene: "Yr18", pathogenGene: "PstSP13", label: "Wheat–Yellow Rust", organism: "triticum" },
  { plantGene: "Rpi-blb1", pathogenGene: "Avr3a", label: "Potato–Late Blight", organism: "solanum" },
];

function NcbiGeneCard({ gene, color, onFetchSeq, loadingSeq, seqData }: {
  gene: GeneInfo;
  color: "emerald" | "rose";
  onFetchSeq?: () => void;
  loadingSeq?: boolean;
  seqData?: SequenceData | null;
}) {
  const [showSeq, setShowSeq] = useState(false);
  const c = color === "emerald";

  return (
    <div className={`rounded-2xl p-4 border ${c ? "bg-emerald-50 border-emerald-200" : "bg-rose-50 border-rose-200"}`}>
      <div className={`text-xs uppercase tracking-widest mb-1 ${c ? "text-emerald-600" : "text-rose-600"}`}>
        {c ? "🌿 Plant R-gene" : "🦠 Pathogen Avr-gene"}
      </div>
      <div className="font-bold text-lg text-emerald-950">{gene.name}</div>
      {gene.organism && <div className="text-xs italic text-emerald-500 mb-1">{gene.organism}</div>}
      <div className={`text-sm ${c ? "text-emerald-700" : "text-rose-700"}`}>{gene.description}</div>
      {gene.function && (
        <div className={`mt-2 text-xs border-t pt-2 leading-relaxed ${c ? "text-emerald-600 border-emerald-100" : "text-rose-600 border-rose-100"}`}>
          {gene.function.slice(0, 200)}{gene.function.length > 200 ? "..." : ""}
        </div>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        {gene.ncbiId && (
          <a href={`https://www.ncbi.nlm.nih.gov/gene/${gene.ncbiId}`} target="_blank" rel="noreferrer"
            className="text-xs text-blue-600 hover:underline">
            NCBI Gene #{gene.ncbiId} →
          </a>
        )}
        {onFetchSeq && gene.ncbiId && (
          <button
            onClick={() => { onFetchSeq(); setShowSeq(true); }}
            disabled={loadingSeq}
            className="text-xs bg-white border border-emerald-200 hover:border-emerald-400 text-emerald-700 px-3 py-1 rounded-xl transition-all disabled:opacity-50"
          >
            {loadingSeq ? "Loading sequence..." : "📋 View DNA Sequence"}
          </button>
        )}
      </div>

      {showSeq && seqData && (
        <div className="mt-3 bg-gray-900 rounded-xl p-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-emerald-400 font-mono">NCBI FASTA — {seqData.nucleotideId}</span>
            <div className="flex gap-x-2">
              <a href={seqData.ncbiUrl} target="_blank" rel="noreferrer"
                className="text-xs text-blue-400 hover:underline">View full →</a>
              <button onClick={() => setShowSeq(false)} className="text-xs text-gray-400 hover:text-gray-200">✕</button>
            </div>
          </div>
          <pre className="text-xs text-green-400 font-mono overflow-x-auto whitespace-pre-wrap leading-relaxed max-h-48 overflow-y-auto">
            {seqData.fasta}
          </pre>
        </div>
      )}
    </div>
  );
}

type ChartView = "fitness" | "alleles" | "infection";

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
  const [chartView, setChartView] = useState<ChartView>("fitness");
  const [plantSeq, setPlantSeq] = useState<SequenceData | null>(null);
  const [pathogenSeq, setPathogenSeq] = useState<SequenceData | null>(null);
  const [loadingPlantSeq, setLoadingPlantSeq] = useState(false);
  const [loadingPathSeq, setLoadingPathSeq] = useState(false);

  async function fetchSeq(ncbiId: string, type: "plant" | "pathogen") {
    const setLoading = type === "plant" ? setLoadingPlantSeq : setLoadingPathSeq;
    const setSeq = type === "plant" ? setPlantSeq : setPathogenSeq;
    setLoading(true);
    try {
      const res = await fetch(`/api/ncbi/sequence?geneId=${ncbiId}`);
      if (!res.ok) throw new Error("Sequence not found");
      const data = (await res.json()) as SequenceData;
      setSeq(data);
    } catch {
      setSeq(null);
    } finally {
      setLoading(false);
    }
  }

  async function runSimulation() {
    setRunning(true);
    setResult(null);
    setError(null);
    setPlantSeq(null);
    setPathogenSeq(null);
    try {
      const res = await fetch("/api/plant/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plantGene, pathogenGene,
          plantStrength, pathogenStrength,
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
      setChartView("fitness");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Simulation failed. Please try again.");
    } finally {
      setRunning(false);
    }
  }

  const CHART_VIEWS: { key: ChartView; label: string }[] = [
    { key: "fitness", label: "Fitness" },
    { key: "alleles", label: "Allele Frequencies" },
    { key: "infection", label: "Infection Rate" },
  ];

  const hasAlleleData = result?.generations[0]?.rAlleleFreq !== undefined;

  return (
    <section id="simulation" className="bg-white py-20">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center mb-10">
          <span className="inline-block bg-amber-100 text-amber-700 text-sm font-semibold px-4 py-2 rounded-3xl">
            🧬 GENE-FOR-GENE SIMULATOR
          </span>
          <h2 className="text-4xl font-bold tracking-tight mt-3 text-emerald-950">Gene Battle Simulator</h2>
          <p className="text-emerald-700 mt-2 max-w-2xl mx-auto">
            Based on <strong>Flor's Gene-for-Gene Hypothesis (1955)</strong> — resistance only occurs when the plant R-gene recognizes the pathogen Avr-gene. 
            Powered by live NCBI gene data.
          </p>
          <div className="mt-3 inline-flex items-center gap-x-2 bg-emerald-50 border border-emerald-200 px-4 py-2 rounded-full text-xs text-emerald-700">
            <span>📖</span>
            <span>Flor, H.H. (1955). Phytopathology, 45, 680–685 • Jones & Dangl (2006). Cell, 124, 323–342</span>
          </div>
        </div>

        <div className="mb-8">
          <div className="text-sm font-medium text-emerald-700 mb-3">Known gene pairs from literature:</div>
          <div className="flex flex-wrap gap-2">
            {PRESET_PAIRS.map((p) => (
              <button
                key={p.label}
                onClick={() => { setPlantGene(p.plantGene); setPathogenGene(p.pathogenGene); }}
                className={`px-4 py-2 rounded-2xl text-sm border transition-all ${
                  plantGene === p.plantGene && pathogenGene === p.pathogenGene
                    ? "bg-emerald-600 text-white border-emerald-600 shadow-md"
                    : "bg-white text-emerald-700 border-emerald-200 hover:border-emerald-400"
                }`}
              >
                <span className="font-medium">{p.plantGene}</span>
                <span className="text-xs opacity-70 mx-1">vs</span>
                <span className="font-medium">{p.pathogenGene}</span>
                <span className="hidden sm:inline text-xs opacity-60 ml-2">({p.label})</span>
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
                  Plant R-gene
                </label>
                <input
                  value={plantGene}
                  onChange={(e) => setPlantGene(e.target.value)}
                  className="w-full bg-white border border-emerald-200 focus:border-emerald-500 rounded-2xl px-5 py-4 outline-none transition-colors font-mono text-lg"
                  placeholder="e.g. RPS2, Pto, Pi21"
                />
                <div className="grid grid-cols-2 gap-4 mt-4">
                  <div>
                    <label className="block text-xs text-emerald-600 mb-1">Plant Genome Size (Mb)</label>
                    <input type="number" value={plantSize}
                      onChange={(e) => setPlantSize(Number(e.target.value))}
                      className="w-full bg-white border border-emerald-200 focus:border-emerald-500 rounded-2xl px-4 py-3 outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs text-emerald-600 mb-1">
                      R-allele Frequency: <span className="font-bold text-emerald-700">{plantStrength}%</span>
                    </label>
                    <input type="range" min={1} max={100} value={plantStrength}
                      onChange={(e) => setPlantStrength(Number(e.target.value))}
                      className="w-full accent-emerald-600 mt-2" />
                    <div className="flex justify-between text-xs text-emerald-500 mt-1">
                      <span>Rare</span><span>Common</span>
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-emerald-700 text-sm font-semibold mb-2 uppercase tracking-wide">
                  Pathogen Avr-gene
                </label>
                <input
                  value={pathogenGene}
                  onChange={(e) => setPathogenGene(e.target.value)}
                  className="w-full bg-white border border-emerald-200 focus:border-emerald-500 rounded-2xl px-5 py-4 outline-none transition-colors font-mono text-lg"
                  placeholder="e.g. AvrRpt2, AvrPto"
                />
                <div className="grid grid-cols-2 gap-4 mt-4">
                  <div>
                    <label className="block text-xs text-emerald-600 mb-1">Pathogen Genome (kb)</label>
                    <input type="number" value={diseaseSize}
                      onChange={(e) => setDiseaseSize(Number(e.target.value))}
                      className="w-full bg-white border border-emerald-200 focus:border-emerald-500 rounded-2xl px-4 py-3 outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs text-emerald-600 mb-1">
                      Virulence Strength: <span className="font-bold text-rose-600">{pathogenStrength}%</span>
                    </label>
                    <input type="range" min={1} max={100} value={pathogenStrength}
                      onChange={(e) => setPathogenStrength(Number(e.target.value))}
                      className="w-full accent-rose-500 mt-2" />
                    <div className="flex justify-between text-xs text-emerald-500 mt-1">
                      <span>Low</span><span>High</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl p-4 border border-emerald-200 text-xs text-emerald-700 space-y-1">
                <div className="font-semibold text-emerald-900 mb-2">Gene-for-Gene Model (Flor 1955)</div>
                <div>• Resistance only when plant has R <em>and</em> pathogen has Avr</div>
                <div>• Infection rate = 1 − (p_R × p_Avr)</div>
                <div>• Red Queen dynamics drive allele frequency shifts</div>
                <div>• R-gene fitness cost included (≈ 2.5% per generation)</div>
              </div>

              <button
                onClick={runSimulation}
                disabled={running || !plantGene || !pathogenGene}
                className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-bold py-5 rounded-3xl text-base shadow-lg shadow-emerald-500/30 hover:scale-[1.02] disabled:opacity-70 disabled:cursor-wait transition-all flex items-center justify-center gap-x-3"
              >
                {running ? (
                  <>
                    <span className="animate-spin">⚙️</span>
                    <span>Running NCBI lookup + AI analysis...</span>
                  </>
                ) : (
                  <>
                    <span>▶</span>
                    <span>RUN 50-GENERATION SIMULATION</span>
                  </>
                )}
              </button>

              {error && (
                <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 text-rose-700 text-sm">⚠️ {error}</div>
              )}
            </div>
          </div>

          <div className="lg:col-span-7 min-h-[500px]">
            {!result && !running && (
              <div className="h-full flex items-center justify-center text-center">
                <div>
                  <div className="text-7xl mb-4">🧬</div>
                  <p className="font-semibold text-emerald-600 text-lg">Configure gene pair and run simulation</p>
                  <p className="text-sm text-emerald-400 mt-2 max-w-sm mx-auto">
                    Uses Flor's Gene-for-Gene model with real NCBI gene data and AI-generated outcome summary
                  </p>
                </div>
              </div>
            )}

            {running && (
              <div className="h-full flex items-center justify-center">
                <div className="text-center space-y-3">
                  <div className="text-5xl animate-bounce">🔬</div>
                  <p className="text-emerald-700 font-semibold">Running Gene-for-Gene simulation...</p>
                  <div className="space-y-1 text-sm text-emerald-500 text-left max-w-xs mx-auto">
                    {[
                      `🔍 Fetching ${plantGene} from NCBI Gene DB`,
                      `🔍 Fetching ${pathogenGene} from NCBI Gene DB`,
                      "📊 Applying Flor (1955) allele dynamics",
                      "🧮 Calculating Red Queen trajectory",
                      "🤖 Generating AI outcome summary",
                    ].map((s, i) => (
                      <div key={i} className="animate-pulse flex items-center gap-x-2" style={{ animationDelay: `${i * 0.2}s` }}>
                        <span>{s}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {result && (
              <div className="space-y-5">
                <div className="bg-white border border-emerald-100 rounded-3xl p-6">
                  <div className="flex flex-wrap justify-between items-start gap-3 mb-5">
                    <span className={`px-4 py-2 text-sm font-bold rounded-2xl ${
                      result.plantWins ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"
                    }`}>
                      {result.plantWins ? "🌿 R-GENE DOMINANT — Resistance maintained" : "🦠 PATHOGEN BREAKTHROUGH — Virulence evolved"}
                    </span>
                    <div className="text-right">
                      <div className="text-xs text-emerald-500 uppercase tracking-widest">Infection Rate</div>
                      <div className={`text-4xl font-bold ${result.plantWins ? "text-emerald-600" : "text-rose-600"}`}>
                        {result.riskScore}%
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-x-2 mb-4">
                    {CHART_VIEWS.map((v) => (
                      <button key={v.key}
                        onClick={() => setChartView(v.key)}
                        disabled={v.key !== "fitness" && !hasAlleleData}
                        className={`text-xs px-3 py-1.5 rounded-xl border transition-all ${
                          chartView === v.key
                            ? "bg-emerald-600 text-white border-emerald-600"
                            : "text-emerald-700 border-emerald-200 hover:border-emerald-400 disabled:opacity-40"
                        }`}>
                        {v.label}
                      </button>
                    ))}
                  </div>

                  <div className="h-52">
                    <ResponsiveContainer width="100%" height="100%">
                      {chartView === "fitness" ? (
                        <AreaChart data={result.generations}>
                          <defs>
                            <linearGradient id="plantGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#10b981" stopOpacity={0.2} />
                              <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                            </linearGradient>
                            <linearGradient id="pathGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.2} />
                              <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="#d1fae5" />
                          <XAxis dataKey="gen" tick={{ fontSize: 10 }} label={{ value: "Generation", position: "insideBottom", offset: -2, fontSize: 11 }} />
                          <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} tickFormatter={(v: number) => `${v}%`} />
                          <Tooltip formatter={(v: number, name: string) => [`${v.toFixed(1)}%`, name]} labelFormatter={(l) => `Gen ${l}`} />
                          <Legend wrapperStyle={{ paddingTop: 4, fontSize: 12 }} />
                          <ReferenceLine y={50} stroke="#9ca3af" strokeDasharray="4 4" />
                          <Area type="monotone" dataKey="plant" name={`${result.plantGeneInfo?.name ?? plantGene} Fitness`} stroke="#10b981" fill="url(#plantGrad)" strokeWidth={2.5} dot={false} />
                          <Area type="monotone" dataKey="pathogen" name={`${result.pathogenGeneInfo?.name ?? pathogenGene} Virulence`} stroke="#f43f5e" fill="url(#pathGrad)" strokeWidth={2.5} dot={false} />
                        </AreaChart>
                      ) : chartView === "alleles" ? (
                        <LineChart data={result.generations}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#d1fae5" />
                          <XAxis dataKey="gen" tick={{ fontSize: 10 }} label={{ value: "Generation", position: "insideBottom", offset: -2, fontSize: 11 }} />
                          <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} tickFormatter={(v: number) => `${v}%`} />
                          <Tooltip formatter={(v: number, name: string) => [`${v.toFixed(1)}%`, name]} labelFormatter={(l) => `Gen ${l}`} />
                          <Legend wrapperStyle={{ paddingTop: 4, fontSize: 12 }} />
                          <ReferenceLine y={50} stroke="#9ca3af" strokeDasharray="4 4" />
                          <Line type="monotone" dataKey="rAlleleFreq" name="R-allele freq (plant)" stroke="#10b981" strokeWidth={2.5} dot={false} />
                          <Line type="monotone" dataKey="avrAlleleFreq" name="Avr-allele freq (pathogen)" stroke="#f43f5e" strokeWidth={2.5} dot={false} strokeDasharray="5 3" />
                        </LineChart>
                      ) : (
                        <AreaChart data={result.generations}>
                          <defs>
                            <linearGradient id="infGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3} />
                              <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="#d1fae5" />
                          <XAxis dataKey="gen" tick={{ fontSize: 10 }} label={{ value: "Generation", position: "insideBottom", offset: -2, fontSize: 11 }} />
                          <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} tickFormatter={(v: number) => `${v}%`} />
                          <Tooltip formatter={(v: number) => [`${v.toFixed(1)}%`, "Infection Rate"]} labelFormatter={(l) => `Gen ${l}`} />
                          <ReferenceLine y={50} stroke="#ef4444" strokeDasharray="4 4" label={{ value: "50% threshold", fill: "#ef4444", fontSize: 10 }} />
                          <Area type="monotone" dataKey="infectionRate" name="Infection Rate" stroke="#f59e0b" fill="url(#infGrad)" strokeWidth={2.5} dot={false} />
                        </AreaChart>
                      )}
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="bg-emerald-50 rounded-2xl p-4 text-center">
                    <div className="text-xs text-emerald-600 uppercase tracking-wide">Plant Fitness</div>
                    <div className="text-2xl font-bold text-emerald-800 mt-1">{result.plantAdvantage}%</div>
                  </div>
                  <div className="bg-rose-50 rounded-2xl p-4 text-center">
                    <div className="text-xs text-rose-600 uppercase tracking-wide">Path. Virulence</div>
                    <div className="text-2xl font-bold text-rose-800 mt-1">{result.pathogenPressure}%</div>
                  </div>
                  <div className={`rounded-2xl p-4 text-center ${result.plantWins ? "bg-amber-50" : "bg-red-50"}`}>
                    <div className={`text-xs uppercase tracking-wide ${result.plantWins ? "text-amber-600" : "text-red-600"}`}>Infection</div>
                    <div className={`text-2xl font-bold mt-1 ${result.plantWins ? "text-amber-800" : "text-red-800"}`}>{result.riskScore}%</div>
                  </div>
                </div>

                {result.summary && (
                  <div className="bg-blue-50 border border-blue-100 rounded-2xl p-5">
                    <div className="text-xs uppercase tracking-widest text-blue-600 mb-2 flex items-center gap-x-2">
                      <span>🤖</span> AI Scientific Summary
                    </div>
                    <p className="text-sm text-blue-900 leading-relaxed">{result.summary}</p>
                  </div>
                )}

                {(result.plantGeneInfo || result.pathogenGeneInfo) && (
                  <div className="grid grid-cols-2 gap-4">
                    {result.plantGeneInfo && (
                      <NcbiGeneCard
                        gene={result.plantGeneInfo}
                        color="emerald"
                        onFetchSeq={() => fetchSeq(result.plantGeneInfo!.ncbiId!, "plant")}
                        loadingSeq={loadingPlantSeq}
                        seqData={plantSeq}
                      />
                    )}
                    {result.pathogenGeneInfo && (
                      <NcbiGeneCard
                        gene={result.pathogenGeneInfo}
                        color="rose"
                        onFetchSeq={() => fetchSeq(result.pathogenGeneInfo!.ncbiId!, "pathogen")}
                        loadingSeq={loadingPathSeq}
                        seqData={pathogenSeq}
                      />
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
