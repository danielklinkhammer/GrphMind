import { Node } from "../types";

const BASE_URL = "https://lookup.dbpedia.org/api/search";

export async function enrichNodeWithDBpedia(node: Node): Promise<Partial<Node>> {
  try {
    const query = encodeURIComponent(node.label);
    // Using format=json for the lookup API
    const url = `${BASE_URL}?query=${query}&format=json&limit=1`;
    
    const response = await fetch(url);
    if (!response.ok) return {};
    
    const data = await response.json();
    if (data.docs && data.docs.length > 0) {
      const doc = data.docs[0];
      const updates: Partial<Node> = {};
      
      // DBpedia lookup results often have a 'resource' field which is the URI
      if (doc.resource && doc.resource[0]) {
        updates.sourceUrl = doc.resource[0];
      }
      
      // Sometimes they have a thumbnail or we can try to find one
      // Note: DBpedia Lookup API structure can vary, but usually 'comment' is the description
      // and 'label' is the name.
      
      return updates;
    }
  } catch (error) {
    console.error(`Error enriching node ${node.label} with DBpedia:`, error);
  }
  return {};
}
