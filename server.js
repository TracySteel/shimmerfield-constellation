import express from 'express';
import { readFileSync, watchFile } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3007;

app.use(express.static(join(__dirname, 'public')));

let graph = { nodes: [], edges: [] };

const GRAPH_FILE = join(__dirname, 'data', 'graph.json');

function loadGraph() {
  try {
    const raw = readFileSync(GRAPH_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    if (parsed.nodes?.length > 0) {
      graph = parsed;
      console.log(`✨ Loaded ${graph.nodes.length} stars, ${graph.edges.length} connections`);
    }
  } catch (err) {
    console.error('✨ No graph data yet — run "npm run fetch" on the Mac Mini');
  }
}

loadGraph();
watchFile(GRAPH_FILE, { interval: 10000 }, loadGraph);

app.get('/api/graph', (_req, res) => res.json(graph));

app.get('/api/stats', (_req, res) => {
  const types = {};
  for (const n of graph.nodes) {
    types[n.type] = (types[n.type] || 0) + 1;
  }
  res.json({ nodes: graph.nodes.length, edges: graph.edges.length, types });
});

app.listen(PORT, () => {
  console.log('');
  console.log('  🌌 Shimmer Field Constellation');
  console.log(`  ✨ http://localhost:${PORT}`);
  console.log('  💖🐰🪱✨🩵🐱🦦🌀');
  console.log('');
});
