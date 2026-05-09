import { Router, type IRouter } from "express";
import {
  LookupNcbiGeneQueryParams,
  LookupNcbiGeneResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/ncbi/gene", async (req, res): Promise<void> => {
  const parsed = LookupNcbiGeneQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { name, organism } = parsed.data;
  const term = organism
    ? `${name}[gene]+${organism}[orgn]`
    : `${name}[gene]`;

  const searchUrl = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=gene&term=${encodeURIComponent(term)}&retmax=1&retmode=json`;

  let geneId: string | undefined;
  try {
    const searchRes = await fetch(searchUrl, { headers: { Accept: "application/json" } });
    if (!searchRes.ok) {
      res.status(502).json({ error: "NCBI API unavailable" });
      return;
    }
    const searchData = (await searchRes.json()) as {
      esearchresult?: { idlist?: string[] };
    };
    geneId = searchData?.esearchresult?.idlist?.[0];
  } catch {
    res.status(502).json({ error: "Failed to query NCBI" });
    return;
  }

  if (!geneId) {
    res.status(404).json({ error: `Gene "${name}" not found in NCBI database` });
    return;
  }

  const summaryUrl = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?db=gene&id=${geneId}&retmode=json`;

  try {
    const summaryRes = await fetch(summaryUrl, { headers: { Accept: "application/json" } });
    if (!summaryRes.ok) {
      res.status(502).json({ error: "NCBI summary unavailable" });
      return;
    }
    const summaryData = (await summaryRes.json()) as {
      result?: Record<string, {
        name?: string;
        description?: string;
        organism?: { scientificname?: string };
        summary?: string;
        maplocation?: string;
        otheraliases?: string;
      }>;
    };
    const gene = summaryData?.result?.[geneId];
    if (!gene) {
      res.status(404).json({ error: "Gene data not found" });
      return;
    }

    const result = LookupNcbiGeneResponse.parse({
      geneId,
      name: gene.name ?? name,
      description: gene.description ?? "",
      organism: gene.organism?.scientificname ?? "",
      summary: gene.summary,
      chromosomeLocation: gene.maplocation,
      otherAliases: gene.otheraliases ? gene.otheraliases.split(", ").filter(Boolean) : [],
    });

    res.json(result);
  } catch {
    res.status(502).json({ error: "Failed to fetch gene summary" });
  }
});

export default router;
