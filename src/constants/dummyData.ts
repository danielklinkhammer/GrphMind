import { KnowledgeGraphData } from "../types";

export const INITIAL_GRAPH_DATA: KnowledgeGraphData = {
  topic: "The Italian Renaissance",
  graph_summary: "The Italian Renaissance was a period of great cultural change and achievement that began in Italy during the 14th century and lasted until the 16th century, marking the transition from the Middle Ages to Modernity.",
  clusters: [
    {
      name: "Main Figures",
      description: "The polymaths and artists who defined the era's creative output.",
      nodes: ["leonardo", "michelangelo", "raphael", "donatello"]
    },
    {
      name: "Key Artworks",
      description: "Masterpieces that revolutionized perspective, anatomy, and expression.",
      nodes: ["mona_lisa", "david", "school_of_athens", "sistine_chapel"]
    },
    {
      name: "Historical Context",
      description: "The cities and families that provided the patronage and environment for the Renaissance.",
      nodes: ["florence", "medici", "rome", "humanism"]
    }
  ],
  nodes: [
    {
      id: "leonardo",
      label: "Leonardo da Vinci",
      type: "person",
      description: "A true Renaissance man, Leonardo was a painter, sculptor, architect, musician, scientist, mathematician, engineer, inventor, anatomist, geologist, cartographer, botanist, and writer.",
      importance: 10,
      imageUrl: "https://picsum.photos/seed/leonardo/400/400",
      sourceName: "Wikipedia",
      sourceUrl: "https://en.wikipedia.org/wiki/Leonardo_da_Vinci"
    },
    {
      id: "michelangelo",
      label: "Michelangelo",
      type: "person",
      description: "An Italian sculptor, painter, architect, and poet of the High Renaissance born in the Republic of Florence, who exerted an unparalleled influence on the development of Western art.",
      importance: 10,
      imageUrl: "https://picsum.photos/seed/michelangelo/400/400",
      sourceName: "Wikipedia",
      sourceUrl: "https://en.wikipedia.org/wiki/Michelangelo"
    },
    {
      id: "raphael",
      label: "Raphael",
      type: "person",
      description: "An Italian painter and architect of the High Renaissance. His work is admired for its clarity of form, ease of composition, and visual achievement of the Neoplatonic ideal of human grandeur.",
      importance: 9,
      imageUrl: "https://picsum.photos/seed/raphael/400/400"
    },
    {
      id: "donatello",
      label: "Donatello",
      type: "person",
      description: "An Italian sculptor of the Renaissance. Born in Florence, he studied classical sculpture and used this to develop a complete Renaissance style in sculpture.",
      importance: 8,
      imageUrl: "https://picsum.photos/seed/donatello/400/400"
    },
    {
      id: "mona_lisa",
      label: "Mona Lisa",
      type: "artwork",
      description: "A half-length portrait painting by Leonardo da Vinci. Considered an archetypal masterpiece of the Italian Renaissance, it has been described as 'the best known, the most visited, the most written about, the most sung about, the most parodied work of art in the world'.",
      importance: 9,
      imageUrl: "https://picsum.photos/seed/monalisa/400/400"
    },
    {
      id: "david",
      label: "David",
      type: "artwork",
      description: "A masterpiece of Renaissance sculpture, created in marble between 1501 and 1504 by the Italian artist Michelangelo. David is a 5.17-metre marble statue of the Biblical figure David, a favoured subject in the art of Florence.",
      importance: 9,
      imageUrl: "https://picsum.photos/seed/david/400/400"
    },
    {
      id: "school_of_athens",
      label: "The School of Athens",
      type: "artwork",
      description: "A fresco by the Italian Renaissance artist Raphael. It was painted between 1509 and 1511 as a part of Raphael's commission to decorate the rooms now known as the Stanze di Raffaello, in the Apostolic Palace in the Vatican.",
      importance: 8,
      imageUrl: "https://picsum.photos/seed/athens/400/400"
    },
    {
      id: "sistine_chapel",
      label: "Sistine Chapel Ceiling",
      type: "artwork",
      description: "Painted by Michelangelo between 1508 and 1512, is a cornerstone of High Renaissance art.",
      importance: 9,
      imageUrl: "https://picsum.photos/seed/sistine/400/400"
    },
    {
      id: "florence",
      label: "Florence",
      type: "location",
      description: "The birthplace of the Renaissance, Florence was a center of medieval European trade and finance and one of the wealthiest cities of that era.",
      importance: 8,
      imageUrl: "https://picsum.photos/seed/florence/400/400"
    },
    {
      id: "medici",
      label: "House of Medici",
      type: "concept",
      description: "An Italian banking family and political dynasty that first began to gather prominence under Cosimo de' Medici in the Republic of Florence during the first half of the 15th century.",
      importance: 9
    },
    {
      id: "rome",
      label: "Rome",
      type: "location",
      description: "The center of the High Renaissance, where the Popes commissioned great works of art and architecture.",
      importance: 7
    },
    {
      id: "humanism",
      label: "Renaissance Humanism",
      type: "concept",
      description: "A revival in the study of classical antiquity, at first in Italy and then spreading across Western Europe in the 14th, 15th, and 16th centuries.",
      importance: 8
    }
  ],
  edges: [
    { source: "leonardo", target: "mona_lisa", relation: "created_by" },
    { source: "michelangelo", target: "david", relation: "created_by" },
    { source: "michelangelo", target: "sistine_chapel", relation: "created_by" },
    { source: "raphael", target: "school_of_athens", relation: "created_by" },
    { source: "leonardo", target: "florence", relation: "located_in" },
    { source: "michelangelo", target: "florence", relation: "located_in" },
    { source: "donatello", target: "florence", relation: "located_in" },
    { source: "medici", target: "florence", relation: "located_in" },
    { source: "medici", target: "leonardo", relation: "patron_of" },
    { source: "medici", target: "michelangelo", relation: "patron_of" },
    { source: "humanism", target: "leonardo", relation: "influenced" },
    { source: "humanism", target: "michelangelo", relation: "influenced" },
    { source: "rome", target: "michelangelo", relation: "located_in" },
    { source: "rome", target: "raphael", relation: "located_in" }
  ]
};
