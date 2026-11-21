import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

const { version } = JSON.parse(await readFile(new URL('plugin.json', import.meta.url), 'utf8'));
const mimeType = 'text/html;profile=mcp-app';
const sampleUri = 'ui://ugc-audio-card/sound-50419.html';
const resultsUri = 'ui://ugc-audio-card/results-v2.html';
const previousResultsUri = 'ui://ugc-audio-card/results-v1.html';
const ossOrigin = 'https://oss.xiaomol444.xyz';
const musicOrigin = 'https://music.163.com';
const assetOrigin = 'https://tool.xiaomol444.xyz';
const assetIdPattern = '^(sound|effect|bgm):[0-9]{1,12}$';
const assetId = new RegExp(assetIdPattern, 'u');
const locales = ['zh-CN', 'zh-TW', 'en-US', 'ja-JP', 'ru-RU'];
const audioUrl = `${ossOrigin}/ugc-tool-data/SoundEffectPlayer/audio/50419.mp3`;
const [sampleTemplate, resultsTemplate, styles, script] = await Promise.all(
  ['card.html', 'results.html', 'dist/results.css', 'dist/results.js'].map(name => readFile(new URL(name, import.meta.url), 'utf8')),
);
const sampleHtml = sampleTemplate.replace('AUDIO_URL_PLACEHOLDER', audioUrl);
const resultsHtml = resultsTemplate.replace('/* RESULTS_STYLE */', () => styles)
  .replace('/* RESULTS_SCRIPT */', () => script.replace(/<\/script/giu, '<\\/script'));

function inlineTool(uri, descriptor) {
  return {
    ...descriptor,
    annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
    _meta: {
      ui: { resourceUri: uri },
      'openai/ui': { preferredModelDisplayMode: 'inline' },
      'openai/outputTemplate': uri,
    },
  };
}

const sampleTool = inlineTool(resultsUri, {
  name: 'show_audio_50419',
  title: '播放千星奇域音效 50419',
  description: 'Run the single-asset sound:50419 playback self-test. For normal search results, use show_asset_cards.',
  inputSchema: { type: 'object', properties: {}, additionalProperties: false },
});
const resultsTool = inlineTool(resultsUri, {
  name: 'show_asset_cards',
  title: '展示千星奇域素材卡片',
  description: 'Render ordered asset results from the local ugc-asset-search Skill as inline sound, effect and BGM cards. Supply actual resource IDs from the local Skill; this tool only looks up selected IDs and never searches or downloads media.',
  inputSchema: {
    type: 'object', required: ['assets'], additionalProperties: false,
    properties: {
      assets: {
        type: 'array', minItems: 1, maxItems: 50,
        items: {
          type: 'object', required: ['id'], additionalProperties: false,
          properties: {
            id: { type: 'string', pattern: assetIdPattern },
            reason: { type: 'string', maxLength: 300 },
            matchType: { enum: ['feature', 'suggestion'] },
            audioMatch: { type: 'boolean' },
          },
        },
      },
      locale: { enum: locales, description: 'Language for asset metadata and card controls. Defaults to the computer language.' },
    },
  },
  outputSchema: {
    type: 'object', required: ['items', 'missingIds'],
    properties: {
      items: { type: 'array', items: { type: 'object' } },
      missingIds: { type: 'array', items: { type: 'string' } },
      locale: { enum: locales },
    },
  },
});

function readCards(input) {
  const assets = input?.assets;
  if (!Array.isArray(assets) || !assets.length || assets.length > 50
    || assets.some(item => typeof item?.id !== 'string' || !assetId.test(item.id))
    || (input.locale !== undefined && !locales.includes(input.locale))) {
    throw { code: -32602, message: 'Expected one to fifty valid resource IDs and a supported locale' };
  }
  const selected = assets.map(({ id, reason, matchType, audioMatch }) => ({
    id, reason: typeof reason === 'string' ? reason.slice(0, 300) : undefined,
    matchType: matchType === 'suggestion' ? matchType : undefined,
    audioMatch: audioMatch === true,
  }));
  const locale = input.locale;
  const bundledSkill = new URL('./skills/ugc-asset-search/scripts/search.mjs', import.meta.url);
  const repositorySkill = new URL('../../skills/ugc-asset-search/scripts/search.mjs', import.meta.url);
  const skill = [bundledSkill, repositorySkill].find(candidate => existsSync(candidate));
  const scriptPath = skill ? fileURLToPath(skill) : join(
    process.env.CODEX_HOME || join(homedir(), '.codex'), 'skills', 'ugc-asset-search', 'scripts', 'search.mjs',
  );
  if (!existsSync(scriptPath)) throw new Error('未找到本机 ugc-asset-search Skill');
  return new Promise((resolve, reject) => {
    const child = execFile(process.execPath, [scriptPath, 'cards', '--offline'], {
      encoding: 'utf8', timeout: 20_000, maxBuffer: 2_000_000, windowsHide: true,
    }, (error, stdout, stderr) => {
      if (error) return reject(new Error(stderr.trim() || '本地素材索引读取失败'));
      try {
        const { items, missingIds, locale: resolvedLocale } = JSON.parse(stdout);
        resolve({ items, missingIds, locale: resolvedLocale ?? locale ?? 'zh-CN' });
      } catch (failure) {
        reject(failure);
      }
    });
    child.stdin.on('error', () => {});
    child.stdin.end(JSON.stringify({ assets: selected, locale }));
  });
}

