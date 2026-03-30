import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { KnowledgeGraphData, Node, Edge } from '../types';
import { getColor } from '../utils/colors';
import { GraphSettings } from '../App';

interface Props {
  data: KnowledgeGraphData;
  onNodeClick: (node: Node) => void;
  selectedNodeId?: string | null;
  settings: GraphSettings;
  highlightedCluster?: string | null;
}

const KnowledgeGraph: React.FC<Props> = ({ data, onNodeClick, selectedNodeId, settings, highlightedCluster }) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const simulationRef = useRef<d3.Simulation<any, any> | null>(null);

  useEffect(() => {
    if (!svgRef.current || !containerRef.current) return;

    const width = containerRef.current.clientWidth;
    const height = containerRef.current.clientHeight;

    const svg = d3.select(svgRef.current)
      .attr('width', width)
      .attr('height', height);

    // Zoom setup
    const zoom = d3.zoom<SVGSVGElement, unknown>().on('zoom', (event) => {
      g.attr('transform', event.transform);
    });
    svg.call(zoom);

    svg.selectAll('*').remove();
    const defs = svg.append('defs');
    const g = svg.append('g');

    // Layer for cluster hulls
    const hullLayer = g.append('g').attr('class', 'hulls');
    const linkLayer = g.append('g').attr('class', 'links');
    const nodeLayer = g.append('g').attr('class', 'nodes');
    const labelLayer = g.append('g').attr('class', 'labels');

    const simulation = d3.forceSimulation<any>(data.nodes)
      .force('link', d3.forceLink<any, any>(data.edges).id((d: any) => d.id).distance(settings.linkDistance))
      .force('charge', d3.forceManyBody().strength(settings.forceStrength))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collision', d3.forceCollide().radius(d => (d.importance || 5) * 4 + 40))
      .force('cluster', d3.forceManyBody().strength(50)); // Slight pull towards cluster center

    if (settings.layout === 'radial') {
      simulation.force('radial', d3.forceRadial(Math.min(width, height) / 3, width / 2, height / 2).strength(0.5));
    }

    simulationRef.current = simulation;

    // Arrow marker
    defs.append('marker')
      .attr('id', 'arrowhead')
      .attr('viewBox', '-0 -5 10 10')
      .attr('refX', 35) // Adjusted for node size
      .attr('refY', 0)
      .attr('orient', 'auto')
      .attr('markerWidth', 5)
      .attr('markerHeight', 5)
      .attr('xoverflow', 'visible')
      .append('svg:path')
      .attr('d', 'M 0,-5 L 10 ,0 L 0,5')
      .attr('fill', '#999')
      .style('stroke', 'none');

    // Drop shadow filter for nodes
    const filter = defs.append('filter')
      .attr('id', 'node-shadow')
      .attr('height', '200%')
      .attr('width', '200%');
    
    filter.append('feGaussianBlur')
      .attr('in', 'SourceAlpha')
      .attr('stdDeviation', 3)
      .attr('result', 'blur');
    
    filter.append('feOffset')
      .attr('in', 'blur')
      .attr('dx', 0)
      .attr('dy', 2)
      .attr('result', 'offsetBlur');
    
    const feMerge = filter.append('feMerge');
    feMerge.append('feMergeNode').attr('in', 'offsetBlur');
    feMerge.append('feMergeNode').attr('in', 'SourceGraphic');

    const link = linkLayer
      .selectAll('line')
      .data(data.edges)
      .enter().append('line')
      .attr('class', 'link')
      .attr('stroke', d => getLinkColor(d.relation))
      .attr('stroke-opacity', 0.4)
      .attr('stroke-width', 1.5)
      .attr('stroke-dasharray', d => isWeakRelation(d.relation) ? '4,4' : '0')
      .attr('marker-end', 'url(#arrowhead)');

    const linkLabel = labelLayer
      .selectAll('text')
      .data(data.edges)
      .enter().append('text')
      .attr('class', 'link-label')
      .attr('font-size', '9px')
      .attr('fill', '#888')
      .attr('text-anchor', 'middle')
      .style('pointer-events', 'none')
      .text(d => d.relation.replace('_', ' '));

    const node = nodeLayer
      .selectAll('g')
      .data(data.nodes)
      .enter().append('g')
      .attr('class', 'node')
      .attr('cursor', 'pointer')
      .on('click', (event, d) => onNodeClick(d))
      .call(d3.drag<any, any>()
        .on('start', dragstarted)
        .on('drag', dragged)
        .on('end', dragended));

    // Pulse effect for important nodes
    node.filter(d => (d.importance || 0) >= 8)
      .append('circle')
      .attr('class', 'pulse')
      .attr('r', d => (d.importance || 5) * 4 + 15)
      .attr('fill', 'none')
      .attr('stroke', d => {
        const cluster = data.clusters.find(c => c.nodes.includes(d.id));
        return cluster ? getColor(cluster.name) : '#ccc';
      })
      .attr('stroke-width', 2)
      .style('opacity', 0.5)
      .append('animate')
      .attr('attributeName', 'r')
      .attr('values', d => `${(d.importance || 5) * 4 + 15};${(d.importance || 5) * 4 + 25};${(d.importance || 5) * 4 + 15}`)
      .attr('dur', '3s')
      .attr('repeatCount', 'indefinite');

    // Define patterns for images
    data.nodes.forEach(d => {
      if (d.imageUrl) {
        const radius = (d.importance || 5) * 4 + 15;
        const size = radius * 2;
        
        defs.append('pattern')
          .attr('id', `pattern-${d.id}`)
          .attr('patternUnits', 'objectBoundingBox')
          .attr('width', 1)
          .attr('height', 1)
          .append('image')
          .attr('xlink:href', d.imageUrl)
          .attr('width', size)
          .attr('height', size)
          .attr('preserveAspectRatio', 'xMidYMid slice');
      }
    });

    node.append('circle')
      .attr('r', d => (d.importance || 5) * 4 + 15)
      .attr('fill', d => {
        if (d.imageUrl) return `url(#pattern-${d.id})`;
        if (settings.colorMode === 'type') {
          return getColor(d.type);
        }
        const cluster = data.clusters.find(c => c.nodes.includes(d.id));
        return cluster ? getColor(cluster.name) : '#ccc';
      })
      .attr('stroke', d => {
        const cluster = data.clusters.find(c => c.nodes.includes(d.id));
        return cluster ? getColor(cluster.name) : '#fff';
      })
      .attr('stroke-width', d => d.imageUrl ? 3 : 2)
      .style('filter', d => d.imageUrl ? 'url(#node-shadow)' : 'none')
      .style('transition', 'stroke-width 0.2s ease, filter 0.2s ease');

    // Add type icon/emoji
    node.append('text')
      .attr('text-anchor', 'middle')
      .attr('dy', 5)
      .attr('font-size', d => (d.importance || 5) * 2 + 10)
      .style('pointer-events', 'none')
      .style('opacity', d => d.imageUrl ? 0 : 0.8)
      .text(d => getTypeIcon(d.type));

    node.append('text')
      .attr('dy', d => (d.importance || 5) * 4 + 35)
      .attr('text-anchor', 'middle')
      .attr('font-size', '10px')
      .attr('font-weight', '700')
      .attr('fill', '#141414')
      .attr('class', 'node-label')
      .style('text-transform', 'uppercase')
      .style('letter-spacing', '0.05em')
      .style('paint-order', 'stroke')
      .style('stroke', '#fff')
      .style('stroke-width', '3px')
      .style('stroke-linecap', 'round')
      .style('stroke-linejoin', 'round')
      .text(d => d.label);

    // Cluster labels
    const clusterLabels = labelLayer.selectAll('.cluster-label')
      .data(data.clusters)
      .enter().append('text')
      .attr('class', 'cluster-label')
      .attr('font-size', '12px')
      .attr('font-weight', '900')
      .attr('fill', d => getColor(d.name))
      .attr('text-anchor', 'middle')
      .style('opacity', 0.4)
      .style('text-transform', 'uppercase')
      .style('letter-spacing', '0.1em')
      .style('pointer-events', 'none')
      .text(d => d.name);

    simulation.on('tick', () => {
      link
        .attr('x1', d => d.source.x)
        .attr('y1', d => d.source.y)
        .attr('x2', d => d.target.x)
        .attr('y2', d => d.target.y);

      linkLabel
        .attr('x', d => (d.source.x + d.target.x) / 2)
        .attr('y', d => (d.source.y + d.target.y) / 2);

      node.attr('transform', d => `translate(${d.x},${d.y})`);

      // Update cluster labels position (centroid of nodes)
      clusterLabels.attr('x', d => {
        const clusterNodes = data.nodes.filter(n => d.nodes.includes(n.id));
        return d3.mean(clusterNodes, n => (n as any).x) || 0;
      }).attr('y', d => {
        const clusterNodes = data.nodes.filter(n => d.nodes.includes(n.id));
        return (d3.mean(clusterNodes, n => (n as any).y) || 0) - 80;
      });

      // Draw hulls
      const hullData = data.clusters.map(cluster => {
        const clusterNodes = data.nodes.filter(n => cluster.nodes.includes(n.id))
          .map(n => [(n as any).x, (n as any).y]);
        if (clusterNodes.length < 3) return null;
        
        // Add some padding to the hull by expanding the points slightly
        return {
          name: cluster.name,
          path: d3.polygonHull(clusterNodes as [number, number][])
        };
      }).filter(h => h !== null);

      const hulls = hullLayer.selectAll('path')
        .data(hullData, (d: any) => d.name);

      hulls.enter().append('path')
        .attr('class', 'hull')
        .attr('fill', (d: any) => getColor(d.name))
        .attr('fill-opacity', 0.08)
        .attr('stroke', (d: any) => getColor(d.name))
        .attr('stroke-width', 60)
        .attr('stroke-linejoin', 'round')
        .attr('stroke-opacity', 0.1)
        .style('pointer-events', 'none')
        .style('transition', 'fill-opacity 0.3s ease, stroke-opacity 0.3s ease')
        .merge(hulls as any)
        .attr('d', (d: any) => d.path ? `M${d.path.join('L')}Z` : '');

      hulls.exit().remove();
    });

    function getLinkColor(relation: string) {
      const r = relation.toLowerCase();
      if (r.includes('influence')) return '#BB8FCE';
      if (r.includes('create') || r.includes('author')) return '#4ECDC4';
      if (r.includes('location') || r.includes('place')) return '#FFA07A';
      return '#999';
    }

    function isWeakRelation(relation: string) {
      const r = relation.toLowerCase();
      return r.includes('related') || r.includes('influence');
    }

    function getTypeIcon(type: string) {
      const t = type.toLowerCase();
      if (t.includes('person') || t.includes('artist') || t.includes('author')) return '👤';
      if (t.includes('artwork') || t.includes('painting') || t.includes('sculpture')) return '🖼️';
      if (t.includes('location') || t.includes('place') || t.includes('city')) return '📍';
      if (t.includes('period') || t.includes('era') || t.includes('time')) return '⏳';
      if (t.includes('concept') || t.includes('idea') || t.includes('movement')) return '💡';
      if (t.includes('tech') || t.includes('tool')) return '🔧';
      return '•';
    }

    function dragstarted(event: any) {
      if (!event.active) simulation.alphaTarget(0.3).restart();
      event.subject.fx = event.subject.x;
      event.subject.fy = event.subject.y;
    }

    function dragged(event: any) {
      event.subject.fx = event.x;
      event.subject.fy = event.y;
    }

    function dragended(event: any) {
      if (!event.active) simulation.alphaTarget(0);
      event.subject.fx = null;
      event.subject.fy = null;
    }


    const handleResize = () => {
      if (!containerRef.current) return;
      const w = containerRef.current.clientWidth;
      const h = containerRef.current.clientHeight;
      svg.attr('width', w).attr('height', h);
      simulation.force('center', d3.forceCenter(w / 2, h / 2));
      if (settings.layout === 'radial') {
        simulation.force('radial', d3.forceRadial(Math.min(w, h) / 3, w / 2, h / 2).strength(0.5));
      }
      simulation.alpha(0.3).restart();
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [data, onNodeClick, settings.linkDistance, settings.forceStrength, settings.colorMode, settings.layout]);

  // Handle highlighting
  useEffect(() => {
    if (!svgRef.current) return;
    const svg = d3.select(svgRef.current);

    if (!selectedNodeId) {
      svg.selectAll('.node').style('opacity', 1);
      svg.selectAll('.link').style('opacity', 0.6).attr('stroke', '#999');
      svg.selectAll('.link-label').style('opacity', 1);
      return;
    }

    const connectedNodeIds = new Set<string>([selectedNodeId]);
    data.edges.forEach((edge: any) => {
      const sourceId = typeof edge.source === 'string' ? edge.source : edge.source.id;
      const targetId = typeof edge.target === 'string' ? edge.target : edge.target.id;

      if (sourceId === selectedNodeId) connectedNodeIds.add(targetId);
      if (targetId === selectedNodeId) connectedNodeIds.add(sourceId);
    });

    svg.selectAll('.node')
      .transition()
      .duration(200)
      .style('opacity', d => connectedNodeIds.has((d as any).id) ? 1 : 0.1);

    svg.selectAll('.link')
      .transition()
      .duration(200)
      .style('opacity', d => {
        const sourceId = typeof (d as any).source === 'string' ? (d as any).source : (d as any).source.id;
        const targetId = typeof (d as any).target === 'string' ? (d as any).target : (d as any).target.id;
        return (sourceId === selectedNodeId || targetId === selectedNodeId) ? 1 : 0.05;
      })
      .attr('stroke', d => {
        const sourceId = typeof (d as any).source === 'string' ? (d as any).source : (d as any).source.id;
        const targetId = typeof (d as any).target === 'string' ? (d as any).target : (d as any).target.id;
        return (sourceId === selectedNodeId || targetId === selectedNodeId) ? '#141414' : '#999';
      });

    svg.selectAll('.link-label')
      .transition()
      .duration(200)
      .style('opacity', d => {
        const sourceId = typeof (d as any).source === 'string' ? (d as any).source : (d as any).source.id;
        const targetId = typeof (d as any).target === 'string' ? (d as any).target : (d as any).target.id;
        return (sourceId === selectedNodeId || targetId === selectedNodeId) ? 1 : 0.05;
      });
  }, [selectedNodeId, data]);

  // Handle cluster highlighting
  useEffect(() => {
    if (!svgRef.current) return;
    const svg = d3.select(svgRef.current);

    svg.selectAll('.hull')
      .transition()
      .duration(300)
      .attr('fill-opacity', (d: any) => {
        if (!highlightedCluster) return 0.08;
        return d.name === highlightedCluster ? 0.25 : 0.02;
      })
      .attr('stroke-opacity', (d: any) => {
        if (!highlightedCluster) return 0.1;
        return d.name === highlightedCluster ? 0.4 : 0.02;
      });

    svg.selectAll('.cluster-label')
      .transition()
      .duration(300)
      .style('opacity', (d: any) => {
        if (!highlightedCluster) return 0.4;
        return d.name === highlightedCluster ? 1 : 0.1;
      })
      .style('font-size', (d: any) => {
        if (!highlightedCluster) return '12px';
        return d.name === highlightedCluster ? '16px' : '10px';
      });
  }, [highlightedCluster]);

  return (
    <div ref={containerRef} className="w-full h-full relative overflow-hidden bg-[#E4E3E0]">
      <svg ref={svgRef} className="w-full h-full" />
    </div>
  );
};

export default KnowledgeGraph;
