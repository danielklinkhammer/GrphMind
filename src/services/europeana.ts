import { Node } from "../types";

const EUROPEANA_API_KEY = process.env.VITE_EUROPEANA_API_KEY || "api2demo";
const BASE_URL = "https://api.europeana.eu/record/v2/search.json";

export async function enrichNodeWithEuropeana(node: Node): Promise<Partial<Node>> {
  try {
    const query = encodeURIComponent(node.label);
    const url = `${BASE_URL}?query=${query}&wskey=${EUROPEANA_API_KEY}&rows=1&media=true`;
    
    const response = await fetch(url);
    if (!response.ok) return {};
    
    const data = await response.json();
    if (data.items && data.items.length > 0) {
      const item = data.items[0];
      return {
        imageUrl: item.edmPreview ? item.edmPreview[0] : undefined,
        sourceUrl: item.guid || undefined
      };
    }
  } catch (error) {
    console.error(`Error enriching node ${node.label} with Europeana:`, error);
  }
  return {};
}

export async function enrichGraphWithEuropeana(nodes: Node[]): Promise<Node[]> {
  // This function is now redundant but kept for compatibility if needed
  return Promise.all(nodes.map(async node => ({ ...node, ...(await enrichNodeWithEuropeana(node)) })));
}
