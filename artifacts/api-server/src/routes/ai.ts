import { Router, type IRouter } from "express";
import { openai } from "@workspace/integrations-openai-ai-server";
import { ExplainLegalConceptBody } from "@workspace/api-zod";

const router: IRouter = Router();

// POST /ai/explain
router.post("/explain", async (req, res) => {
  try {
    const body = ExplainLegalConceptBody.parse(req.body);

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    const systemPrompt = `You are an expert law professor helping a law student understand legal concepts. 
    Provide clear, concise, and academically accurate explanations. 
    Structure your response with:
    1. A brief definition
    2. Key elements or components
    3. A real-world example or landmark case if applicable
    4. Why it matters for law students
    Use plain language while maintaining legal precision.`;

    const userMessage = body.context
      ? `Please explain the legal concept of "${body.concept}" in the context of: ${body.context}`
      : `Please explain the legal concept of "${body.concept}"`;

    const stream = await openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 8192,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userMessage },
      ],
      stream: true,
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content;
      if (content) {
        res.write(`data: ${JSON.stringify({ content })}\n\n`);
      }
    }

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (error) {
    console.error("AI explain error:", error);
    if (!res.headersSent) {
      res.status(500).json({ error: "Failed to generate explanation" });
    }
  }
});

export default router;
