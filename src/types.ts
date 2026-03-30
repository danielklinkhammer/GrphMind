export interface Node {
  id: string;
  label: string;
  type: string;
  description: string;
  imageUrl?: string;
  sourceUrl?: string;
  sourceName?: string;
  importance?: number; // 1-10 scale
}

export interface Edge {
  source: string;
  target: string;
  relation: string;
}

export interface Cluster {
  name: string;
  description: string;
  nodes: string[];
}

export interface KnowledgeGraphData {
  topic: string;
  clusters: Cluster[];
  nodes: Node[];
  edges: Edge[];
  graph_summary: string;
}
