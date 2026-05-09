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
    const searchData = (await searchRes.json()) as { esearchresult?: { idlist?: string[] } };
    const ids = searchData?.esearchresult?.idlist ?? [];
    if (!ids[0]) return null;

    const summaryUrl = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?db=gene&id=${ids[0]}&retmode=json`;
    const summaryRes = await fetch(summaryUrl, { headers: { Accept: "application/json" } });
    if (!summaryRes.ok) return null;
    const summaryData = (await summaryRes.json()) as {
      result?: Record<string, {
        name?: string; description?: string;
        organism?: { scientificname?: string };
        summary?: string; maplocation?: string;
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

interface GenerationPoint {
  gen: number;
  plant: number;
  pathogen: number;
  infectionRate: number;
  rAlleleFreq: number;
  avrAlleleFreq: number;
}

function runGeneForGeneModel(
  plantStrength: number,
  pathogenStrength: number,
  plantGenomeSize: number,
  pathogenGenomeSize: number,
  numGenerations: number
): GenerationPoint[] {
  let p_R = Math.min(0.96, Math.max(0.04, plantStrength / 100));
  let p_Avr = Math.min(0.96, Math.max(0.04, 1 - (pathogenStrength / 100) * 0.9));

  const genomeFactor = Math.log10(plantGenomeSize + 10) / Math.log10(10000);
  const s_host = 0.12 + genomeFactor * 0.06;
  const s_pathogen = 0.10 + (pathogenStrength / 100) * 0.10;
  const cost_R = 0.025;
  const mu = 0.003;

  const results: GenerationPoint[] = [];

  for (let g = 1; g <= numGenerations; g++) {
    const infectionRate = 1 - p_R * p_Avr;
    const plantFitness = (1 - infectionRate) * 100;
    const pathFitness = infectionRate * 100;

    results.push({
      gen: g,
      plant: Math.round(Math.max(5, Math.min(95, plantFitness)) * 10) / 10,
      pathogen: Math.round(Math.max(5, Math.min(95, pathFitness)) * 10) / 10,
      infectionRate: Math.round(infectionRate * 1000) / 10,
      rAlleleFreq: Math.round(p_R * 1000) / 10,
      avrAlleleFreq: Math.round(p_Avr * 1000) / 10,
    });

    const delta_Avr = -s_pathogen * p_R * p_Avr * (1 - p_Avr) - mu * p_Avr;
    const delta_R = s_host * infectionRate * p_R * (1 - p_R) - cost_R * p_R * (1 - p_R);

    p_R = Math.max(0.02, Math.min(0.98, p_R + delta_R));
    p_Avr = Math.max(0.01, Math.min(0.99, p_Avr + delta_Avr));
  }

  return results;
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

  req.log.info({ plantGene, pathogenGene }, "Gene-for-Gene simulation starting");

  const [plantGeneInfo, pathogenGeneInfo] = await Promise.all([
    fetchNcbiGeneData(plantGene),
    fetchNcbiGeneData(pathogenGene),
  ]);

  const chartData = runGeneForGeneModel(
    plantStrength, pathogenStrength,
    plantGenomeSize, pathogenGenomeSize, 50
  );

  const finalPoint = chartData[chartData.length - 1]!;
  const plantWins = finalPoint.plant > finalPoint.pathogen;
  const riskScore = Math.round(finalPoint.infectionRate);
  const plantAdvantage = Math.round(finalPoint.plant);
  const pathogenPressure = Math.round(finalPoint.pathogen);

  let summary: string;
  try {
    const plantDesc = plantGeneInfo?.description ?? plantGene;
    const pathDesc = pathogenGeneInfo?.description ?? pathogenGene;
    const aiResponse = await openai.chat.completions.create({
      model: "gpt-5.1",
      max_completion_tokens: 350,
      messages: [
        {
          role: "system",
          content: "You are an expert plant pathologist specializing in gene-for-gene coevolution (Flor 1955). Be concise and scientifically precise.",
        },
        {
          role: "user",
          content: `Summarize this Gene-for-Gene simulation result in 2-3 sentences:
Plant R-gene: ${plantGene} (${plantDesc}) — initial R-allele frequency: ${(plantStrength/100).toFixed(2)}, genome: ${plantGenomeSize}Mb
Pathogen Avr-gene: ${pathogenGene} (${pathDesc}) — initial Avr-allele frequency: ${(1-(pathogenStrength/100)*0.9).toFixed(2)}, genome: ${pathogenGenomeSize}kb
After 50 generations (Flor gene-for-gene model):
- Final R-allele frequency: ${finalPoint.rAlleleFreq}%
- Final Avr-allele frequency: ${finalPoint.avrAlleleFreq}%
- Final infection rate: ${finalPoint.infectionRate}%
- Outcome: ${plantWins ? "PLANT RESISTANCE MAINTAINED" : "PATHOGEN VIRULENCE BREAKTHROUGH"}
Explain the coevolutionary dynamics and what this means for disease management.`,
        },
      ],
    });
    summary = aiResponse.choices[0]?.message?.content ?? "";
  } catch (err) {
    logger.warn({ err }, "AI summary failed");
    summary = plantWins
      ? `${plantGene} R-gene maintained resistance against ${pathogenGene} over 50 generations. The Avr-allele frequency declined in the pathogen population (Red Queen dynamics), but R-allele selection kept plant resistance dominant. Final infection rate: ${finalPoint.infectionRate}%.`
      : `${pathogenGene} evolved virulence against ${plantGene} resistance over 50 generations. Positive selection pressure drove loss of the Avr allele in the pathogen population, breaching the gene-for-gene resistance. Final infection rate: ${finalPoint.infectionRate}%.`;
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

  req.log.info({ plantWins, riskScore, finalInfection: finalPoint.infectionRate }, "Gene-for-Gene simulation complete");
  res.json(result);
});

export default router;
