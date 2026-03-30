import { Node } from "../types";
import { enrichNodeWithEuropeana } from "./europeana";
import { enrichNodeWithOpenLibrary } from "./openlibrary";
import { enrichNodeWithDBpedia } from "./dbpedia";

export async function enrichNode(node: Node): Promise<Node> {
  // Run enrichments in parallel
  const [europeanaData, openLibraryData, dbpediaData] = await Promise.all([
    enrichNodeWithEuropeana(node),
    enrichNodeWithOpenLibrary(node),
    enrichNodeWithDBpedia(node)
  ]);

  // Merge data, prioritizing Europeana for images, then Open Library
  let imageUrl = europeanaData.imageUrl || openLibraryData.imageUrl || node.imageUrl;
  let sourceUrl = europeanaData.sourceUrl || openLibraryData.sourceUrl || dbpediaData.sourceUrl || node.sourceUrl;
  let sourceName = node.sourceName;

  if (europeanaData.sourceUrl) sourceName = "Europeana";
  else if (openLibraryData.sourceUrl) sourceName = "Open Library";
  else if (dbpediaData.sourceUrl) sourceName = "DBpedia";

  return {
    ...node,
    imageUrl,
    sourceUrl,
    sourceName
  };
}

export async function enrichGraph(nodes: Node[]): Promise<Node[]> {
  // Enrich all nodes in parallel
  return Promise.all(nodes.map(node => enrichNode(node)));
}
