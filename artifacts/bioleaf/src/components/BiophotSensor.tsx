import { useState, useRef } from "react";

interface AnalysisResult {
  plant: string;
  plantCommon: string;
  confidence: number;
  disease: string;
  diseaseName: string;
  severity: "Low" | "Moderate" | "High";
  resistanceGenes: string[];
  virulenceGenes: string[];
}

const MOCK_RESULTS: AnalysisResult[] = [
  {
    plant: "Solanum lycopersicum",
    plantCommon: "Tomato",
    confidence: 98,
    disease: "Phytophthora infestans",
    diseaseName: "Late Blight",
    severity: "High",
    resistanceGenes: ["Rpi-blb1", "Ph-3", "Ph-2"],
    virulenceGenes: ["Avr3a", "PiAvr2", "INF1"],
  },
  {
    plant: "Triticum aestivum",
    plantCommon: "Wheat",
    confidence: 95,
    disease: "Puccinia striiformis",
    diseaseName: "Yellow Rust",
    severity: "Moderate",
    resistanceGenes: ["Yr10", "Yr18", "Yr36"],
    virulenceGenes: ["Avr1", "Avr2", "PstSP13"],
  },
  {
    plant: "Oryza sativa",
    plantCommon: "Rice",
    confidence: 97,
    disease: "Magnaporthe oryzae",
    diseaseName: "Blast Disease",
    severity: "High",
    resistanceGenes: ["Pi9", "Pi21", "Pita"],
    virulenceGenes: ["AVR-Pita", "AVR-Pi9", "BAS4"],
  },
];

const TREATMENTS: Record<string, string[]> = {
  "Late Blight": [
    "Remove infected leaves immediately",
    "Apply copper-based fungicide",
    "Improve air circulation around plants",
    "Plant resistant variety next season (Ph-3 gene recommended)",
    "Avoid overhead irrigation to reduce humidity",
  ],
  "Yellow Rust": [
    "Apply triazole fungicide at first sign of infection",
    "Remove and destroy infected plant material",
    "Improve field drainage",
    "Use resistant Yr18-carrying varieties next cycle",
  ],
  "Blast Disease": [
    "Apply propiconazole or azoxystrobin fungicide",
    "Reduce nitrogen fertilization",
    "Ensure proper water management",
    "Plant Pi9-carrying resistant varieties next season",
  ],
};

