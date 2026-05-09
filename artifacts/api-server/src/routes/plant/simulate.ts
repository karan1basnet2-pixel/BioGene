import { Router, type IRouter } from "express";
import { openai } from "@workspace/integrations-openai-ai-server";
import {
  SimulateGenesBody,
  SimulateGenesResponse,
} from "@workspace/api-zod";
import { logger } from "../../lib/logger";

const router: IRouter = Router();

async function fetchNcbiGeneData(geneName: string, organism?: string) {
  try {
    const term = organism
      ? `${geneName}[gene]+${organism}[orgn]`
      : `${geneName}[gene]`;
    const searchUrl = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=gene&term=${encodeURIComponent(term)}&retmax=1&retmode=json`;
    const searchRes = await fetch(searchUrl, { headers: { Accept: "application/json" } });
    if (!searchRes.ok) return null;
    const searchData = (await searchRes.json()) as {
      esearchresult?: { idlist?: string[] };
    };
    const ids = searchData?.esearchresult?.idlist ?? [];
    if (!ids[0]) return null;

    const summaryUrl = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?db=gene&id=${ids[0]}&retmode=json`;
    const summaryRes = await fetch(summaryUrl, { headers: { Accept: "application/json" } });
    if (!summaryRes.ok) return null;
    const summaryData = (await summaryRes.json()) as {
      result?: Record<string, {
        name?: string;
        description?: string;
        organism?: { scientificname?: string };
        summary?: string;
        maplocation?: string;
      }>;
    };
    const gene = summaryData?.result?.[ids[0]];
    if (!gene) return null;
    return {
      name: gene.name ?? geneName,
      description: gene.description ?? geneName,
      ncbiId: ids[0],
      organism: gene.organism?.scientificname ?? "",
      function: gene.summary ?? "",
    };
  } catch (err) {
    logger.warn({ err, geneName }, "NCBI fetch failed for gene");
    return null;
  }
}

router.post("/plant/simulate", async (req, res): Promise<void> => {
  const parsed = SimulateGenesBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const {
    plantGene,
    pathogenGene,
    plantStrength,
    pathogenStrength,
    plantGenomeSize = 250,
    pathogenGenomeSize = 5200,
  } = parsed.data;

  req.log.info({ plantGene, pathogenGene }, "Starting gene simulation");

  const [plantGeneInfo, pathogenGeneInfo] = await Promise.all([
    fetchNcbiGeneData(plantGene),
    fetchNcbiGeneData(pathogenGene),
  ]);

  const genomeBonus = Math.log10(plantGenomeSize + 1) / Math.log10(10000);
  const pathGenomeBonus = Math.log10(pathogenGenomeSize + 1) / Math.log10(100000);

  const plantScore = plantStrength * (1 + genomeBonus);
  const pathogenScore = pathogenStrength * (1 + pathGenomeBonus);
  const plantProbability = plantScore / (plantScore + pathogenScore);

  const rand = Math.random();
  const plantWins = rand < plantProbability;

  const generations = Array.from({ length: 50 }, (_, i) => i + 1);
  const chartData = generations.map((g) => {
    const trend = plantWins ? g / 3 : -g / 6;
    const pathTrend = plantWins ? -g / 5 : g / 2.5;
    const plantFitness = Math.max(20, Math.min(95,
      50 + (plantStrength / 100) * 30 + Math.sin(g / 8) * 15 + trend
    ));
    const pathFitness = Math.max(20, Math.min(95,
      50 + (pathogenStrength / 100) * 30 + Math.cos(g / 6) * 18 + pathTrend
    ));
    return { gen: g, plant: Math.round(plantFitness * 10) / 10, pathogen: Math.round(pathFitness * 10) / 10 };
  });

  const riskScore = plantWins
    ? Math.round(10 + (1 - plantProbability) * 30)
    : Math.round(50 + (1 - plantProbability) * 35);

  const plantAdvantage = plantWins
    ? Math.round(60 + plantProbability * 30)
    : Math.round(20 + plantProbability * 35);

  const pathogenPressure = plantWins
    ? Math.round(15 + (1 - plantProbability) * 30)
    : Math.round(55 + (1 - plantProbability) * 35);

  let summary: string;
  try {
    const plantDesc = plantGeneInfo?.description ?? plantGene;
    const pathDesc = pathogenGeneInfo?.description ?? pathogenGene;
    const aiResponse = await openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 300,
      messages: [
        {
          role: "user",
          content: `Summarize in 2-3 sentences what happened in this gene battle simulation:
Plant gene: ${plantGene} (${plantDesc}) - Resistance strength: ${plantStrength}/100 - Genome: ${plantGenomeSize}Mb
Pathogen gene: ${pathogenGene} (${pathDesc}) - Virulence strength: ${pathogenStrength}/100 - Genome: ${pathogenGenomeSize}kb
Result: ${plantWins ? "PLANT WON" : "PATHOGEN WON"} after 50 generations
Risk factor: ${riskScore}%
Write in plain English for plant researchers, mentioning the specific genes and their coevolutionary dynamics.`,
        },
      ],
    });
    summary = aiResponse.choices[0]?.message?.content ?? (plantWins
      ? `${plantGene} resistance gene successfully overcame ${pathogenGene} virulence over 50 generations.`
      : `${pathogenGene} virulence gene breached ${plantGene} resistance over 50 generations.`);
  } catch (err) {
    logger.warn({ err }, "AI summary generation failed, using fallback");
    summary = plantWins
      ? `${plantGene} resistance gene maintained dominance over ${pathogenGene} pathogen virulence across 50 simulated generations.`
      : `${pathogenGene} virulence gene overcame ${plantGene} plant resistance, resulting in high disease risk.`;
  }

  const result = SimulateGenesResponse.parse({
    plantWins,
    riskScore,
    plantAdvantage,
    pathogenPressure,
    generations: chartData,
    plantGeneInfo: plantGeneInfo ?? { name: plantGene, description: plantGene + " resistance gene" },
    pathogenGeneInfo: pathogenGeneInfo ?? { name: pathogenGene, description: pathogenGene + " virulence gene" },
    summary,
  });

  req.log.info({ plantWins, riskScore }, "Simulation complete");
  res.json(result);
});

export default router;
