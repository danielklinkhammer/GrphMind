import { Node } from "../types";

const BASE_URL = "https://openlibrary.org/search.json";

export async function enrichNodeWithOpenLibrary(node: Node): Promise<Partial<Node>> {
  try {
    // Only search if it's likely a book or author
    const keywords = ["book", "author", "writer", "novel", "literature", "poem"];
    const isRelevant = keywords.some(k => node.type.toLowerCase().includes(k) || node.description.toLowerCase().includes(k));
    
    if (!isRelevant) return {};

    const query = encodeURIComponent(node.label);
    const url = `${BASE_URL}?q=${query}&limit=1`;
    
    const response = await fetch(url);
    if (!response.ok) return {};
    
    const data = await response.json();
    if (data.docs && data.docs.length > 0) {
      const doc = data.docs[0];
      const updates: Partial<Node> = {};
      
      if (doc.cover_i) {
        updates.imageUrl = `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg`;
      }
      
      if (doc.key) {
        updates.sourceUrl = `https://openlibrary.org${doc.key}`;
      }
      
      return updates;
    }
  } catch (error) {
    console.error(`Error enriching node ${node.label} with Open Library:`, error);
  }
  return {};
}
