import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import BiophotSensor from "./components/BiophotSensor";
import GeneSimulator from "./components/GeneSimulator";
import PlantChat from "./components/PlantChat";

function scrollTo(id: string) {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: "smooth" });
}

function About() {
  const modules = [
    {
      emoji: "📷",
      title: "Plant ID + Disease Detection",
      desc: "GPT Vision AI analyzes your plant photo to identify species, detect diseases, assess severity and surface relevant R-genes.",
    },
    {
      emoji: "🔬",
      title: "NCBI Gene Sequences",
      desc: "Live NCBI Entrez API queries return real gene metadata, functions, and FASTA DNA sequences directly from the NIH database.",
    },
    {
      emoji: "📈",
      title: "Gene-for-Gene Simulation",
      desc: "Flor (1955) model: resistance only when plant R-gene recognizes pathogen Avr-gene. Red Queen dynamics drive 50-generation coevolution.",
    },
    {
      emoji: "📊",
      title: "Interactive Risk Charts",
      desc: "View fitness curves, allele frequency trajectories, and infection rate over 50 generations with three chart modes.",
    },
    {
      emoji: "🤖",
      title: "PlantGuard AI Chat",
      desc: "GPT-5.1 expert in plant pathology, ETI/PTI immunity, R-gene biology, and disease management based on published literature.",
    },
    {
      emoji: "🧬",
      title: "Scientific Credibility",
      desc: "Grounded in Flor (1955), Jones & Dangl (2006 Cell), and NCBI sequence data. Cites real genes like RPS2, Pto, Pi21, Rpi-blb1.",
    },
  ];

  return (
    <section id="about" className="bg-emerald-50 py-20">
      <div className="max-w-5xl mx-auto px-6 text-center">
        <span className="inline-block bg-emerald-100 text-emerald-700 text-sm font-semibold px-4 py-2 rounded-3xl">
          🌍 ABOUT BIOLEAF AI
        </span>
        <h2 className="text-4xl font-bold tracking-tight mt-4 mb-4 text-emerald-950">
          Genomics Meets Artificial Intelligence
        </h2>
        <p className="text-emerald-700 text-lg leading-relaxed mb-10 max-w-3xl mx-auto">
          BIO-GENE AI combines computer vision, live NCBI gene data, and Flor's gene-for-gene model to give
          farmers, researchers, and plant enthusiasts a scientifically rigorous window into plant immunity.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-left mb-10">
          {modules.map((card) => (
            <div key={card.title} className="bg-white rounded-2xl p-6 shadow-sm border border-emerald-100">
              <div className="text-3xl mb-3">{card.emoji}</div>
              <div className="font-semibold text-emerald-900 mb-2">{card.title}</div>
              <p className="text-emerald-700 text-sm leading-relaxed">{card.desc}</p>
            </div>
          ))}
        </div>
        <div className="bg-white border border-amber-200 rounded-2xl p-6 text-left max-w-2xl mx-auto">
          <div className="text-xs uppercase tracking-widest text-amber-600 mb-3">Scientific References</div>
          <ul className="space-y-2 text-sm text-emerald-800">
            <li>📖 Flor, H.H. (1955). Host-parasite interaction in flax rust. <em>Phytopathology</em>, 45, 680–685.</li>
            <li>📖 Jones, J.D.G. & Dangl, J.L. (2006). The plant immune system. <em>Cell</em>, 124, 323–342.</li>
            <li>📖 NCBI Gene Database — National Center for Biotechnology Information.</li>
            <li>📖 Maekawa, T. et al. (2011). Coiled-coil domain-dependent homodimerization of intracellular NLR proteins. <em>EMBO J</em>.</li>
          </ul>
        </div>
      </div>
    </section>
  );
}

function ChatSection() {
  return (
    <section id="chat" className="bg-white py-20">
      <div className="max-w-4xl mx-auto px-6 text-center">
        <span className="inline-block bg-blue-100 text-blue-700 text-sm font-semibold px-4 py-2 rounded-3xl">
          🤖 PLANT AI CHAT
        </span>
        <h2 className="text-4xl font-bold tracking-tight mt-4 mb-4 text-emerald-950">
          PlantGuard AI
        </h2>
        <p className="text-emerald-700 text-lg max-w-2xl mx-auto mb-8">
          Ask anything about plant diseases, R-gene biology, gene-for-gene interactions, NCBI data, or treatment strategies.
          Powered by <strong>GPT-5.1</strong> with plant pathology expertise.
        </p>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 max-w-2xl mx-auto text-sm">
          {[
            { q: "How does RPS2 recognize AvrRpt2?", cat: "Molecular" },
            { q: "What is effector-triggered immunity?", cat: "Immunity" },
            { q: "How do pathogens overcome R-genes?", cat: "Evolution" },
            { q: "What are the best fungicides for late blight?", cat: "Management" },
            { q: "Explain the Red Queen hypothesis", cat: "Theory" },
            { q: "What NCBI databases are relevant for R-genes?", cat: "NCBI" },
          ].map((item) => (
            <div key={item.q} className="bg-emerald-50 rounded-2xl p-4 text-left border border-emerald-100">
              <span className="text-xs text-emerald-600 font-semibold uppercase tracking-wide">{item.cat}</span>
              <p className="text-emerald-800 mt-1 text-xs leading-relaxed">"{item.q}"</p>
            </div>
          ))}
        </div>
        <div className="mt-8 inline-flex items-center gap-x-2 bg-blue-50 border border-blue-100 px-5 py-3 rounded-2xl text-sm text-blue-700">
          <span>💬</span>
          <span>Click the <strong>🤖</strong> button in the bottom-right corner to start chatting</span>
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
            <span className="font-bold text-lg text-white">BIO-GENE AI</span>
            <span className="block text-xs text-emerald-400">Plant Guardian</span>
          </div>
        </div>
        <p className="text-emerald-400 text-sm text-center">
          NCBI Gene Database • Flor (1955) Gene-for-Gene Model • GPT-5.1 Vision & Chat • Recharts
        </p>
        <div className="text-emerald-400 text-sm">
          © 2026 BIO-GENE AI. All rights reserved.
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
      <ChatSection />
      <About />
      <Footer />
      <PlantChat />
    </div>
  );
}
