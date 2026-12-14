/**
 * OrcaRouter provider — OpenRouter-parity wiring.
 * OrcaRouter is OpenAI-compatible, so it plugs in everywhere OpenRouter does: the LLMProvider
 * union, the config key/provider block, getLLMConfig, the fallback ladder, and a
 * OrcaRouterAdapter that reuses the OpenRouter adapter with OrcaRouter's base URL. This pins that
 * the provider resolves end-to-end so a refactor can't silently drop it.
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { config, AVAILABLE_MODELS } from '../config/index.js';
import { createOrcaRouterBackbone, LLMBackbone } from '../llm/index.js';

const KEY = 'orcarouter-key-abcdef123456';

describe('OrcaRouter provider wiring (parity with OpenRouter)', () => {
  afterEach(() => { delete process.env.ORCAROUTER_API_KEY; vi.unstubAllGlobals(); });

  it('resolves the OrcaRouter base URL + default model + key from ORCAROUTER_API_KEY', () => {
    process.env.ORCAROUTER_API_KEY = KEY;
    const cfg = config.getLLMConfig('orcarouter');
    expect(cfg.provider).toBe('orcarouter');
    expect(cfg.baseUrl).toBe('https://api.orcarouter.ai/v1');
    expect(cfg.model).toBe('openai/gpt-4o-mini');
    expect(cfg.apiKey).toBe(KEY);
  });

  it('the OrcaRouter backbone validates and reports the orcarouter provider', () => {
    process.env.ORCAROUTER_API_KEY = KEY;
    const bb = createOrcaRouterBackbone();
    expect(bb.getProvider()).toBe('orcarouter');
    expect(bb.validateConfig().valid).toBe(true);
  });

  it('sends the exact selected model and bearer key only to OrcaRouter', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      choices: [{ message: { content: 'ok' }, finish_reason: 'stop' }], model: 'exact/custom-model',
    }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
    vi.stubGlobal('fetch', fetchMock);
    const bb = new LLMBackbone({ provider: 'orcarouter', model: 'exact/custom-model', apiKey: KEY });
    await bb.chat([{ role: 'user', content: 'ping' }]);
    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.orcarouter.ai/v1/chat/completions');
    expect(init.headers.Authorization).toBe(`Bearer ${KEY}`);
    expect(JSON.parse(init.body).model).toBe('exact/custom-model');
  });

  it('surfaces orcarouter in AVAILABLE_MODELS and getConfiguredProviders', () => {
    process.env.ORCAROUTER_API_KEY = KEY;
    expect(AVAILABLE_MODELS.orcarouter?.length).toBeGreaterThan(0);
    expect(config.getConfiguredProviders()).toContain('orcarouter');
  });
});
