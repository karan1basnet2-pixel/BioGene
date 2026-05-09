import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import BiophotSensor from "./components/BiophotSensor";
import GeneSimulator from "./components/GeneSimulator";

function scrollTo(id: string) {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: "smooth" });
}

function About() {
  return (
    <section id="about" className="bg-emerald-50 py-20">
      <div className="max-w-4xl mx-auto px-6 text-center">
        <span className="inline-block bg-emerald-100 text-emerald-700 text-sm font-semibold px-4 py-2 rounded-3xl">
          🌍 ABOUT BIOLEAF AI
        </span>
        <h2 className="text-4xl font-bold tracking-tight mt-4 mb-6 text-emerald-950">
          Genomics Meets Artificial Intelligence
        </h2>
        <p className="text-emerald-700 text-lg leading-relaxed mb-8">
          BioLeaf AI combines cutting-edge computer vision with real-time NCBI gene database queries to give 
          farmers, researchers, and plant enthusiasts an unprecedented window into plant health at the genomic level.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
          {[
            { emoji: "🔬", title: "NCBI Integration", desc: "Real-time access to the National Center for Biotechnology Information gene database for accurate R-gene profiling." },
            { emoji: "🧬", title: "Evolutionary Simulation", desc: "Model 50-generation coevolutionary arms races between plant resistance genes and pathogen virulence genes." },
            { emoji: "🌱", title: "Actionable Insights", desc: "Get species identification, disease diagnosis, and tailored treatment recommendations in seconds." },
          ].map((card) => (
            <div key={card.title} className="bg-white rounded-2xl p-6 shadow-sm border border-emerald-100">
              <div className="text-3xl mb-3">{card.emoji}</div>
              <div className="font-semibold text-emerald-900 mb-2">{card.title}</div>
              <p className="text-emerald-700 text-sm leading-relaxed">{card.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="bg-emerald-900 text-emerald-100 py-12">
      <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-x-3">
          <div className="w-9 h-9 bg-emerald-600 rounded-xl flex items-center justify-center text-xl">🌱</div>
          <div>
            <span className="font-bold text-lg text-white">BioLeaf AI</span>
            <span className="block text-xs text-emerald-400">Plant Guardian</span>
          </div>
        </div>
        <p className="text-emerald-400 text-sm">
          Powered by NCBI Gene Database • Built with React + Recharts
        </p>
        <div className="text-emerald-400 text-sm">
          © 2026 BioLeaf AI. All rights reserved.
        </div>
      </div>
    </footer>
  );
}

export default function App() {
  return (
    <div className="min-h-screen bg-emerald-50 text-emerald-950">
      <Navbar onNavigate={scrollTo} />
      <Hero onNavigate={scrollTo} />
      <BiophotSensor />
      <GeneSimulator />
      <About />
      <Footer />
    </div>
  );
}