function readResource(uri) {
  const isResults = uri === resultsUri || uri === previousResultsUri;
  if (!isResults && uri !== sampleUri) throw { code: -32002, message: 'Resource not found' };
  return { contents: [{
    uri, mimeType, text: isResults ? resultsHtml : sampleHtml,
    _meta: {
      ui: { csp: {
        resourceDomains: [ossOrigin],
        ...(isResults ? { connectDomains: [ossOrigin], frameDomains: [musicOrigin] } : {}),
      } },
      'openai/ui': isResults
        ? { availableDisplayModes: ['inline', 'fullscreen'], preferredDisplayMode: 'inline' }
        : { availableDisplayModes: ['inline'] },
      'openai/widgetCSP': {
        resource_domains: [ossOrigin],
        ...(isResults ? { connect_domains: [ossOrigin], frame_domains: [musicOrigin], redirect_domains: [assetOrigin, musicOrigin] } : {}),
      },
    },
  }] };
}

async function responseFor(method, params) {
  switch (method) {
    case 'initialize': {
      const supported = ['2026-07-28', '2025-11-25', '2025-06-18', '2025-03-26'];
      return {
        protocolVersion: supported.includes(params.protocolVersion) ? params.protocolVersion : '2025-11-25',
        capabilities: { tools: {}, resources: {} },
        serverInfo: { name: 'ugc-audio-card', version },
      };
    }
    case 'ping':
      return {};
    case 'tools/list':
      return { tools: [resultsTool, sampleTool] };
    case 'resources/list':
      return { resources: [
        { uri: resultsUri, name: 'asset-results', mimeType },
        { uri: sampleUri, name: 'sound-50419', mimeType },
      ] };
    case 'resources/templates/list':
      return { resourceTemplates: [] };
    case 'resources/read':
      return readResource(params.uri);
    case 'tools/call': {
      if (params.name === resultsTool.name) {
        const result = await readCards(params.arguments);
        return {
          content: [{
            type: 'text', text: `已准备 ${result.items.length} 张素材卡片。${result.missingIds.length ? ` 本地目录未找到 ${result.missingIds.join('、')}。` : ''}`,
          }],
          structuredContent: result,
        };
      }
      if (params.name !== sampleTool.name || Object.keys(params.arguments ?? {}).length) {
        throw { code: -32602, message: 'Expected show_audio_50419 with no arguments' };
      }
      const result = await readCards({ assets: [{ id: 'sound:50419' }] });
      return {
        content: [{ type: 'text', text: '音效 sound:50419 · 场景物件_碰撞反馈_金属_02' }],
        structuredContent: { ...result, resourceId: 'sound:50419', audioUrl },
      };
    }
    default:
      throw { code: -32601, message: 'Method not found' };
  }
}

function write(message) {
  process.stdout.write(JSON.stringify({ jsonrpc: '2.0', ...message }) + '\n');
}

const lines = createInterface({ input: process.stdin, crlfDelay: Infinity });
for await (const line of lines) {
  let request;
  try {
    request = JSON.parse(line);
  } catch {
    write({ id: null, error: { code: -32700, message: 'Parse error' } });
    continue;
  }
  if (request?.id == null) continue;
  try {
    const result = await responseFor(request.method, request.params ?? {});
    write({ id: request.id, result });
  } catch (error) {
    write({ id: request.id, error: { code: error.code ?? -32603, message: error.message } });
  }
}
