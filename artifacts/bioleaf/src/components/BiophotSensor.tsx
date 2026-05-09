import { useState, useRef } from "react";

interface GeneInfo {
  name: string;
  description: string;
  ncbiId?: string;
  organism?: string;
  function?: string;
}

interface AnalysisResult {
  plantSpecies: string;
  plantCommonName: string;
  confidence: number;
  disease: string;
  diseaseName: string;
  severity: "Low" | "Moderate" | "High";
  resistanceGenes: GeneInfo[];
  virulenceGenes: GeneInfo[];
  treatmentRecommendations: string[];
  analysisNotes: string;
}

const SEVERITY_STYLES = {
  Low: "bg-emerald-100 text-emerald-700 border-emerald-200",
  Moderate: "bg-amber-100 text-amber-700 border-amber-200",
  High: "bg-rose-100 text-rose-700 border-rose-200",
};

function GeneTag({ gene, color }: { gene: GeneInfo; color: "green" | "rose" }) {
  const [showDetail, setShowDetail] = useState(false);
  const base = color === "green"
    ? "bg-white text-emerald-700 border-emerald-200 hover:border-emerald-400"
    : "bg-white text-rose-700 border-rose-200 hover:border-rose-400";

  return (
    <div className="relative">
      <button
        onClick={() => setShowDetail(!showDetail)}
        className={`px-3 py-1.5 rounded-2xl text-xs font-medium border transition-all ${base}`}
      >
        {gene.name}
        {gene.ncbiId && (
          <span className="ml-1 text-xs opacity-60">#{gene.ncbiId}</span>
        )}
      </button>
      {showDetail && (
        <div
          className="absolute z-20 bottom-full mb-2 left-0 w-64 bg-white border border-emerald-200 rounded-2xl p-4 shadow-xl text-xs"
          onMouseLeave={() => setShowDetail(false)}
        >
          <div className="font-semibold text-emerald-900 mb-1">{gene.name}</div>
          {gene.organism && (
            <div className="text-emerald-500 italic mb-1">{gene.organism}</div>
          )}
          <div className="text-emerald-700 leading-relaxed">{gene.description}</div>
          {gene.function && (
            <div className="mt-2 text-emerald-600 border-t border-emerald-100 pt-2">{gene.function}</div>
          )}
          {gene.ncbiId && (
            <a
              href={`https://www.ncbi.nlm.nih.gov/gene/${gene.ncbiId}`}
              target="_blank"
              rel="noreferrer"
              className="mt-2 flex items-center gap-x-1 text-blue-600 hover:underline"
            >
              View on NCBI →
            </a>
          )}
        </div>
      )}
    </div>
  );
}

