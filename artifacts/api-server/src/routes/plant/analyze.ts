import { Router, type IRouter } from "express";
import { openai } from "@workspace/integrations-openai-ai-server";
import {
  AnalyzePlantBody,
  AnalyzePlantResponse,
} from "@workspace/api-zod";
import { logger } from "../../lib/logger";

const router: IRouter = Router();

async function fetchNcbiGeneInfo(geneName: string, organism?: string) {
  try {
    const term = organism
      ? `${geneName}[gene]+${organism}[orgn]`
      : `${geneName}[gene]+plant[orgn]`;
    const searchUrl = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=gene&term=${encodeURIComponent(term)}&retmax=1&retmode=json`;
    const searchRes = await fetch(searchUrl, {
      headers: { Accept: "application/json" },
    });
    if (!searchRes.ok) return null;
    const searchData = (await searchRes.json()) as {
      esearchresult?: { idlist?: string[] };
    };
    const ids = searchData?.esearchresult?.idlist ?? [];
    if (!ids[0]) return null;

    const summaryUrl = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?db=gene&id=${ids[0]}&retmode=json`;
    const summaryRes = await fetch(summaryUrl, {
      headers: { Accept: "application/json" },
    });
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
      ncbiId: ids[0],
      name: gene.name ?? geneName,
      description: gene.description ?? "",
      organism: gene.organism?.scientificname ?? "",
      summary: gene.summary ?? "",
      chromosomeLocation: gene.maplocation ?? "",
    };
  } catch (err) {
    logger.warn({ err, geneName }, "NCBI lookup failed for gene");
    return null;
  }
}

router.post("/plant/analyze", async (req, res): Promise<void> => {
  const parsed = AnalyzePlantBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { imageBase64, mimeType = "image/jpeg" } = parsed.data;

  req.log.info("Starting plant analysis with AI vision");

  const prompt = `You are an expert plant pathologist and genomics researcher with deep knowledge of NCBI gene databases.
Analyze this plant image carefully and return a JSON object (no markdown, just raw JSON) with these exact fields:
{
  "plantSpecies": "scientific name (genus species)",
  "plantCommonName": "common English name",
  "confidence": number 0-100 indicating identification confidence,
  "disease": "scientific name of disease pathogen if detected, or 'Healthy' if no disease",
  "diseaseName": "common disease name, e.g. 'Late Blight', or 'None' if healthy",
  "severity": "Low" | "Moderate" | "High",
  "resistanceGenes": [{"name": "gene symbol", "description": "brief description of gene function", "function": "role in resistance mechanism"}],
  "virulenceGenes": [{"name": "gene symbol", "description": "brief description", "function": "role in pathogenicity"}],
  "treatmentRecommendations": ["recommendation 1", "recommendation 2", ...],
  "analysisNotes": "Brief paragraph explaining the diagnosis, observable symptoms, and genomic basis of resistance or susceptibility"
}

IMPORTANT:
- Include 2-4 real, NCBI-documented resistance genes (R-genes) relevant to this plant and any detected disease
- Include 2-3 real pathogen virulence/effector genes if a disease is detected
- Use scientifically accurate gene symbols from plant pathology literature (e.g., RPS2, RPM1, Pto, Cf-9, Pi21, Yr18, Rpi-blb1)
- Treatment recommendations should be specific and actionable
- Severity should reflect visible damage: Low (early/minor), Moderate (visible spread), High (severe damage)
- If the image is not a plant, set plantSpecies to "Unknown" and disease to "N/A"`;

  let aiResult: Record<string, unknown>;
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 2048,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image_url",
              image_url: {
                url: `data:${mimeType};base64,${imageBase64}`,
                detail: "high",
              },
            },
            {
              type: "text",
              text: prompt,
            },
          ],
        },
      ],
    });

    const content = response.choices[0]?.message?.content ?? "{}";
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("No JSON in AI response");
    aiResult = JSON.parse(jsonMatch[0]) as Record<string, unknown>;
  } catch (err) {
    req.log.error({ err }, "AI analysis failed");
    res.status(500).json({ error: "AI analysis failed. Please try again." });
    return;
  }

  const rawResGenes = (aiResult.resistanceGenes as Array<{ name: string; description: string; function?: string }> | undefined) ?? [];
  const rawVirGenes = (aiResult.virulenceGenes as Array<{ name: string; description: string; function?: string }> | undefined) ?? [];

  const plantSpecies = (aiResult.plantSpecies as string) ?? "Unknown";
  const organismQuery = plantSpecies !== "Unknown" ? plantSpecies.split(" ")[0] : undefined;

  const [enrichedResGenes, enrichedVirGenes] = await Promise.all([
    Promise.all(
      rawResGenes.map(async (g) => {
        const ncbi = await fetchNcbiGeneInfo(g.name, organismQuery);
        return {
          name: g.name,
          description: g.description,
          function: g.function,
          ncbiId: ncbi?.ncbiId,
          organism: ncbi?.organism ?? plantSpecies,
        };
      })
    ),
    Promise.all(
      rawVirGenes.map(async (g) => {
        const ncbi = await fetchNcbiGeneInfo(g.name);
        return {
          name: g.name,
          description: g.description,
          function: g.function,
          ncbiId: ncbi?.ncbiId,
          organism: ncbi?.organism,
        };
      })
    ),
  ]);

  const result = AnalyzePlantResponse.parse({
    plantSpecies,
    plantCommonName: (aiResult.plantCommonName as string) ?? "Unknown",
    confidence: typeof aiResult.confidence === "number" ? aiResult.confidence : 85,
    disease: (aiResult.disease as string) ?? "Unknown",
    diseaseName: (aiResult.diseaseName as string) ?? "Unknown",
    severity: (["Low", "Moderate", "High"].includes(aiResult.severity as string) ? aiResult.severity : "Moderate") as "Low" | "Moderate" | "High",
    resistanceGenes: enrichedResGenes,
    virulenceGenes: enrichedVirGenes,
    treatmentRecommendations: (aiResult.treatmentRecommendations as string[]) ?? [],
    analysisNotes: (aiResult.analysisNotes as string) ?? "",
  });

  req.log.info({ plantSpecies, disease: result.disease }, "Plant analysis complete");
  res.json(result);
});

export default router;
