import React, { useState, useEffect } from 'react';
import { Search, Info, Share2, Download, Layers, MessageSquare, X, Loader2, Settings2, ExternalLink, Menu, History, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import ReactMarkdown from 'react-markdown';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

import { getColor } from './utils/colors';
import KnowledgeGraph from './components/KnowledgeGraph';
import { generateKnowledgeGraph } from './services/gemini';
import { KnowledgeGraphData, Node } from './types';
import { INITIAL_GRAPH_DATA } from './constants/dummyData';

export interface GraphSettings {
  colorMode: 'cluster' | 'type';
  forceStrength: number;
  linkDistance: number;
  layout: 'compact' | 'standard' | 'loose' | 'radial';
}

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function App() {
  const [topic, setTopic] = useState('The Italian Renaissance');
  const [isLoading, setIsLoading] = useState(false);
  const [graphData, setGraphData] = useState<KnowledgeGraphData | null>(INITIAL_GRAPH_DATA);
  const [selectedNode, setSelectedNode] = useState<Node | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [settings, setSettings] = useState<GraphSettings>({
    colorMode: 'cluster',
    forceStrength: -600,
    linkDistance: 150,
    layout: 'standard'
  });
  const [showSettings, setShowSettings] = useState(false);
  const [highlightedCluster, setHighlightedCluster] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [history, setHistory] = useState<string[]>(() => {
    const saved = localStorage.getItem('graphmind_history');
    return saved ? JSON.parse(saved) : [];
  });

  // Update selectedNode if graphData changes (to keep enriched data)
  useEffect(() => {
    if (selectedNode && graphData) {
      const updatedNode = graphData.nodes.find(n => n.id === selectedNode.id);
      if (updatedNode) setSelectedNode(updatedNode);
    }
  }, [graphData]);

  useEffect(() => {
    localStorage.setItem('graphmind_history', JSON.stringify(history));
  }, [history]);

  const performSearch = async (searchTopic: string) => {
    if (!searchTopic.trim()) return;

    setIsLoading(true);
    setError(null);
    setSelectedNode(null);
    try {
      const data = await generateKnowledgeGraph(searchTopic);
      setGraphData(data);
      setTopic(searchTopic);
      
      // Update history
      setHistory(prev => {
        const filtered = prev.filter(h => h.toLowerCase() !== searchTopic.toLowerCase());
        return [searchTopic, ...filtered].slice(0, 10);
      });
    } catch (err: any) {
      console.error(err);
      const errorString = JSON.stringify(err);
      const isRateLimit = 
        err?.message?.includes('429') || 
        err?.status === 'RESOURCE_EXHAUSTED' ||
        errorString.includes('429') ||
        errorString.includes('RESOURCE_EXHAUSTED');

      if (isRateLimit) {
        setError('The AI is currently at its limit. Please wait a moment and try again.');
      } else {
        setError('Failed to generate knowledge graph. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    performSearch(topic);
  };

  const handleDownload = () => {
    if (!graphData) return;
    const blob = new Blob([JSON.stringify(graphData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `graphmind-${graphData.topic.toLowerCase().replace(/\s+/g, '-')}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleShare = async () => {
    if (!graphData) return;
    const text = `Check out this knowledge graph for "${graphData.topic}" on GraphMind!`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: 'GraphMind Knowledge Graph',
          text: text,
          url: window.location.href,
        });
      } else {
        await navigator.clipboard.writeText(`${text} ${window.location.href}`);
        alert('Link copied to clipboard!');
      }
    } catch (err) {
      console.error('Error sharing:', err);
    }
  };

  const LAYOUT_PRESETS = {
    compact: { forceStrength: -400, linkDistance: 80 },
    standard: { forceStrength: -600, linkDistance: 150 },
    loose: { forceStrength: -1000, linkDistance: 250 },
    radial: { forceStrength: -200, linkDistance: 100 },
  };

  const EXAMPLES = [
    "Renaissance Art in Italy",
    "Franz Kafka's Metamorphosis",
    "History of Jazz Music",
    "Quantum Mechanics Basics",
    "Ancient Egyptian Mythology",
    "Impressionism Movement",
    "The Silk Road History",
    "Artificial Intelligence Ethics"
  ];

  return (
    <div className="flex h-screen bg-[#E4E3E0] text-[#141414] font-sans overflow-hidden relative">
      {/* Sidebar Overlay for Mobile */}
      <AnimatePresence>
        {isSidebarOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsSidebarOpen(false)}
            className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40 lg:hidden"
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside className={cn(
        "fixed lg:relative w-80 h-full border-r border-[#141414] flex flex-col bg-[#E4E3E0] z-50 transition-transform duration-300 ease-in-out",
        isSidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
      )}>
        <div className="p-6 border-b border-[#141414] flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-serif italic mb-1">GraphMind</h1>
            <p className="text-[11px] uppercase tracking-wider opacity-50">Knowledge Explorer v1.0</p>
          </div>
          <button 
            onClick={() => setIsSidebarOpen(false)}
            className="lg:hidden p-2 hover:bg-black/5 rounded-full"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-8">
          <section>
            <h2 className="text-[11px] uppercase tracking-wider opacity-50 mb-4 font-serif italic">Explore Topic</h2>
            <form onSubmit={handleSearch} className="relative mb-4">
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Enter a topic..."
                className="w-full bg-transparent border-b border-[#141414] py-2 pr-8 focus:outline-none focus:border-opacity-100 placeholder:opacity-30"
              />
              <button 
                type="submit" 
                disabled={isLoading}
                className="absolute right-0 top-1/2 -translate-y-1/2 hover:scale-110 transition-transform disabled:opacity-30"
              >
                <Search size={18} />
              </button>
            </form>
            
            <div className="flex flex-wrap gap-2">
              {EXAMPLES.map((ex) => (
                <button
                  key={ex}
                  onClick={() => {
                    setTopic(ex);
                    performSearch(ex);
                  }}
                  disabled={isLoading}
                  className="text-[9px] px-2 py-1 border border-[#141414] border-opacity-10 hover:border-opacity-100 hover:bg-[#141414] hover:text-[#E4E3E0] transition-all opacity-60 hover:opacity-100 disabled:opacity-20 rounded-full"
                >
                  {ex}
                </button>
              ))}
            </div>
          </section>

          {history.length > 0 && (
            <section>
              <h2 className="text-[11px] uppercase tracking-wider opacity-50 mb-4 font-serif italic">Recent</h2>
              <div className="space-y-2">
                {history.map((h) => (
                  <button
                    key={h}
                    onClick={() => {
                      setTopic(h);
                      performSearch(h);
                    }}
                    disabled={isLoading}
                    className="flex items-center gap-2 text-xs w-full text-left hover:translate-x-1 transition-transform group disabled:opacity-30"
                  >
                    <History size={12} className="opacity-30 group-hover:opacity-100" />
                    <span className="truncate">{h}</span>
                  </button>
                ))}
              </div>
            </section>
          )}

          <section>
            <button 
              onClick={() => setShowSettings(!showSettings)}
              className="flex items-center gap-2 text-[11px] uppercase tracking-wider opacity-50 hover:opacity-100 transition-opacity font-serif italic"
            >
              <Settings2 size={14} />
              Appearance Settings
            </button>
            
            <AnimatePresence>
              {showSettings && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden pt-4 space-y-4"
                >
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase opacity-40 block">Layout Preset</label>
                    <div className="grid grid-cols-2 gap-2">
                      {(Object.keys(LAYOUT_PRESETS) as Array<keyof typeof LAYOUT_PRESETS>).map(preset => (
                        <button
                          key={preset}
                          onClick={() => setSettings(s => ({ 
                            ...s, 
                            layout: preset,
                            ...LAYOUT_PRESETS[preset]
                          }))}
                          className={cn(
                            "text-[10px] px-2 py-1 border border-[#141414] transition-all capitalize",
                            settings.layout === preset ? "bg-[#141414] text-[#E4E3E0]" : "opacity-40 hover:opacity-100"
                          )}
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] uppercase opacity-40 block">Color Mode</label>
                    <div className="flex gap-2">
                      {(['cluster', 'type'] as const).map(mode => (
                        <button
                          key={mode}
                          onClick={() => setSettings(s => ({ ...s, colorMode: mode }))}
                          className={cn(
                            "text-[10px] px-2 py-1 border border-[#141414] transition-all",
                            settings.colorMode === mode ? "bg-[#141414] text-[#E4E3E0]" : "opacity-40 hover:opacity-100"
                          )}
                        >
                          {mode}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <label className="text-[10px] uppercase opacity-40 block">Force Strength</label>
                      <span className="text-[10px] opacity-40">{settings.forceStrength}</span>
                    </div>
                    <input 
                      type="range" 
                      min="-1000" 
                      max="-100" 
                      step="50"
                      value={settings.forceStrength}
                      onChange={(e) => setSettings(s => ({ ...s, forceStrength: parseInt(e.target.value) }))}
                      className="w-full accent-[#141414]"
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <label className="text-[10px] uppercase opacity-40 block">Link Distance</label>
                      <span className="text-[10px] opacity-40">{settings.linkDistance}px</span>
                    </div>
                    <input 
                      type="range" 
                      min="50" 
                      max="300" 
                      step="10"
                      value={settings.linkDistance}
                      onChange={(e) => setSettings(s => ({ ...s, linkDistance: parseInt(e.target.value) }))}
                      className="w-full accent-[#141414]"
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </section>

          {graphData && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-8"
            >
              <section>
                <h2 className="text-[11px] uppercase tracking-wider opacity-50 mb-4 font-serif italic">Clusters</h2>
                <div className="space-y-3">
                  {graphData.clusters.map((cluster, i) => (
                    <div 
                      key={i} 
                      className="group cursor-default"
                      onMouseEnter={() => setHighlightedCluster(cluster.name)}
                      onMouseLeave={() => setHighlightedCluster(null)}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <div 
                          className="w-2 h-2 rounded-full" 
                          style={{ backgroundColor: getColor(cluster.name) }}
                        />
                        <span className={cn(
                          "text-sm font-medium transition-colors",
                          highlightedCluster === cluster.name ? "text-[#141414]" : "opacity-80"
                        )}>
                          {cluster.name}
                        </span>
                      </div>
                      <p className="text-xs opacity-60 leading-relaxed pl-4">{cluster.description}</p>
                    </div>
                  ))}
                </div>
              </section>

              <section>
                <h2 className="text-[11px] uppercase tracking-wider opacity-50 mb-4 font-serif italic">Summary</h2>
                <div className="text-xs leading-relaxed opacity-80 prose prose-sm prose-neutral">
                  <ReactMarkdown>{graphData.graph_summary}</ReactMarkdown>
                </div>
              </section>
            </motion.div>
          )}

          {error && (
            <div className="p-4 bg-red-50 border border-red-200 text-red-600 text-xs rounded">
              {error}
            </div>
          )}
        </div>

        <div className="p-6 border-t border-[#141414] text-[10px] opacity-40 flex justify-between">
          <span>POWERED BY GEMINI</span>
          <span>© 2026 GRAPHMIND</span>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 relative flex flex-col min-w-0">
        {/* Toolbar */}
        <header className="h-16 border-b border-[#141414] flex items-center justify-between px-4 lg:px-8 bg-[#E4E3E0] z-10">
          <div className="flex items-center gap-3 lg:gap-4">
            <button 
              onClick={() => setIsSidebarOpen(true)}
              className="lg:hidden p-2 hover:bg-black/5 rounded-md"
            >
              <Menu size={20} />
            </button>
            <span className="text-sm font-medium truncate max-w-[150px] sm:max-w-xs">
              {graphData ? `Topic: ${graphData.topic}` : 'Ready to explore'}
            </span>
            {isLoading && (
              <motion.div 
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
              >
                <Loader2 size={16} className="text-[#141414]" />
              </motion.div>
            )}
          </div>
          <div className="flex items-center gap-3 lg:gap-6">
            <button 
              onClick={handleShare}
              disabled={!graphData}
              className="opacity-50 hover:opacity-100 transition-opacity hidden sm:block disabled:opacity-10"
            >
              <Share2 size={18} />
            </button>
            <button 
              onClick={handleDownload}
              disabled={!graphData}
              className="opacity-50 hover:opacity-100 transition-opacity hidden sm:block disabled:opacity-10"
            >
              <Download size={18} />
            </button>
            <button 
              onClick={() => setShowSettings(!showSettings)}
              className={cn("opacity-50 hover:opacity-100 transition-opacity", showSettings && "opacity-100")}
            >
              <Layers size={18} />
            </button>
          </div>
        </header>

        {/* Graph Area */}
        <div className="flex-1 relative">
          {graphData ? (
            <KnowledgeGraph 
              data={graphData} 
              onNodeClick={setSelectedNode} 
              selectedNodeId={selectedNode?.id}
              settings={settings}
              highlightedCluster={highlightedCluster}
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center p-8 text-center bg-[#E4E3E0]">
              <div className="max-w-md space-y-6">
                <div className="w-16 h-16 bg-[#141414] rounded-full flex items-center justify-center mx-auto mb-6">
                  <Sparkles className="text-[#E4E3E0]" size={32} />
                </div>
                <h2 className="text-4xl font-serif italic">What will you explore today?</h2>
                <p className="opacity-50 text-sm leading-relaxed">
                  Enter any topic in the sidebar to generate a dynamic knowledge graph. 
                  Discover connections, explore history, and visualize complexity.
                </p>
                <div className="grid grid-cols-2 gap-4 pt-8">
                  <div className="p-4 border border-[#141414]/10 rounded-xl text-left space-y-2">
                    <div className="w-8 h-8 bg-black/5 rounded-lg flex items-center justify-center">
                      <Search size={16} />
                    </div>
                    <p className="text-[10px] uppercase font-bold opacity-30">Step 1</p>
                    <p className="text-xs font-medium">Search for a topic</p>
                  </div>
                  <div className="p-4 border border-[#141414]/10 rounded-xl text-left space-y-2">
                    <div className="w-8 h-8 bg-black/5 rounded-lg flex items-center justify-center">
                      <Layers size={16} />
                    </div>
                    <p className="text-[10px] uppercase font-bold opacity-30">Step 2</p>
                    <p className="text-xs font-medium">Interact with nodes</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Node Details Overlay */}
          <AnimatePresence mode="wait">
            {selectedNode && (
              <motion.div
                key={selectedNode.id}
                initial={{ opacity: 0, y: 20, x: 0, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, x: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, x: 0, scale: 0.95 }}
                transition={{ 
                  type: "spring",
                  stiffness: 300,
                  damping: 25
                }}
                className="absolute bottom-0 left-0 right-0 lg:bottom-auto lg:top-8 lg:right-8 lg:left-auto lg:w-80 bg-[#141414] text-[#E4E3E0] p-6 shadow-2xl z-30 max-h-[80vh] lg:max-h-[calc(100vh-4rem)] overflow-y-auto"
              >
                <button 
                  onClick={() => setSelectedNode(null)}
                  className="absolute top-4 right-4 opacity-50 hover:opacity-100 transition-opacity p-2"
                >
                  <X size={16} />
                </button>
                <div className="mb-6">
                  <span className="text-[10px] uppercase tracking-[0.2em] opacity-50 mb-2 block">{selectedNode.type}</span>
                  <h3 className="text-xl font-serif italic">{selectedNode.label}</h3>
                </div>

                {selectedNode.imageUrl && (
                  <div className="mb-6 aspect-video overflow-hidden bg-white/5 rounded-sm border border-white/10">
                    <img 
                      src={selectedNode.imageUrl} 
                      alt={selectedNode.label}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                )}

                <div className="text-sm leading-relaxed opacity-80 mb-6">
                  {selectedNode.description}
                </div>

                {selectedNode.sourceUrl && (
                  <div className="mb-6">
                    <a 
                      href={selectedNode.sourceUrl} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 text-[10px] uppercase tracking-wider text-emerald-400 hover:text-emerald-300 transition-colors"
                    >
                      View on {selectedNode.sourceName || 'External Source'}
                      <ExternalLink size={12} />
                    </a>
                  </div>
                )}
                <div className="pt-6 border-t border-white/10">
                  <h4 className="text-[10px] uppercase tracking-wider opacity-40 mb-3">Cluster Information</h4>
                  {graphData.clusters.find(c => c.nodes.includes(selectedNode.id)) && (
                    <div className="mb-4">
                      <div className="flex items-center gap-2 mb-1">
                        <div 
                          className="w-2 h-2 rounded-full" 
                          style={{ backgroundColor: getColor(graphData.clusters.find(c => c.nodes.includes(selectedNode.id))!.name) }}
                        />
                        <span className="text-xs font-medium">{graphData.clusters.find(c => c.nodes.includes(selectedNode.id))!.name}</span>
                      </div>
                      <p className="text-[11px] opacity-60 italic">
                        {graphData.clusters.find(c => c.nodes.includes(selectedNode.id))!.description}
                      </p>
                    </div>
                  )}
                  
                  <h4 className="text-[10px] uppercase tracking-wider opacity-40 mb-3">Related Connections</h4>
                  <div className="space-y-2">
                    {graphData?.edges
                      .filter(e => e.source === selectedNode.id || e.target === selectedNode.id)
                      .map((edge, i) => {
                        const otherNodeId = edge.source === selectedNode.id ? edge.target : edge.source;
                        const otherNode = graphData.nodes.find(n => n.id === otherNodeId);
                        return (
                          <div key={i} className="flex items-center justify-between text-[11px]">
                            <span className="opacity-50 italic">{edge.relation.replace('_', ' ')}</span>
                            <span className="font-medium">{otherNode?.label}</span>
                          </div>
                        );
                      })}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