export default function BiophotSensor() {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState("image/jpeg");
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showTreatment, setShowTreatment] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setMimeType(file.type || "image/jpeg");
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result as string;
      setImageUrl(dataUrl);
      const base64 = dataUrl.split(",")[1] ?? "";
      setImageBase64(base64);
      setResult(null);
      setError(null);
      setShowTreatment(false);
    };
    reader.readAsDataURL(file);
  }

  async function handleAnalyze() {
    if (!imageBase64) return;
    setAnalyzing(true);
    setResult(null);
    setError(null);
    setShowTreatment(false);
    try {
      const res = await fetch("/api/plant/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64, mimeType }),
      });
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        throw new Error(err?.error ?? `Server error ${res.status}`);
      }
      const data = (await res.json()) as AnalysisResult;
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Analysis failed. Please try again.");
    } finally {
      setAnalyzing(false);
    }
  }

  function handleReset() {
    setImageUrl(null);
    setImageBase64(null);
    setResult(null);
    setError(null);
    setShowTreatment(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  return (
    <section id="sensor" className="max-w-7xl mx-auto px-6 py-20">
      <div className="flex flex-col lg:flex-row gap-16">
        <div className="flex-1">
          <div className="mb-8">
            <span className="inline-block bg-emerald-100 text-emerald-700 text-sm font-semibold px-4 py-2 rounded-3xl">
              🌱 BIO PHOTO SENSOR
            </span>
            <h2 className="text-4xl font-bold tracking-tight mt-3 text-emerald-950">
              Instant Plant Health Scan
            </h2>
            <p className="text-emerald-700 mt-2 max-w-md">
              Upload a photo of your plant or leaf. AI identifies species, diseases, and cross-references resistance genes with the NCBI database.
            </p>
          </div>

          <div className="bg-white rounded-3xl shadow-xl p-8 transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl">
            {!imageUrl ? (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-emerald-300 hover:border-emerald-500 rounded-2xl h-80 flex flex-col items-center justify-center cursor-pointer transition-colors group"
              >
                <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                <div className="text-6xl mb-4 group-hover:scale-110 transition-transform">☁️</div>
                <p className="font-medium text-emerald-700">Drop plant photo here</p>
                <p className="text-sm text-emerald-500 mt-1">or click to browse • JPG, PNG, WEBP</p>
                <div className="mt-6 flex flex-wrap justify-center gap-2 text-xs text-emerald-400">
                  <span className="bg-emerald-50 px-3 py-1 rounded-full">Leaf diseases</span>
                  <span className="bg-emerald-50 px-3 py-1 rounded-full">Fungal infections</span>
                  <span className="bg-emerald-50 px-3 py-1 rounded-full">Viral symptoms</span>
                  <span className="bg-emerald-50 px-3 py-1 rounded-full">Bacterial blight</span>
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="flex gap-4">
                  <img src={imageUrl} alt="Plant" className="w-48 h-48 object-cover rounded-2xl shadow flex-shrink-0" />
                  <div className="flex-1 space-y-3">
                    <button
                      onClick={handleAnalyze}
                      disabled={analyzing}
                      className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 disabled:cursor-wait text-white font-semibold py-4 rounded-2xl flex items-center justify-center gap-x-2 transition-all"
                    >
                      {analyzing ? (
                        <>
                          <span className="animate-spin">⚙️</span>
                          <span>AI Analyzing...</span>
                        </>
                      ) : (
                        <>
                          <span>🧠</span>
                          <span>ANALYZE WITH AI</span>
                        </>
                      )}
                    </button>
                    <button onClick={handleReset} className="w-full border border-emerald-200 hover:border-emerald-400 text-emerald-700 font-medium py-3 rounded-2xl transition-all text-sm">
                      Upload Different Photo
                    </button>
                    {!analyzing && !result && (
                      <p className="text-xs text-emerald-500 text-center">AI vision + live NCBI gene lookup</p>
                    )}
                  </div>
                </div>

                {analyzing && (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5">
                    <div className="flex flex-col gap-2">
                      {[
                        "🔍 Identifying plant species and symptoms...",
                        "🧬 Querying NCBI gene database...",
                        "🦠 Profiling pathogen virulence genes...",
                        "💊 Generating treatment recommendations...",
                      ].map((step, i) => (
                        <div key={i} className="flex items-center gap-x-2 text-sm text-emerald-700" style={{ animationDelay: `${i * 0.5}s` }}>
                          <span className="animate-pulse">{step}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {error && (
                  <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 text-rose-700 text-sm">
                    ⚠️ {error}
                  </div>
                )}

                {result && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-emerald-50 rounded-2xl p-4">
                        <div className="text-xs uppercase tracking-widest text-emerald-600 mb-1">Identified Plant</div>
                        <div className="font-semibold text-emerald-950 leading-tight">{result.plantSpecies}</div>
                        <div className="text-emerald-600 text-sm">{result.plantCommonName} • {result.confidence}% confidence</div>
                      </div>
                      <div className={`rounded-2xl p-4 border ${SEVERITY_STYLES[result.severity]}`}>
                        <div className="text-xs uppercase tracking-widest mb-1 opacity-70">Detected Disease</div>
                        <div className="font-semibold leading-tight text-sm">{result.disease}</div>
                        <div className="text-sm">{result.diseaseName} • Severity: <strong>{result.severity}</strong></div>
                      </div>
                    </div>

                    {result.analysisNotes && (
                      <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4">
                        <div className="text-xs uppercase tracking-widest text-blue-600 mb-2">AI Analysis</div>
                        <p className="text-sm text-blue-800 leading-relaxed">{result.analysisNotes}</p>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4">
                        <div className="flex items-center gap-x-2 mb-3">
                          <span className="text-lg">🌿</span>
                          <div className="text-emerald-700 font-semibold text-xs uppercase tracking-wide">Resistance Genes (NCBI)</div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {result.resistanceGenes.map((g) => (
                            <GeneTag key={g.name} gene={g} color="green" />
                          ))}
                        </div>
                      </div>
                      <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4">
                        <div className="flex items-center gap-x-2 mb-3">
                          <span className="text-lg">🦠</span>
                          <div className="text-rose-700 font-semibold text-xs uppercase tracking-wide">Virulence Genes (NCBI)</div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {result.virulenceGenes.map((g) => (
                            <GeneTag key={g.name} gene={g} color="rose" />
                          ))}
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => setShowTreatment(!showTreatment)}
                      className="w-full py-4 bg-white border-2 border-emerald-200 hover:border-emerald-400 rounded-2xl font-semibold text-emerald-800 transition-all"
                    >
                      {showTreatment ? "Hide Recommendations ↑" : "Get AI Treatment Recommendations →"}
                    </button>

                    {showTreatment && result.treatmentRecommendations.length > 0 && (
                      <div className="bg-teal-50 border border-teal-200 rounded-2xl p-5">
                        <div className="font-semibold text-teal-800 mb-3">Recommended Actions:</div>
                        <ul className="space-y-2">
                          {result.treatmentRecommendations.map((t, i) => (
                            <li key={i} className="flex gap-x-2 text-teal-700 text-sm">
                              <span className="text-teal-500 font-bold mt-0.5">✓</span>
                              <span>{t}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="flex-1 space-y-6 pt-12">
          <div className="bg-emerald-50 border border-emerald-100 rounded-3xl p-8">
            <h3 className="font-semibold text-lg mb-4 flex items-center gap-x-2 text-emerald-950">
              <span className="text-2xl">🔬</span> What AI detects
            </h3>
            <ul className="space-y-3 text-emerald-800 text-sm">
              {[
                "Plant species with confidence score",
                "Diseases, fungi, bacteria, viruses",
                "R-genes (resistance genes) from NCBI",
                "Pathogen virulence & effector genes",
                "Severity level (Low / Moderate / High)",
                "Specific, actionable treatment steps",
              ].map((item) => (
                <li key={item} className="flex gap-x-2">
                  <span className="text-emerald-500 font-bold">•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-white border border-emerald-100 rounded-3xl p-8 shadow-sm">
            <h3 className="font-semibold text-lg mb-3 flex items-center gap-x-2 text-emerald-950">
              <span className="text-2xl">🧬</span> NCBI Gene Enrichment
            </h3>
            <p className="text-emerald-700 text-sm leading-relaxed mb-4">
              Every gene identified by the AI is cross-referenced live against the NCBI Gene database. 
              Click any gene tag to see its NCBI ID, organism, function description, and a direct link to the database.
            </p>
            <div className="flex items-center gap-x-2 text-xs text-emerald-600 bg-emerald-50 px-4 py-2 rounded-2xl">
              <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
              <span>Live connection to NCBI E-utilities API</span>
            </div>
          </div>

          <div className="bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-100 rounded-3xl p-8">
            <h3 className="font-semibold text-lg mb-3 flex items-center gap-x-2 text-amber-900">
              <span className="text-2xl">💡</span> Tips for best results
            </h3>
            <ul className="space-y-2 text-amber-800 text-sm">
              <li>• Take close-up photos of affected leaves or stems</li>
              <li>• Use good natural lighting or flash</li>
              <li>• Capture both healthy and diseased tissue in frame</li>
              <li>• Avoid blurry or extremely dark images</li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
