#!/usr/bin/env node
/**
 * 纯函数结构化测试（node:test）。
 *
 * 为什么用 node:test 而不是自定义脚本：
 *   - 零依赖（Node 22+ 内置）
 *   - 结构化报告（TAP / spec / json）
 *   - 可并行、可过滤
 *   - 与现有自定义测试共存（不替换，只补充）
 *
 * 本文件只测**纯函数**（无 DOM、无 localStorage、无 fetch）。
 * 集成测试仍走 scripts/test-*.mjs 的自定义脚本。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

// ---- index.js 纯函数 ----
import { assetEtag, assetResponse, zrBodyCollector, zrLastThemeShape, zrGenThemeRateLimit, zrProfileFromEnv } from '../index.js';

describe('assetEtag', () => {
  it('生成弱 ETag（W/"size-mtime"）', () => {
    const etag = assetEtag(1234, 1700000000000);
    assert.match(etag, /^W\/"[0-9a-f]+-[0-9a-f]+"$/);
  });

  it('相同输入生成相同 ETag', () => {
    const a = assetEtag(100, 200);
    const b = assetEtag(100, 200);
    assert.equal(a, b);
  });

  it('不同尺寸生成不同 ETag', () => {
    const a = assetEtag(100, 200);
    const b = assetEtag(101, 200);
    assert.notEqual(a, b);
  });
});

describe('assetResponse', () => {
  it('无 If-None-Match 返回 200', () => {
    const res = assetResponse({ type: 'font/woff2', maxAge: 86400, etag: 'W/"abc-def"' }, {});
    assert.equal(res.status, 200);
    assert.equal(res.headers['content-type'], 'font/woff2');
    assert.equal(res.headers['etag'], 'W/"abc-def"');
  });

  it('If-None-Match 命中返回 304', () => {
    const etag = 'W/"abc-def"';
    const res = assetResponse({ type: 'font/woff2', maxAge: 86400, etag }, { 'if-none-match': etag });
    assert.equal(res.status, 304);
  });

  it('If-None-Match: * 命中任何 ETag', () => {
    const res = assetResponse({ type: 'font/woff2', maxAge: 86400, etag: 'W/"x"' }, { 'if-none-match': '*' });
    assert.equal(res.status, 304);
  });

  it('If-None-Match 逗号列表命中', () => {
    const etag = 'W/"abc"';
    const res = assetResponse({ type: 'font/woff2', maxAge: 86400, etag }, { 'if-none-match': 'W/"xxx", W/"abc"' });
    assert.equal(res.status, 304);
  });
});

describe('zrBodyCollector', () => {
  it('正常收集不截断', () => {
    const c = zrBodyCollector(100, 50);
    c.push('hello');
    c.push(' world');
    const r = c.result();
    assert.equal(r.body, 'hello world');
    assert.equal(r.truncated, false);
  });

  it('超限即停，只留头部', () => {
    const c = zrBodyCollector(10, 4);
    c.push('12345');
    c.push('67890');
    c.push('ABCDEF');
    const r = c.result();
    assert.equal(r.truncated, true);
    assert.equal(r.body.length, 4);
  });

  it('截断后不再累加', () => {
    const c = zrBodyCollector(5, 3);
    c.push('12345');
    c.push('67890');
    c.push('ABCDEF');
    c.push('GHIJK');
    const r = c.result();
    assert.equal(r.truncated, true);
    assert.equal(r.body.length, 3);
  });
});

describe('zrLastThemeShape', () => {
  it('合法输入返回 ok:true', () => {
    const input = {
      light: { '--dsw-alias-bg-base': '#f4f1ec', '--dsw-alias-label-primary': '#1a1a1a' },
      dark: { '--dsw-alias-bg-base': '#0e1015' },
    };
    const r = zrLastThemeShape(input);
    assert.equal(r.ok, true);
    assert.equal(r.spec.light['--dsw-alias-bg-base'], '#f4f1ec');
  });

  it('缺 light 返回 no-light', () => {
    const r = zrLastThemeShape({ dark: { '--dsw-alias-bg-base': '#000000' } });
    assert.equal(r.ok, false);
    assert.equal(r.reason, 'no-light');
  });

  it('非对象返回 not-object', () => {
    assert.equal(zrLastThemeShape(null).ok, false);
    assert.equal(zrLastThemeShape('string').ok, false);
    assert.equal(zrLastThemeShape([]).ok, false);
  });

  it('非 hex 值被丢弃', () => {
    const input = {
      light: { '--dsw-alias-bg-base': '#f4f1ec', '--dsw-alias-label-primary': 'not-hex' },
    };
    const r = zrLastThemeShape(input);
    assert.equal(r.ok, true);
    assert.equal(r.spec.light['--dsw-alias-label-primary'], undefined);
  });

  it('非法 token 键被丢弃', () => {
    const input = {
      light: { '--dsw-alias-bg-base': '#f4f1ec', '--evil-key': '#123456' },
    };
    const r = zrLastThemeShape(input);
    assert.equal(r.ok, true);
    assert.equal(r.spec.light['--evil-key'], undefined);
  });

  it('超体积返回 too-big', () => {
    const light = {};
    for (let i = 0; i < 100; i++) {
      light['--dsw-alias-key-' + i] = '#abcdef';
    }
    const r = zrLastThemeShape({ light }, { maxBytes: 100 });
    assert.equal(r.ok, false);
    assert.equal(r.reason, 'too-big');
  });
});

describe('zrGenThemeRateLimit', () => {
  it('首次调用通过', () => {
    // 新 import 的模块 lastGenThemeAt=0，传大时间戳必通过
    const r = zrGenThemeRateLimit(100000);
    assert.equal(r.ok, true);
  });

  it('紧接着被拒', () => {
    zrGenThemeRateLimit(200000);
    const r = zrGenThemeRateLimit(200000);
    assert.equal(r.ok, false);
    assert.equal(typeof r.retryAfterMs, 'number');
    assert.ok(r.retryAfterMs > 0);
  });
});

describe('zrProfileFromEnv', () => {
  it('合法 profile 名通过', () => {
    assert.equal(zrProfileFromEnv({ DSH_PROFILE: 'desktop' }), 'desktop');
    assert.equal(zrProfileFromEnv({ DSH_PROFILE: 'web' }), 'web');
    assert.equal(zrProfileFromEnv({ DSH_PROFILE: 'my.profile' }), 'my.profile');
  });

  it('空值返回空串', () => {
    assert.equal(zrProfileFromEnv({ DSH_PROFILE: '' }), '');
    assert.equal(zrProfileFromEnv({}), '');
    // null 走的是「没有 env 对象 → 读 process.env」这条兜底，所以断言前必须把本机真实的
    // DSH_PROFILE 摘掉：否则在宿主（DSH_PROFILE=desktop）里跑这条会拿到 'desktop'，
    // 在 CI（无该变量）里却通过 —— 同一条断言两种结果，属于测试没隔离环境，不是实现有 bug。
    const saved = process.env.DSH_PROFILE;
    delete process.env.DSH_PROFILE;
    try {
      assert.equal(zrProfileFromEnv(null), '');
    } finally {
      if (saved === undefined) delete process.env.DSH_PROFILE;
      else process.env.DSH_PROFILE = saved;
    }
  });

  it('非法字符返回空串', () => {
    assert.equal(zrProfileFromEnv({ DSH_PROFILE: '../etc' }), '');
    assert.equal(zrProfileFromEnv({ DSH_PROFILE: 'a/b' }), '');
    assert.equal(zrProfileFromEnv({ DSH_PROFILE: '.' }), '');
    assert.equal(zrProfileFromEnv({ DSH_PROFILE: '..' }), '');
  });
});
