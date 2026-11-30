    // ---- 包资源清单（2026-11-30 修订 4，生成物，勿手改）----
    //
    // 走宿主官方的 package-assets 通道：/plugins/<pkg>/assets/<path>。
    // 文件名里的 <revision> 是内容指纹（字节 SHA-1 前 12 位），由 scripts/build-assets.mjs 产出。
    // 一个 URL 永远对应一份内容，响应可以带 immutable 缓存。
    //
    // 只有官方媒体类型白名单里的资源走这条通道（.svg/.png/.webp/.jpg/.jpeg）；
    // 字体（.woff2）不在白名单，仍由插件自己的 assets 路由提供（见 src/10-themes.js）。
    //
    // 真源：lib/assets-manifest.json —— 改图后跑 npm run build:assets && npm run sync:assets。
    const ZR_ASSET_MANIFEST = {
      "bg/bg-absolutely.webp": "bg/bg-absolutely-669efc93a82a.webp",
      "bg/bg-beacon.webp": "bg/bg-beacon-560378422d1a.webp",
      "bg/bg-crt.webp": "bg/bg-crt-3f1e5638fbfb.webp",
      "bg/bg-dash.svg": "bg/bg-dash-dc442e64f3a0.svg",
      "bg/bg-knot.webp": "bg/bg-knot-a3bdf29aff06.webp",
      "bg/bg-manuscript.webp": "bg/bg-manuscript-ace842998e78.webp",
      "bg/bg-miami.webp": "bg/bg-miami-16f8e61f46fa.webp",
      "bg/bg-phosphor.webp": "bg/bg-phosphor-31ee773503fd.webp",
      "bg/bg-rose.webp": "bg/bg-rose-abbe7d6211aa.webp",
      "bg/bg-soft-absolutely.webp": "bg/bg-soft-absolutely-b73d5a642acd.webp",
      "bg/bg-soft-beacon.webp": "bg/bg-soft-beacon-090358509c6b.webp",
      "bg/bg-soft-crt.webp": "bg/bg-soft-crt-149d19b01b3c.webp",
      "bg/bg-soft-dash.svg": "bg/bg-soft-dash-e1a6fa98d886.svg",
      "bg/bg-soft-knot.webp": "bg/bg-soft-knot-3f7cb5fbd595.webp",
      "bg/bg-soft-manuscript.webp": "bg/bg-soft-manuscript-728c0c725209.webp",
      "bg/bg-soft-miami.webp": "bg/bg-soft-miami-efbc46c7e0f6.webp",
      "bg/bg-soft-phosphor.webp": "bg/bg-soft-phosphor-f9de9f712b75.webp",
      "bg/bg-soft-rose.webp": "bg/bg-soft-rose-1b337021a87a.webp",
      "bg/bg-soft-tide.webp": "bg/bg-soft-tide-5ee7488e55d5.webp",
      "bg/bg-soft-vintage-paper.webp": "bg/bg-soft-vintage-paper-134fbe1cdb1e.webp",
      "bg/bg-soft-zhuoer.webp": "bg/bg-soft-zhuoer-fadaf6e96856.webp",
      "bg/bg-tide.webp": "bg/bg-tide-00a8ad3e2cdc.webp",
      "bg/bg-vintage-paper.webp": "bg/bg-vintage-paper-66e4907142ab.webp",
      "bg/bg-zhuoer.webp": "bg/bg-zhuoer-b84a9d307aee.webp",
      "logo/zhuoer.svg": "logo/zhuoer-ae42dcbc95f3.svg"
    };
