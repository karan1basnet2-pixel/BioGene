import { Router, type IRouter } from "express";
import { openai } from "@workspace/integrations-openai-ai-server";
import { logger } from "../../lib/logger";

const router: IRouter = Router();

interface ChatHistoryItem {
  role: "user" | "assistant";
  content: string;
}

const SYSTEM_PROMPT = `You are PlantGuard AI, an expert plant pathologist and genomics scientist integrated into the BioLeaf AI platform.

Your expertise covers:
- Plant disease diagnosis and symptom identification
- R-gene (resistance gene) biology and molecular mechanisms
- Gene-for-gene hypothesis (Flor 1955): resistance only when plant R-gene recognizes pathogen Avr-gene
- PAMP-triggered immunity (PTI) and Effector-triggered immunity (ETI)
- NCBI gene database interpretation and sequence analysis
- Coevolutionary arms race dynamics (Red Queen hypothesis)
- Disease management: chemical, biological, and genetic approaches
- Common plant pathogens: fungi, bacteria, viruses, oomycetes

Scientific standards:
- Cite relevant genes (e.g., RPS2, RPM1, Pto, Pi21, Rpi-blb1) when appropriate
- Reference well-known pathosystems (Arabidopsis-Pseudomonas, Tomato-Cladosporium, Rice-Magnaporthe)
- Mention relevant publications where appropriate (e.g., Flor 1955, Jones & Dangl 2006 Cell)
- Be precise about molecular mechanisms (NLR proteins, coiled-coil domain, TIR domain)

Response style:
- Be concise and scientifically accurate
- Use markdown formatting for structure (bold, lists)
- If asked about a specific gene, mention its NCBI Gene ID if known
- Always acknowledge uncertainty when appropriate
- Keep responses under 300 words unless asked for detailed explanation`;

router.post("/plant/chat", async (req, res): Promise<void> => {
  const body = req.body as { message?: unknown; history?: unknown };
  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message || message.length > 2000) {
    res.status(400).json({ error: "message must be a non-empty string under 2000 characters" });
    return;
  }
  const rawHistory = Array.isArray(body.history) ? body.history : [];
  const history: ChatHistoryItem[] = rawHistory
    .filter((h): h is { role: "user" | "assistant"; content: string } =>
      typeof h === "object" && h !== null &&
      (h.role === "user" || h.role === "assistant") &&
      typeof h.content === "string"
    )
    .slice(0, 20);

  req.log.info({ messageLength: message.length }, "Plant AI chat request");

  const messages: { role: "system" | "user" | "assistant"; content: string }[] = [
    { role: "system", content: SYSTEM_PROMPT },
    ...history.map((h) => ({ role: h.role as "user" | "assistant", content: h.content })),
    { role: "user", content: message },
  ];

  const response = await openai.chat.completions.create({
    model: "gpt-5.1",
    max_completion_tokens: 600,
    messages,
  });

  const reply = response.choices[0]?.message?.content ?? "I couldn't generate a response. Please try again.";

  req.log.info({ replyLength: reply.length }, "Plant AI chat response generated");
  res.json({ response: reply });
});

export default router;
