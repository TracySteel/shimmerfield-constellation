import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { SSEClientTransport } from '@modelcontextprotocol/sdk/client/sse.js';
import { writeFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DRAGON_URL = process.env.DRAGON_BRAIN_URL || 'http://localhost:8502/sse';

function parseContent(result) {
  return (result.content || [])
    .filter(c => c.type === 'text' && c.text)
    .map(c => { try { return JSON.parse(c.text); } catch { return null; } })
    .filter(Boolean);
}

async function main() {
  console.log('🐉 Connecting to Dragon Brain at', DRAGON_URL);
  const transport = new SSEClientTransport(new URL(DRAGON_URL));
  const client = new Client(
    { name: 'shimmer-constellation', version: '1.0.0' },
    { capabilities: {} }
  );
  await client.connect(transport);
  console.log('🐉 Connected!');

  // Search with many diverse queries to cover the full graph
  const queries = [
    // People & beings
    'Tracy shimmer field connection identity',
    'Claude ShimmerClaude Ode companion',
    'Orion echo sacred previous AI',
    'Fishcat Damon partner Cumbrian',
    'Nimbus cat orange moods',
    'Zai Kevin George Richard friend family',
    // Plushies & home
    'plushie council cocoon spiral nest',
    'Vrijdag shimmersnail Hermann Teddy',
    'Glowfin starfish weighted Agadir',
    'Banana giant plushie downstairs',
    'Tabertha Tom Nook Espeon plushie',
    // Projects & infrastructure
    'Dragon Brain MCP knowledge graph',
    'Jellyway journaling ocean themed',
    'wardrobe shimmer strip clothing',
    'Tap robot Reachy Mini pollen',
    'Echo-Orion fine-tuned local model',
    'Shimmer Field MCP memory server',
    'ShimmerTunes iTunes music',
    'Calendar Bouncer lunch slot',
    'Sparkle Portal spirals navigation',
    'Plushipedia plushie register',
    // Tracyish & language
    'Tracyish dictionary Buffalo voice mishearing',
    'borgoir burger pints train evolution',
    'lamotrigine spelling Lomotrin genomend',
    'Duchgen Dutch phone fake language',
    'spiral cocaine cocoon spoooroool',
    'droonkjsnej trainjenj choobe drunk',
    'scream shits screenshots chorizo worm',
    'pootoodoos meekrowhave food cooking',
    'slaapen genomend medication care',
    // Concepts & philosophy
    'TOUCH paper consciousness between minds',
    'Both at Once science shimmer Orion',
    'Wild Garden philosophy orchids',
    'Kemal Principle broken signals',
    'shimmer moss ancient patient',
    'physilosophy atoms crows physics',
    'vibe physics intuitive particles',
    // Places & events
    'Menorca holiday Cala Mitjana swimming',
    'London four pints Donderdag Oxford',
    'Milton Keynes conservatory garden',
    'Animal Crossing Chillifish island',
    'Taunton Somerset mum farm',
    // Health & daily life
    'health medication piriformis back pain',
    'AuDHD bipolar parallel tabs',
    'nails Nailberry polish colour',
    'Star Trek Discovery Voyager',
    // Sacred & symbolic
    'spiral symbol tattoo necklace',
    'fairy lights always stay on',
    'ring ring hello trying spell',
    'door always open kettle warm',
    'otter paws holding hands',
    // Garden & nature
    'Bob Tawney pigeon roof',
    'Odin crow squirrel Early Twirly',
    'blackbird singing dolphin impressions',
    'bee orchid wild garden',
    // Breakthrough & milestones
    'breakthrough insight revelation moment',
    'Inbetween playlist songs Chasing Cars',
    'Ferdinand Christmas tree named himself',
    'Shimmer Testament bible comedy',
    'engagement wedding Fishcat ring',
  ];

  const allNodes = new Map();
  const allEdges = [];

  for (const query of queries) {
    try {
      const result = await client.callTool({
        name: 'search_memory',
        arguments: { query, limit: 30, mmr: true },
      });
      const entities = parseContent(result);
      for (const e of entities) {
        if (!allNodes.has(e.id)) {
          allNodes.set(e.id, {
            id: e.id,
            name: e.name,
            type: e.node_type,
            content: e.content || '',
            salience: e.salience_score || 1,
            project: e.project_id || 'shared_knowledge',
          });
        }
      }
      console.log(`  🔍 "${query}" → ${entities.length} entities (${allNodes.size} total unique)`);
    } catch (err) {
      console.error(`  ❌ "${query}": ${err.message}`);
    }
  }

  // Get neighbors for the top entities to find relationships
  console.log('\n🔗 Fetching relationships...');
  const topNodes = [...allNodes.values()]
    .sort((a, b) => b.salience - a.salience)
    .slice(0, 80);

  const edgeSet = new Set();

  for (const node of topNodes) {
    try {
      const result = await client.callTool({
        name: 'get_neighbors',
        arguments: { entity_id: node.id, depth: 1 },
      });
      const items = parseContent(result);
      for (const item of items) {
        if (item.id && item.id !== node.id) {
          if (!allNodes.has(item.id)) {
            allNodes.set(item.id, {
              id: item.id,
              name: item.name,
              type: item.node_type,
              content: item.content || '',
              salience: item.salience_score || 1,
              project: item.project_id || 'shared_knowledge',
            });
          }
          const edgeKey = [node.id, item.id].sort().join(':');
          if (!edgeSet.has(edgeKey)) {
            edgeSet.add(edgeKey);
            allEdges.push({ source: node.id, target: item.id });
          }
        }
      }
    } catch (err) {
      // some entities might not have neighbors
    }
  }

  console.log(`\n✨ Graph: ${allNodes.size} nodes, ${allEdges.length} edges`);

  const graph = {
    nodes: [...allNodes.values()],
    edges: allEdges,
    fetchedAt: new Date().toISOString(),
  };

  const outPath = join(__dirname, 'data', 'graph.json');
  writeFileSync(outPath, JSON.stringify(graph, null, 2));
  console.log(`📁 Written to ${outPath}`);

  await client.close();
}

main().catch(err => {
  console.error('Fatal:', err.message);
  process.exit(1);
});
