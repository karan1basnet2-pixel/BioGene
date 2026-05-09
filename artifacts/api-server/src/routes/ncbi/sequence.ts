import { Router, type IRouter } from "express";
import { logger } from "../../lib/logger";

const router: IRouter = Router();

async function fetchLinkedNucleotideId(geneId: string): Promise<string | null> {
  try {
    const url = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/elink.fcgi?dbfrom=gene&id=${geneId}&db=nuccore&linkname=gene_nuccore_refseqrna&retmode=json`;
    const res = await fetch(url, { headers: { Accept: "application/json" } });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      linksets?: Array<{
        linksetdbs?: Array<{
          linkname: string;
          links?: string[];
        }>;
      }>;
    };
    const linksets = data?.linksets?.[0]?.linksetdbs ?? [];
    for (const ls of linksets) {
      if (ls.linkname === "gene_nuccore_refseqrna" && ls.links?.[0]) {
        return ls.links[0];
      }
    }
    const mrnaUrl = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/elink.fcgi?dbfrom=gene&id=${geneId}&db=nuccore&retmode=json`;
    const mrnaRes = await fetch(mrnaUrl, { headers: { Accept: "application/json" } });
    if (!mrnaRes.ok) return null;
    const mrnaData = (await mrnaRes.json()) as {
      linksets?: Array<{ linksetdbs?: Array<{ links?: string[] }> }>;
    };
    return mrnaData?.linksets?.[0]?.linksetdbs?.[0]?.links?.[0] ?? null;
  } catch (err) {
    logger.warn({ err, geneId }, "Failed to fetch linked nucleotide");
    return null;
  }
}

async function fetchFasta(nucId: string, maxBp: number): Promise<string | null> {
  try {
    const url = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=nuccore&id=${nucId}&rettype=fasta&retmode=text`;
    const res = await fetch(url, { headers: { Accept: "text/plain" } });
    if (!res.ok) return null;
    const text = await res.text();
    if (!text.startsWith(">")) return null;

    const lines = text.split("\n");
    const header = lines[0] ?? "";
    const seqLines = lines.slice(1).filter((l) => l.trim() && !l.startsWith(">"));
    const fullSeq = seqLines.join("");
    const truncated = fullSeq.slice(0, maxBp);

    const formatted = truncated.match(/.{1,60}/g)?.join("\n") ?? truncated;
    return `${header}\n${formatted}${fullSeq.length > maxBp ? `\n... [${fullSeq.length} bp total, showing first ${maxBp} bp]` : ""}`;
  } catch (err) {
    logger.warn({ err, nucId }, "Failed to fetch FASTA");
    return null;
  }
}

router.get("/ncbi/sequence", async (req, res): Promise<void> => {
  const geneId = typeof req.query["geneId"] === "string" ? req.query["geneId"].trim() : "";
  const maxBp = req.query["maxBp"] ? Number(req.query["maxBp"]) : 900;
  if (!geneId) {
    res.status(400).json({ error: "geneId is required" });
    return;
  }

  req.log.info({ geneId }, "Fetching NCBI nucleotide sequence");

  const nucId = await fetchLinkedNucleotideId(geneId);
  if (!nucId) {
    res.status(404).json({ error: `No nucleotide sequence found for gene ${geneId}` });
    return;
  }

  const fasta = await fetchFasta(nucId, maxBp);
  if (!fasta) {
    res.status(502).json({ error: "Failed to retrieve FASTA sequence from NCBI" });
    return;
  }

  res.json({
    geneId,
    nucleotideId: nucId,
    fasta,
    ncbiUrl: `https://www.ncbi.nlm.nih.gov/nuccore/${nucId}`,
  });
});

export default router;
