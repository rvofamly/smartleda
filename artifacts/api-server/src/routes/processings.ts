import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db, agentsTable, processingsTable } from "@workspace/db";
import { openai } from "@workspace/integrations-openai-ai-server";
import {
  CreateProcessingBody,
  GetProcessingParams,
  DeleteProcessingParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/processings", async (req, res): Promise<void> => {
  const processings = await db
    .select()
    .from(processingsTable)
    .orderBy(desc(processingsTable.createdAt));
  res.json(processings);
});

router.post("/processings", async (req, res): Promise<void> => {
  const parsed = CreateProcessingBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [agent] = await db.select().from(agentsTable).where(eq(agentsTable.id, parsed.data.agentId));
  if (!agent) {
    res.status(404).json({ error: "Agent not found" });
    return;
  }

  const systemPrompt = `${agent.systemPrompt}

OUTPUTFORMAT:
${agent.outputFormat}

Du er en dansk medicinsk assistent. Alle svar skal være på dansk. Følg altid det angivne outputformat præcist.`;

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  let fullOutput = "";

  try {
    const stream = await openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 8192,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: parsed.data.inputNotes },
      ],
      stream: true,
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content;
      if (content) {
        fullOutput += content;
        res.write(`data: ${JSON.stringify({ content })}\n\n`);
      }
    }

    const [processing] = await db.insert(processingsTable).values({
      agentId: parsed.data.agentId,
      agentName: agent.name,
      inputNotes: parsed.data.inputNotes,
      outputText: fullOutput,
    }).returning();

    res.write(`data: ${JSON.stringify({ done: true, processingId: processing.id })}\n\n`);
  } catch (err) {
    req.log.error({ err }, "Error processing notes");
    res.write(`data: ${JSON.stringify({ error: "Processing failed" })}\n\n`);
  }

  res.end();
});

router.get("/processings/:id", async (req, res): Promise<void> => {
  const params = GetProcessingParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [processing] = await db
    .select()
    .from(processingsTable)
    .where(eq(processingsTable.id, params.data.id));
  if (!processing) {
    res.status(404).json({ error: "Processing not found" });
    return;
  }
  res.json(processing);
});

router.delete("/processings/:id", async (req, res): Promise<void> => {
  const params = DeleteProcessingParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [processing] = await db
    .delete(processingsTable)
    .where(eq(processingsTable.id, params.data.id))
    .returning();
  if (!processing) {
    res.status(404).json({ error: "Processing not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
