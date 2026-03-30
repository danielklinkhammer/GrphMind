import { GoogleGenAI, Type } from "@google/genai";
import { KnowledgeGraphData } from "../types";
import { enrichGraph } from "./enrichment";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 5, initialDelay = 2000): Promise<T> {
  let lastError: any;
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error: any) {
      lastError = error;
      
      // Improved rate limit detection
      const errorString = JSON.stringify(error);
      const isRateLimit = 
        error?.message?.includes('429') || 
        error?.status === 'RESOURCE_EXHAUSTED' ||
        errorString.includes('429') ||
        errorString.includes('RESOURCE_EXHAUSTED');
      
      if (isRateLimit && i < maxRetries - 1) {
        const delay = initialDelay * Math.pow(2, i);
        console.warn(`Rate limit hit. Retrying in ${delay}ms... (Attempt ${i + 1}/${maxRetries})`);
        await new Promise(resolve => setTimeout(resolve, delay));
        continue;
      }
      throw error;
    }
  }
  throw lastError;
}

export async function generateKnowledgeGraph(topic: string): Promise<KnowledgeGraphData> {
  const response = await withRetry(() => ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: `Generate a structured knowledge graph for the topic: "${topic}".`,
    config: {
      responseMimeType: "application/json",
      systemInstruction: `You are an AI system that generates interactive knowledge graphs.
Transform the user topic into a structured knowledge graph.
Identify relevant concepts, organize them into clusters, and create nodes and edges.
Nodes represent entities like people, artworks, concepts, locations, periods, movements, or technologies.
Edges represent relationships like created_by, influenced_by, belongs_to, located_in, part_of, or related_to.

Guidelines:
- Generate between 15 and 25 nodes.
- Create meaningful relationships.
- Ensure clusters represent meaningful themes (e.g., "Main Figures", "Key Works", "Historical Context").
- Assign an "importance" value (1-10) to each node based on its central role in the topic.
- Provide a short "graph_summary" explaining the relationships.`,
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          topic: { type: Type.STRING },
          graph_summary: { type: Type.STRING },
          clusters: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                description: { type: Type.STRING },
                nodes: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: ["name", "description", "nodes"],
            },
          },
          nodes: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                label: { type: Type.STRING },
                type: { type: Type.STRING },
                description: { type: Type.STRING },
                importance: { type: Type.NUMBER, description: "1-10 scale of importance" },
              },
              required: ["id", "label", "type", "description", "importance"],
            },
          },
          edges: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                source: { type: Type.STRING },
                target: { type: Type.STRING },
                relation: { type: Type.STRING },
              },
              required: ["source", "target", "relation"],
            },
          },
        },
        required: ["topic", "clusters", "nodes", "edges", "graph_summary"],
      },
    },
  }));

  if (!response.text) {
    throw new Error("Failed to generate graph data");
  }

  const graphData = JSON.parse(response.text) as KnowledgeGraphData;
  
  // Enrich nodes with multiple data sources (Europeana, DBpedia, Open Library)
  const enrichedNodes = await enrichGraph(graphData.nodes);
  
  return {
    ...graphData,
    nodes: enrichedNodes
  };
}