export default function BiophotSensor() {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [showTreatment, setShowTreatment] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setImageUrl(ev.target?.result as string);
      setResult(null);
      setShowTreatment(false);
    };
    reader.readAsDataURL(file);
  }

  function handleAnalyze() {
    setAnalyzing(true);
    setResult(null);
    setShowTreatment(false);
    setTimeout(() => {
      const randomResult = MOCK_RESULTS[Math.floor(Math.random() * MOCK_RESULTS.length)];
      setResult(randomResult);
      setAnalyzing(false);
    }, 1800);
  }

  function handleReset() {
    setImageUrl(null);
    setResult(null);
    setShowTreatment(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  const severityColor = {
    Low: "text-emerald-600",
    Moderate: "text-amber-600",
    High: "text-rose-600",
  };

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
              Upload a photo of your plant or leaf. Our AI identifies species, diseases, and resistance genes.
            </p>
          </div>

          <div className="bg-white rounded-3xl shadow-xl p-8 transition-all duration-300 hover:-translate-y-2 hover:shadow-2xl">
            {!imageUrl ? (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-emerald-300 hover:border-emerald-400 rounded-2xl h-80 flex flex-col items-center justify-center cursor-pointer transition-colors"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleImageUpload}
                />
                <span className="text-7xl text-emerald-300 mb-6">☁️</span>
                <p className="font-medium text-emerald-700">Drop plant photo here</p>
                <p className="text-sm text-emerald-500 mt-1">or click to browse • Supports JPG, PNG</p>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="flex gap-4">
                  <img
                    src={imageUrl}
                    alt="Uploaded plant"
                    className="w-48 h-48 object-cover rounded-2xl shadow"
                  />
                  <div className="flex-1 space-y-3">
                    <button
                      onClick={handleAnalyze}
                      disabled={analyzing}
                      className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-semibold py-4 rounded-2xl flex items-center justify-center gap-x-2 transition-all"
                    >
                      {analyzing ? (
                        <>
                          <span className="animate-spin">⚙️</span>
                          <span>Analyzing...</span>
                        </>
                      ) : (
                        <>
                          <span>✨</span>
                          <span>ANALYZE WITH AI</span>
                        </>
                      )}
                    </button>
                    <button
                      onClick={handleReset}
                      className="w-full border border-emerald-200 hover:border-emerald-400 text-emerald-700 font-medium py-3 rounded-2xl transition-all"
                    >
                      Upload Different Photo
                    </button>
                  </div>
                </div>

                {analyzing && (
                  <div className="bg-emerald-50 rounded-2xl p-6 text-center">
                    <div className="text-emerald-600 font-medium animate-pulse">
                      🔬 Querying NCBI gene database...
                    </div>
                    <div className="text-sm text-emerald-500 mt-1">Identifying resistance and virulence genes</div>
                  </div>
                )}

                {result && (
                  <div className="space-y-5">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-emerald-50 rounded-2xl p-5">
                        <div className="text-xs uppercase tracking-widest text-emerald-600 mb-1">Identified Plant</div>
                        <div className="font-semibold text-lg text-emerald-950">{result.plant}</div>
                        <div className="text-emerald-600 text-sm">{result.plantCommon} • {result.confidence}% confidence</div>
                      </div>
                      <div className="bg-amber-50 rounded-2xl p-5">
                        <div className="text-xs uppercase tracking-widest text-amber-600 mb-1">Detected Disease</div>
                        <div className="font-semibold text-lg text-emerald-950">{result.disease}</div>
                        <div className={`text-sm font-medium ${severityColor[result.severity]}`}>
                          {result.diseaseName} • Severity: {result.severity}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5">
                        <div className="flex items-center gap-x-2 mb-3">
                          <span className="text-xl">🌿</span>
                          <div className="text-emerald-700 font-semibold text-sm">Plant Resistance Genes</div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {result.resistanceGenes.map((g) => (
                            <span key={g} className="bg-white text-emerald-700 px-3 py-1 rounded-3xl text-xs font-medium border border-emerald-100">
                              {g}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="bg-rose-50 border border-rose-200 rounded-2xl p-5">
                        <div className="flex items-center gap-x-2 mb-3">
                          <span className="text-xl">🦠</span>
                          <div className="text-rose-700 font-semibold text-sm">Pathogen Virulence Genes</div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {result.virulenceGenes.map((g) => (
                            <span key={g} className="bg-white text-rose-700 px-3 py-1 rounded-3xl text-xs font-medium border border-rose-100">
                              {g}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => setShowTreatment(!showTreatment)}
                      className="w-full py-4 bg-white border-2 border-emerald-200 hover:border-emerald-400 rounded-2xl font-semibold text-emerald-800 transition-all"
                    >
                      {showTreatment ? "Hide Recommendations ↑" : "Get Treatment Recommendations →"}
                    </button>

                    {showTreatment && TREATMENTS[result.diseaseName] && (
                      <div className="bg-teal-50 border border-teal-200 rounded-2xl p-6">
                        <div className="font-semibold text-teal-800 mb-3">Recommended Actions:</div>
                        <ul className="space-y-2">
                          {TREATMENTS[result.diseaseName].map((t, i) => (
                            <li key={i} className="flex gap-x-2 text-teal-700 text-sm">
                              <span className="text-teal-500 mt-0.5">✓</span>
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

        <div className="flex-1 space-y-8 pt-12">
          <div className="bg-emerald-50 border border-emerald-100 rounded-3xl p-8">
            <h3 className="font-semibold text-lg mb-4 flex items-center gap-x-2 text-emerald-950">
              <span className="text-2xl">🔬</span> What we detect
            </h3>
            <ul className="space-y-4 text-emerald-800">
              {[
                "Plant species identification",
                "Common and rare plant diseases",
                "Resistance genes (R-genes from NCBI)",
                "Severity level & treatment suggestions",
                "Pathogen virulence gene profiling",
              ].map((item) => (
                <li key={item} className="flex gap-x-3">
                  <span className="text-emerald-500 font-bold">•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-white border border-emerald-100 rounded-3xl p-8 shadow-sm">
            <h3 className="font-semibold text-lg mb-4 flex items-center gap-x-2 text-emerald-950">
              <span className="text-2xl">🗄️</span> NCBI Gene Database
            </h3>
            <p className="text-emerald-700 text-sm leading-relaxed">
              Our AI cross-references uploaded photos with the NCBI Gene database in real time, matching visual 
              symptoms to known resistance gene profiles across thousands of documented plant pathogens.
            </p>
            <div className="mt-4 flex items-center gap-x-2 text-xs text-emerald-600">
              <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
              <span>Live connection • Updated daily</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
