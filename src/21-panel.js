    // ---- 设置面板样式（v60 试样台：主题卡 = 界面试样，编辑器 = 可调试样）----
    // 排版规则：
    //   · 字体只用 11/12/13/15/20；圆角只用 2/3/4/6/8/10/999；间距 ≥4px 一律偶数。
    //   · 颜色只经 CSS 变量 / 内联 --zp-* 数据变量进入，PANEL_CSS 保持零色值。
    //   · 主题卡的「试样」是内容不是装饰：底 / 表面 / 字 / 品牌 / 语义色都取该主题自己的 token。
    //   · 区块 = 18px 留白 + 1px 细线；全局偏好内部用 14px 分组，避免六个同款大块。
    const PANEL_CSS = [
      '.zp-root{display:flex;flex-direction:column;gap:0;min-width:0;max-width:100%;',
      'color:var(--dsw-alias-label-primary);font-size:13px;line-height:1.5;}',
      '.zp-root,.zp-root *{box-sizing:border-box;min-width:0;}',
      '.zp-hd{display:flex;flex-direction:column;gap:6px;}',
      '.zp-hd-row{display:flex;align-items:center;flex-wrap:wrap;gap:6px 10px;}',
      '.zp-hd-t{font-size:15px;font-weight:600;letter-spacing:.01em;}',
      '.zp-hd-cur{display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:600;',
      'color:var(--dsw-alias-label-primary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
      '.zp-hd-cur::before{content:"";width:3px;height:12px;border-radius:2px;flex:0 0 auto;',
      'background:var(--zp-hd-accent,var(--dsw-alias-brand-primary));}',
      '.zp-hd-m{display:flex;flex-wrap:wrap;align-items:center;gap:6px 14px;',
      'font-size:12px;color:var(--dsw-alias-label-tertiary);}',
      '.zp-live{display:inline-flex;align-items:center;gap:6px;}',
      '.zp-live::before{content:"";width:6px;height:6px;border-radius:999px;',
      'background:var(--dsw-alias-state-success-primary);}',
      '.zp-sec{display:flex;flex-direction:column;gap:12px;',
      'padding-top:18px;margin-top:18px;border-top:1px solid var(--dsw-alias-border-l1);}',
      '.zp-sec-hd{display:flex;flex-direction:column;gap:2px;}',
      '.zp-sec-t{font-size:13px;font-weight:600;letter-spacing:.01em;margin:0;}',
      '.zp-sec-n{font-size:12px;line-height:1.55;color:var(--dsw-alias-label-secondary);max-width:56em;}',
      // ---- 主题库：界面试样 ----
      '.zp-ths{display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:8px;}',
      '.zp-th{position:relative;display:flex;flex-direction:column;gap:6px;padding:6px;border-radius:8px;',
      'cursor:pointer;font:inherit;text-align:left;color:inherit;background:transparent;',
      'border:1px solid var(--dsw-alias-border-l1);transition:border-color .13s ease;}',
      '.zp-th:hover{border-color:var(--dsw-alias-border-l3);}',
      '.zp-th[data-on="1"]{border-color:var(--dsw-alias-brand-primary);',
      'box-shadow:0 0 0 1px var(--dsw-alias-brand-primary);}',
      '.zp-th[data-on="1"]::after{content:"";position:absolute;top:10px;right:10px;width:14px;height:14px;',
      'border-radius:999px;background:var(--dsw-alias-brand-primary);',
      'box-shadow:0 0 0 2px var(--dsw-alias-bg-base);}',
      '.zp-th[data-on="1"]::before{content:"";position:absolute;top:13px;right:15px;z-index:1;width:4px;height:8px;',
      'border-right:1.5px solid var(--dsw-alias-label-primary-foreground);',
      'border-bottom:1.5px solid var(--dsw-alias-label-primary-foreground);transform:rotate(45deg);}',
      '.zp-th:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px;}',
      '.zp-th-n{display:flex;flex-direction:column;gap:1px;padding:0 2px;min-width:0;}',
      // 名字 + 色温同排：.zp-th-n 本来就是 column，这里再加一层 row，行数不增。
      // 数值受 verify:cssgrid 约束：字号只能取 11/12/13/15/18/20，≥4px 的间距必须是偶数。
      // align-items 用 center 而不是 baseline：baseline 会把 11px 的标签行盒并进名字行盒，
      // 实测卡片高度从 100 涨到 101；center 不参与基线对齐，高度回到 100。
      '.zp-th-nr{display:flex;align-items:center;gap:6px;min-width:0;line-height:1.2;}',
      '.zp-th-nm{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;}',
      '.zp-th-tag{flex:0 0 auto;font-size:12px;letter-spacing:.02em;opacity:.62;line-height:1.2;}',
      '.zp-th-nm{font-size:12px;font-weight:600;line-height:1.3;',
      'overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
      '.zp-th-add{border-style:dashed;align-items:center;justify-content:center;min-height:96px;}',
      '.zp-th-p-add{display:flex;align-items:center;justify-content:center;height:64px;width:100%;',
      'border:1px dashed var(--dsw-alias-border-l2);border-radius:8px;background:transparent;',
      'font-size:20px;line-height:1;color:var(--dsw-alias-label-tertiary);}',
      // 试样：3px 品牌书脊 + 15px 表面侧轨 + 内容卡 + 两行字色 + 三枚语义点。
      '.zp-spec{position:relative;display:block;overflow:hidden;border-radius:8px;',
      'background:var(--zp-spec-bg,var(--dsw-alias-bg-layer-2));',
      'border:1px solid var(--zp-spec-line,var(--dsw-alias-border-l2));}',
      '.zp-spec::before{content:"";position:absolute;left:0;top:0;bottom:0;width:3px;',
      'background:var(--zp-spec-accent,var(--dsw-alias-brand-primary));}',
      '.zp-spec-rail{position:absolute;left:3px;top:0;bottom:0;width:15px;',
      'background:var(--zp-spec-rail,var(--dsw-alias-bg-layer-2));',
      'border-right:1px solid var(--zp-spec-line,var(--dsw-alias-border-l2));}',
      '.zp-spec-bar{position:absolute;left:18px;right:0;top:0;height:10px;',
      'background:var(--zp-spec-rail,var(--dsw-alias-bg-layer-2));',
      'border-bottom:1px solid var(--zp-spec-line,var(--dsw-alias-border-l2));}',
      '.zp-spec-card{position:absolute;left:26px;right:8px;top:18px;bottom:16px;display:flex;',
      'flex-direction:column;justify-content:center;gap:4px;padding:6px;border-radius:4px;',
      'background:var(--zp-spec-card,var(--dsw-alias-bg-layer-3));',
      'border:1px solid var(--zp-spec-line,var(--dsw-alias-border-l2));}',
      '.zp-spec-ln{height:3px;width:100%;border-radius:2px;',
      'background:var(--zp-spec-ink,var(--dsw-alias-label-primary));opacity:.58;}',
      '.zp-spec-ln.is-2{width:64%;opacity:.3;}',
      '.zp-spec-btn{position:absolute;right:6px;bottom:6px;width:24px;height:8px;border-radius:2px;',
      'background:var(--zp-spec-accent,var(--dsw-alias-brand-primary));}',
      '.zp-spec-dots{position:absolute;left:26px;bottom:6px;display:flex;gap:4px;}',
      '.zp-spec-dot{width:5px;height:5px;border-radius:999px;',
      'background:var(--zp-spec-ok,var(--dsw-alias-state-success-primary));}',
      '.zp-spec-dot.is-warn{background:var(--zp-spec-warn,var(--dsw-alias-state-warn-primary));}',
      '.zp-spec-dot.is-err{background:var(--zp-spec-err,var(--dsw-alias-state-error-primary));}',
      '.zp-th-p{height:64px;width:100%;}',
      // ---- 风格预设：配方签 ----
      '.zp-recipes{display:flex;flex-wrap:wrap;gap:8px;}',
      '.zp-recipe{display:inline-flex;align-items:center;gap:8px;min-height:48px;padding:6px 10px 6px 6px;',
      'border-radius:8px;border:1px solid var(--dsw-alias-border-l2);background:transparent;',
      'color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;line-height:1.3;cursor:pointer;',
      'transition:border-color .15s ease,background-color .15s ease;}',
      '.zp-recipe:hover{border-color:var(--dsw-alias-brand-primary);background:var(--dsw-alias-interactive-bg-hover);}',
      '.zp-recipe:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px;}',
      '.zp-recipe-spine{width:6px;height:32px;flex:0 0 auto;border-radius:3px;',
      'border:1px solid var(--dsw-alias-border-l2);',
      'background:linear-gradient(180deg,var(--zp-pre-bg) 0 34%,var(--zp-pre-brand) 34% 67%,var(--zp-pre-accent) 67% 100%);}',
      '.zp-recipe-nm{white-space:nowrap;}',
      // ---- 自定义配色：当前自定义主题的试样 + 动作 ----
      '.zp-cus{display:flex;flex-direction:column;gap:8px;padding:10px;border-radius:8px;',
      'background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l2);}',
      '.zp-cus-hd{display:flex;align-items:center;flex-wrap:wrap;gap:8px;min-width:0;}',
      '.zp-cus-pv{width:112px;height:64px;flex:0 0 112px;}',
      '.zp-cus-info{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1 1 120px;}',
      '.zp-cus-nm{font-size:13px;font-weight:600;line-height:1.3;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
      '.zp-cus-note{font-size:12px;line-height:1.4;color:var(--dsw-alias-label-secondary);',
      'overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
      '.zp-cus-acts{display:flex;gap:8px;flex-wrap:wrap;padding-top:2px;}',
      // ---- Ztheme 链接导入：常驻输入框 + 确认（flex-wrap 让窄面板把按钮挤到下一行） ----
      '.zp-zt{display:flex;flex:1 1 220px;align-items:center;gap:6px;min-width:0;}',
      '.zp-zt-in{flex:1 1 140px;min-width:0;min-height:28px;padding:4px 8px;border-radius:8px;',
      'border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-base);',
      'color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;}',
      '.zp-zt-in:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px;}',
      '.zp-zt-in:disabled{opacity:.5;}',
      '.zp-zt-btn:disabled{opacity:.5;}',
      '.zp-zt-link{color:var(--dsw-alias-link);}',
      // ---- 全局偏好：一条台账 ----
      '.zp-grp{display:flex;flex-direction:column;gap:8px;}',
      // Section 里第一个 PrefGroup 前面还有 .zp-sec-hd（也是 div），所以用兄弟选择器而不是 :first-of-type。
      '.zp-grp+.zp-grp{padding-top:14px;margin-top:14px;border-top:1px solid var(--dsw-alias-border-l1);}',
      '.zp-grp-hd{display:flex;flex-direction:column;gap:2px;}',
      '.zp-grp-t{font-size:12px;font-weight:600;color:var(--dsw-alias-label-secondary);}',
      '.zp-grp-n{font-size:12px;line-height:1.5;color:var(--dsw-alias-label-secondary);max-width:56em;}',
      '.zp-grp-b{display:flex;flex-direction:column;gap:8px;min-width:0;}',
      // ---- 通用控件 ----
      '.zp-seg{display:inline-flex;flex-wrap:wrap;gap:2px;padding:2px;border-radius:10px;',
      'background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l2);}',
      '.zp-pill{appearance:none;display:inline-flex;align-items:center;gap:4px;min-height:28px;padding:4px 12px;',
      'border-radius:8px;border:1px solid transparent;background:transparent;',
      'font:inherit;font-size:12px;line-height:1.4;cursor:pointer;',
      'color:var(--dsw-alias-label-secondary);',
      'transition:background-color .12s ease,border-color .12s ease,color .12s ease;}',
      '.zp-pill:hover{background:var(--dsw-alias-interactive-bg-hover);',
      'border-color:transparent;color:var(--dsw-alias-label-primary);}',
      '.zp-pill[data-on="1"]{background:var(--dsw-alias-brand-primary);',
      'border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-label-primary-foreground);',
      'font-weight:600;}',
      '.zp-pill:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px;}',
      '.zp-row{display:flex;align-items:center;flex-wrap:wrap;gap:8px 12px;}',
      '.zp-lbl{flex:0 0 auto;width:auto;min-width:4.8em;font-size:12px;color:var(--dsw-alias-label-secondary);white-space:nowrap;}',
      // 定宽 + nowrap 的副作用：装不下「早上（6-12）」时它会**溢出**压到控件上。
      // 所以改成 min-width：短标签仍占 4.8em（各行控件左边对齐），长标签按内容撑开、
      // 由 `.zp-row` 的 flex-wrap 把控件挪到下一行，标签自己不会被拆成两行。
      '.zp-row-off{opacity:.45;filter:grayscale(.75);pointer-events:none;}',
      '.zp-grp-off .zp-grp-b{opacity:.45;filter:grayscale(.75);pointer-events:none;}',
      '.zp-grp-off .zp-grp-t{color:var(--dsw-alias-label-tertiary);}',
      '.zp-grp-off-n{color:var(--dsw-alias-brand-primary);}',
      '.zp-body{flex:1 1 190px;display:flex;align-items:center;flex-wrap:wrap;gap:8px;min-width:0;}',
      '.zp-chk{display:inline-flex;align-items:center;gap:8px;padding:2px;border-radius:6px;',
      'font-size:12px;color:var(--dsw-alias-label-secondary);cursor:pointer;}',
      '.zp-chk:hover{color:var(--dsw-alias-label-primary);}',
      '.zp-chk input{width:14px;height:14px;margin:0;accent-color:var(--dsw-alias-brand-primary);',
      'cursor:pointer;}',
      '.zp-chk:focus-within{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px;}',
      '.zp-range{flex:1 1 120px;min-width:80px;height:24px;margin:0;appearance:none;',
      'background:transparent;cursor:pointer;accent-color:var(--dsw-alias-brand-primary);}',
      '.zp-range::-webkit-slider-runnable-track{height:4px;border-radius:999px;',
      'background:linear-gradient(to right,var(--dsw-alias-brand-primary) var(--zp-pct,50%),',
      'var(--dsw-alias-border-l2) var(--zp-pct,50%));}',
      '.zp-range::-webkit-slider-thumb{appearance:none;width:12px;height:12px;margin-top:-4px;',
      'border-radius:999px;background:var(--dsw-alias-brand-primary);',
      'border:2px solid var(--dsw-alias-bg-base);box-shadow:0 0 0 1px var(--dsw-alias-border-l2);}',
      '.zp-range::-moz-range-track{height:4px;border-radius:999px;background:var(--dsw-alias-border-l2);}',
      '.zp-range::-moz-range-progress{height:4px;border-radius:999px;background:var(--dsw-alias-brand-primary);}',
      '.zp-range::-moz-range-thumb{width:12px;height:12px;border-radius:999px;',
      'background:var(--dsw-alias-brand-primary);border:2px solid var(--dsw-alias-bg-base);}',
      '.zp-range:focus{outline:none;}',
      '.zp-range:focus-visible::-webkit-slider-thumb{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px;}',
      '.zp-range:focus-visible::-moz-range-thumb{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px;}',
      '.zp-val{min-width:38px;text-align:right;font-size:12px;',
      'color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums;}',
      '.zp-btn{display:inline-flex;align-items:center;gap:6px;min-height:28px;padding:4px 12px;border-radius:8px;',
      'font:inherit;font-size:12px;line-height:1.5;cursor:pointer;',
      'background:var(--dsw-alias-button-elevated-fill);border:1px solid var(--dsw-alias-border-l2);',
      'color:var(--dsw-alias-label-primary);',
      'transition:background-color .12s ease,border-color .12s ease,box-shadow .12s ease;}',
      '.zp-btn:hover{background:var(--dsw-alias-interactive-bg-hover);',
      'border-color:var(--dsw-alias-border-l3);}',
      '.zp-btn:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px;}',
      '.zp-btn[disabled]{opacity:.42;cursor:default;}',
      '.zp-btn[disabled]:hover{background:var(--dsw-alias-button-elevated-fill);',
      'border-color:var(--dsw-alias-border-l2);}',
      '.zp-btn[data-tone="danger"]{background:var(--dsw-alias-bg-base);',
      'color:var(--dsw-alias-label-error);border-color:var(--dsw-alias-state-error-primary);}',
      '.zp-btn[data-tone="danger"]:hover{background:var(--dsw-alias-bg-base);',
      'border-color:var(--dsw-alias-state-error-primary);',
      'box-shadow:0 0 0 1px var(--dsw-alias-state-error-primary);}',
      '.zp-btn[data-tone="danger"].is-armed{background:var(--dsw-alias-interactive-bg-hover-danger);',
      'border-color:var(--dsw-alias-state-error-primary);color:var(--dsw-alias-label-primary);',
      'box-shadow:0 0 0 1px var(--dsw-alias-state-error-primary);font-weight:600;}',
      '.zp-btn-pri{background:var(--dsw-alias-button-primary-fill);',
      'color:var(--dsw-alias-label-primary-foreground,var(--dsw-alias-bg-base));border-color:transparent;}',
      '.zp-btn-pri:hover{background:var(--dsw-alias-button-primary-hover);}',
      // 链接版按钮（2026-12-17 页脚「关于 / 反馈」入口）：<a> 默认带下划线，这里只去装饰，
      // 其余全都复用 .zp-btn（含 hover / focus-visible / token 底色）。
      '.zp-btn-a{text-decoration:none;}',
      '.zp-foot-links{display:flex;align-items:center;flex-wrap:wrap;gap:6px 10px;flex:1 0 100%;}',
      '.zp-file{position:relative;}',
      '.zp-file input{position:absolute;width:1px;height:1px;opacity:0;pointer-events:none;}',
      '.zp-file:focus-within{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px;}',
      // 控件边界（WCAG 1.4.11 非文本对比 ≥3:1）：border-l2 对底色实测只有 1.14–1.42，
      // 输入框/下拉/色板在浅色主题里几乎没有边界。**不抬 border-l2 本身**——它是宿主整套
      // 细线语言（分隔线、卡片描边全在用），抬到 3:1 会把整个界面变成边框画布。
      // 这里改用 label-tertiary：它是「比正文淡、但仍在文字地板表里」的那一档（各主题
      // 实测 4.5–8.5:1），拿来做 1px 控件边刚好——看得见、不抢镜，且跟着主题色相走。
      '.zp-txt{padding:4px 8px;min-height:28px;border-radius:8px;border:1px solid var(--dsw-alias-label-tertiary);',
      'background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font-size:13px;min-width:110px;}',
      '.zp-txt:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px;}',
      '.zp-num{width:104px;text-align:right;}',
      '.zp-sel-wrap{display:inline-flex;min-width:0;}',
      '.zp-sel{appearance:none;padding-right:26px;background-repeat:no-repeat;background-position:right 8px center;',
      'background-size:9px;background-image:linear-gradient(45deg,transparent 50%,currentColor 50%),',
      'linear-gradient(135deg,currentColor 50%,transparent 50%);',
      'background-position-x:calc(100% - 14px),calc(100% - 9px);background-size:5px 5px,5px 5px;}',
      '.zp-sws{display:flex;align-items:center;flex-wrap:wrap;gap:12px;}',
      '.zp-sw{position:relative;width:24px;height:24px;min-width:24px;min-height:24px;padding:0;',
      'border-radius:999px;cursor:pointer;border:1px solid var(--dsw-alias-border-l3);background:transparent;',
      'transition:transform .12s ease,box-shadow .12s ease;}',
      '.zp-sw::after{content:"";position:absolute;inset:-6px;border-radius:999px;}',
      '.zp-sw:hover{transform:scale(1.08);}',
      '.zp-sw[data-on="1"]{border-color:var(--dsw-alias-label-primary);',
      'box-shadow:0 0 0 1px var(--dsw-alias-label-primary),0 0 0 4px var(--dsw-alias-bg-layer-1);}',
      '.zp-sw:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:3px;}',
      '.zp-color{width:26px;height:24px;padding:0;border-radius:6px;cursor:pointer;',
      'border:1px solid var(--dsw-alias-label-tertiary);background:transparent;}',
      '.zp-thumb{width:56px;height:34px;border-radius:6px;object-fit:cover;',
      'border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2);}',
      '.zp-hint{font-size:12px;line-height:1.55;color:var(--dsw-alias-label-secondary);}',
      '.zp-hint.is-warn{font-weight:600;text-decoration:underline dotted var(--dsw-alias-state-error-primary);',
      'text-underline-offset:2px;}',
      '.zp-sr{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;',
      'clip:rect(0,0,0,0);white-space:nowrap;border:0;}',
      '.zp-tips{display:flex;flex-direction:column;gap:4px;padding:8px 10px;border-radius:8px;',
      'font-size:12px;line-height:1.55;color:var(--dsw-alias-label-secondary);',
      'background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l2);}',
      '.zp-tips-t{font-weight:600;color:var(--dsw-alias-label-primary);}',
      '.zp-note{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;padding:8px 10px;border-radius:8px;',
      'font-size:12px;line-height:1.5;color:var(--dsw-alias-label-primary);',
      'background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l2);}',
      // ---- 编辑器 ----
      '.zp-ed{position:fixed;inset:0;z-index:2147483000;pointer-events:none;}',
      'html[data-windows-titlebar] .zp-ed-panel{top:var(--dsh-windows-titlebar-height,34px);}',
      '.zp-ed-panel{pointer-events:auto;position:absolute;left:0;top:0;bottom:0;width:var(--zp-ed-w,392px);max-width:94vw;',
      'display:flex;flex-direction:column;gap:12px;padding:16px;overflow:auto;background:var(--dsw-alias-bg-base);',
      'border-right:1px solid var(--dsw-alias-border-l2);',
      'box-shadow:var(--dsw-elevation-panel);}',
      // C1：左边缘 6px 拖拽热区。视觉上是 2px 竖线，热区放大到 6px 才拖得着（与宿主分隔条同一手法）。
      // 用 fixed 而不是 absolute：面板本身 overflow:auto，absolute 子元素会跟着内容一起滚走，
      // 滚到一半就没有热区可抓了（锚点列表很长，这是常态而不是边界）。
      // 热区**不从 x=0 起**：桌面端无边框窗口最左 5px 是系统的窗口缩放判定区，
      // 从 0 起的热区会被窗口边框吃掉——现象就是「怎么拖都没反应」。所以从 6px 起、宽 10px。
      // 竖线常驻（35% 不透明度），让「这里能拖」自己长出来，而不是靠用户悬停试出来。
      '.zp-ed-rz{position:fixed;left:6px;top:0;bottom:0;width:10px;cursor:col-resize;z-index:3;',
      'background:transparent;border:0;padding:0;touch-action:none;}',
      'html[data-windows-titlebar] .zp-ed-rz{top:var(--dsh-windows-titlebar-height,34px);}',
      '.zp-ed-rz::before{content:"";position:absolute;left:0;top:0;bottom:0;width:2px;border-radius:2px;',
      'background:var(--dsw-alias-border-l2);opacity:.35;transition:opacity .12s ease,background-color .12s ease;}',
      // 视觉线仍是 2px、底座 10px；::after 把命中区向右扩到 24px（WCAG 2.5.8），不改观感。
      '.zp-ed-rz::after{content:"";position:absolute;left:0;top:0;bottom:0;width:24px;}',
      '.zp-ed-rz:hover::before,.zp-ed-rz:focus-visible::before{opacity:1;background:var(--dsw-alias-brand-primary);}',
      '.zp-ed-rz:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-2px;}',
      '.zp-ed-hd{position:sticky;top:-16px;z-index:2;display:flex;align-items:center;justify-content:space-between;',
      'gap:8px;margin:-16px -16px 0;padding:14px 16px 10px;background:var(--dsw-alias-bg-base);',
      'border-bottom:1px solid var(--dsw-alias-border-l1);}',
      '.zp-ed-ttl{font-size:15px;font-weight:600;}',
      '.zp-ed-x{width:26px;height:26px;border-radius:8px;border:1px solid transparent;background:transparent;',
      'color:var(--dsw-alias-label-secondary);font-size:18px;line-height:1;cursor:pointer;}',
      '.zp-ed-x:hover{background:var(--dsw-alias-interactive-bg-hover);}',
      '.zp-ed-sec{display:flex;flex-direction:column;gap:8px;padding-top:14px;',
      'border-top:1px solid var(--dsw-alias-border-l1);}',
      '.zp-ed-hd+.zp-ed-sec{padding-top:0;border-top:0;}',
      '.zp-ed-spec{height:96px;margin:0 0 2px;}',
      // 锚点带：5 个语义带，带内聚、带间呼吸
      '.zp-bands{display:flex;flex-direction:column;gap:10px;}',
      '.zp-band{display:flex;flex-direction:column;gap:4px;}',
      '.zp-band-hd{display:flex;align-items:center;gap:6px;font-size:12px;font-weight:600;',
      'color:var(--dsw-alias-label-secondary);}',
      '.zp-band-hd::after{content:"";flex:1;height:1px;background:var(--dsw-alias-border-l1);}',
      '.zp-ed-list{display:flex;flex-direction:column;gap:2px;}',
      '.zp-ed-item{display:grid;grid-template-columns:minmax(4.6em,auto) 26px 14px minmax(0,1fr) 56px 24px;',
      'gap:6px;align-items:center;padding:3px 0 3px 2px;border-radius:6px;}',
      '.zp-ed-lbl{font-size:12px;color:var(--dsw-alias-label-tertiary);overflow:hidden;word-break:break-word;',
      'white-space:normal;line-height:1.15;max-width:6.8em;}',
      '.zp-ed-item.is-dirty .zp-ed-lbl{color:var(--dsw-alias-label-primary);font-weight:600;}',
      // 逐 token 的说明行：整行宽度（上面 6 列都让它），11px 弱化色。
      '.zp-ed-note{grid-column:1/-1;font-size:11px;line-height:1.35;word-break:break-word;',
      'color:var(--dsw-alias-label-tertiary);padding:0 0 1px 2px;}',
      '.zp-ed-item.is-dirty{background:var(--dsw-alias-interactive-bg-hover);}',
      '.zp-ed-def{width:14px;height:22px;border-radius:4px;',
      'border:1px dashed var(--dsw-alias-border-l3);background:transparent;}',
      '.zp-ed-hex{min-width:0;width:100%;}',
      '.zp-ed-ratio{font-size:11px;text-align:right;color:var(--dsw-alias-label-tertiary);',
      'font-variant-numeric:tabular-nums;}',
      '.zp-ed-ratio.is-low{color:var(--dsw-alias-state-warn-primary);font-weight:600;}',
      '.zp-ed-reset{width:24px;height:24px;border-radius:6px;border:1px solid transparent;background:transparent;',
      'color:var(--dsw-alias-label-tertiary);cursor:pointer;}',
      '.zp-ed-reset:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary);}',
      '.zp-ed-reset[disabled]{opacity:.28;cursor:default;background:transparent;color:var(--dsw-alias-label-tertiary);}',
      '.zp-ed-reset:focus-visible,.zp-ed-x:focus-visible,.zp-color:focus-visible{',
      'outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px;}',
      '.zp-adv-toggle{justify-self:start;font:inherit;font-size:12px;padding:4px 10px;border-radius:8px;cursor:pointer;',
      'background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);',
      'border:1px solid var(--dsw-alias-border-l2);}',
      '.zp-adv-toggle:hover{background:var(--dsw-alias-interactive-bg-hover);}',
      '.zp-adv-grp{display:flex;flex-direction:column;gap:2px;margin-top:2px;}',
      '.zp-adv-hd{display:flex;align-items:center;gap:6px;width:100%;text-align:left;font:inherit;font-size:12px;',
      'padding:4px 8px;border-radius:6px;cursor:pointer;background:transparent;',
      'color:var(--dsw-alias-label-secondary);border:1px solid transparent;}',
      '.zp-adv-hd:hover{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);}',
      '.zp-adv-chev{width:12px;flex:0 0 auto;text-align:center;font-size:11px;color:var(--dsw-alias-label-tertiary);}',
      '.zp-adv-nm{flex:1;min-width:0;}',
      '.zp-adv-n{font-size:11px;color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums;}',
      '.zp-ed-pick{display:flex;flex-direction:column;gap:6px;flex:1;min-width:0;}',
      '.zp-ed-err{font-size:12px;color:var(--dsw-alias-state-error-primary);line-height:1.45;}',
      '.zp-pal{display:flex;flex-wrap:wrap;gap:8px;padding-top:2px;}',
      '.zp-pal-item{display:flex;flex-direction:column;align-items:center;gap:3px;min-width:56px;}',
      '.zp-pal-sw{width:100%;height:34px;border-radius:8px;border:1px solid var(--dsw-alias-border-l2);}',
      '.zp-pal-hex{font-size:11px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;',
      'color:var(--dsw-alias-label-secondary);}',
      '.zp-pal-share{font-size:11px;color:var(--dsw-alias-label-tertiary);}',
      '.zp-pal-name{font-size:11px;color:var(--dsw-alias-label-secondary);max-width:64px;',
      'overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
      '.zp-json{width:100%;box-sizing:border-box;padding:8px;border-radius:8px;',
      'border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1);',
      'color:var(--dsw-alias-label-primary);font-family:ui-monospace,SFMono-Regular,Menlo,monospace;',
      'font-size:12px;line-height:1.5;resize:vertical;}',
      '.zp-ed-ft{position:sticky;bottom:-16px;z-index:2;display:flex;flex-direction:column;gap:8px;',
      'margin:0 -16px -16px;padding:10px 16px 14px;background:var(--dsw-alias-bg-base);',
      'border-top:1px solid var(--dsw-alias-border-l1);}',
      '.zp-ed-ft-row{display:flex;align-items:center;flex-wrap:wrap;gap:8px;justify-content:flex-end;}',
      '.zp-ed-ft-row.is-aux{justify-content:flex-start;}',
      '.zp-ed-ft-note{flex:1 1 120px;font-size:12px;line-height:1.4;color:var(--dsw-alias-label-secondary);}',
      '.zp-ed-confirm{flex:1;font-size:12px;line-height:1.4;color:var(--dsw-alias-state-warn-primary);}',
      '.zp-foot{display:flex;align-items:center;flex-wrap:wrap;gap:8px 12px;',
      'padding-top:18px;margin-top:18px;border-top:1px solid var(--dsw-alias-border-l1);}',
      '@media (prefers-reduced-motion: reduce){.zp-root *{transition:none !important;',
      'animation:none !important;}}',
      // 极窄容器：行标签独占一行，避免「标签被压成竖条」
      '[data-zr-narrow="1"] .zp-lbl{width:auto;flex:1 0 100%;}',
      '@media (max-width:359px){.zp-lbl{width:auto;flex:1 0 100%;}',
      '.zp-sec{padding-top:14px;margin-top:14px;}.zp-hd{gap:4px;}',
      '.zp-ths{grid-template-columns:repeat(auto-fill,minmax(112px,1fr));}}',
    ].join('');

    // 置灰容器：off 时给基础类名追加 '-off' 后缀（Row / PrefGroup 共用同一套写法）。
    function zrOffClass(base, off) {
      return off ? base + ' ' + base + '-off' : base;
    }

    // 分组容器：统一「标题 + 说明 + 内容」的节奏，间距不再靠逐项手调。
    function Section(props) {
      const { title, note, children } = props;
      return h('section', { className: 'zp-sec', 'aria-label': title },
        h('div', { className: 'zp-sec-hd' },
          h('h3', { className: 'zp-sec-t' }, title),
          note ? h('div', { className: 'zp-sec-n' }, note) : null
        ),
        children
      );
    }

    // 一行「标签 + 控件」：标签定宽、控件可换行，窄容器里不会横向溢出。
    // `off` = 当前设置被别的模式接管了（如纯配色关掉了底图/品牌位）：置灰且不可点，避免「点了没反应」。
    function Row(props) {
      const { label, off, children } = props;
      return h('div', { className: zrOffClass('zp-row', off) },
        h('div', { className: 'zp-lbl' }, label),
        h('div', { className: 'zp-body' }, children)
      );
    }

    // 全局偏好内部的安静分组：12px 标题 + 细线，不再让每一块都长得像顶层 Section。
    // `off` 同上：整组置灰 + 追加一行说明「为什么点了没反应」。
    function PrefGroup(props) {
      const { title, note, off, offNote, children } = props;
      return h('div', { className: zrOffClass('zp-grp', off) },
        h('div', { className: 'zp-grp-hd' },
          h('div', { className: 'zp-grp-t' }, title),
          note ? h('div', { className: 'zp-grp-n' }, note) : null,
          off && offNote ? h('div', { className: 'zp-grp-n zp-grp-off-n' }, offNote) : null
        ),
        h('div', { className: 'zp-grp-b' }, children)
      );
    }

    // 胶囊单选组：role=radiogroup + role=radio + aria-checked，并且**真的实现方向键**。
    // 早期版本只给了 role=radio 却不接方向键（首行注释还写着「用 aria-pressed 而不是
    // role=radio」，与代码正好相反）——屏读会播报「单选组，已选中 2/5」，用户按方向键却
    // 毫无反应。语义与行为不一致比不给 role 更糟：ARIA APG 对 radio 组的要求是
    // 「组内只留一个 tab 停靠点 + 方向键在选项间移动」，二者缺一就是假单选组。
    // 现在的行为：右/下 = 下一个，左/上 = 上一个（两端环回），Home/End = 首/尾；
    // 只有选中项 tabIndex=0（Tab 进出整组是一步）；方向键即选中，与单击同一条 onChange。
    // 映射抽成 zrPillsNextIndex 这个纯函数，好在 Node 里单向测（scripts/test-a11y.mjs）。
    function zrPillsNextIndex(key, cur, len) {
      if (!len) return null;
      const last = len - 1;
      const at = cur < 0 ? 0 : cur;
      if (key === 'ArrowRight' || key === 'ArrowDown') return at >= last ? 0 : at + 1;
      if (key === 'ArrowLeft' || key === 'ArrowUp') return at <= 0 ? last : at - 1;
      if (key === 'Home') return 0;
      if (key === 'End') return last;
      return null;
    }

    function Pills(props) {
      const { label, opts, value, onChange } = props;
      const cur = opts.findIndex((o) => o[0] === value);
      const onKeyDown = (ev) => {
        const next = zrPillsNextIndex(ev.key, cur, opts.length);
        if (next === null) return;
        ev.preventDefault();
        const opt = opts[next];
        if (!opt) return;
        onChange(opt[0]);
        // 焦点跟着选中项走：同一批 <button> 因 key 不变而被复用，onChange 之后立刻
        // focus 是安全的（React 只改属性，不换节点）。
        try {
          const nodes = ev.currentTarget.querySelectorAll('.zp-pill');
          if (nodes && nodes[next]) nodes[next].focus();
        } catch (e) { /* ignore */ }
      };
      return h('div', { className: 'zp-seg', role: 'radiogroup', 'aria-label': label, onKeyDown: onKeyDown },
        opts.map(([optValue, optText], i) => {
          const on = optValue === value;
          // 没有选中值时让第一项当停靠点，否则整组 Tab 不进去（roving tabindex 的漏网）。
          const stop = cur < 0 ? i === 0 : on;
          return h('button', {
            key: String(optValue), type: 'button', className: 'zp-pill', role: 'radio',
            'data-on': on ? '1' : '0', 'aria-checked': on,
            tabIndex: stop ? 0 : -1,
            onClick: () => onChange(optValue),
          }, optText);
        })
      );
    }

    // ---- 系统字体（2026-12-18 · issue #7 方案 C）----
    //
    // 「只列随包分发的字体」是刻意的：写错族名浏览器会静默回落，用户只会觉得功能没用。
    // 但这样也就永远用不上系统字体。这里的做法是：**能枚举就枚举**（Local Font Access），
    // 枚举不到就退化成「只在扫到的时候才列」，绝不凭猜测给出一个可能不存在的选项。
    //
    // 真实约束（真机实测，见 docs/backlog.md 的 issue #7 条目）：
    //   · queryLocalFonts() 要求页面**可见**，自动化/后台窗口会抛 SecurityError: Page needs to be visible；
    //   · 宿主权限处理器对非 media 权限直接放行（app.asar: lib/main.js），所以不弹授权框；
    //   · 不支持时 window.queryLocalFonts 就是 undefined（老 Chromium / 非安全上下文）。
    // 三种失败都只是「少一份列表」，不阻断任何已选项。
    let zrSysFontsCache = null;      // null=没扫过；[]=扫了但拿不到
    let zrSysFontsState = 'idle';    // idle | busy | ok | unsupported | denied | failed
    let zrSysFontsPromise = null;

    /**
     * 扫一次系统字体（结果常驻模块作用域，面板重开不再扫）。
     * @returns {Promise<string[]>} 排好序的族名；失败返回空数组。
     */
    function zrLoadSystemFonts() {
      if (zrSysFontsPromise) return zrSysFontsPromise;
      if (typeof window === 'undefined' || typeof window.queryLocalFonts !== 'function') {
        zrSysFontsState = 'unsupported';
        zrSysFontsCache = [];
        zrSysFontsPromise = Promise.resolve(zrSysFontsCache);
        return zrSysFontsPromise;
      }
      zrSysFontsState = 'busy';
      const adopt = function (fonts) {
        const set = new Set();
        (fonts || []).forEach(function (f) {
          if (f && typeof f.family === 'string' && f.family) set.add(f.family);
        });
        zrSysFontsCache = Array.from(set).sort(function (a, b) { return a.localeCompare(b); });
        zrSysFontsState = zrSysFontsCache.length ? 'ok' : 'failed';
        return zrSysFontsCache;
      };
      // 超时是必需的（真机踩到）：页面不可见/授权被挡时，Chromium 可能让这个 Promise
      // **一直挂起而不 reject**，按钮就永远停在「扫描中…」。到点按失败收口，并清掉
      // pending 以便用户把窗口切到前台后再点一次能真的重试。
      const TIMEOUT = 6000;
      let timer = 0;
      const guard = new Promise(function (resolve) {
        timer = setTimeout(function () {
          zrSysFontsState = 'failed';
          zrSysFontsCache = [];
          zrSysFontsPromise = null;
          resolve(zrSysFontsCache);
        }, TIMEOUT);
      });
      const real = window.queryLocalFonts().then(function (fonts) {
        clearTimeout(timer);
        return adopt(fonts);
      }).catch(function (e) {
        clearTimeout(timer);
        // SecurityError 两种来源：页面不可见（自动化/最小化）、或用户拒绝。
        // 两者对用户的处置不同，但不猜：只把「没拿到」如实说出来。
        const msg = String((e && (e.name + ': ' + e.message)) || e);
        zrSysFontsState = /SecurityError|NotAllowed|denied/i.test(msg) ? 'denied' : 'failed';
        zrSysFontsCache = [];
        zrSysFontsPromise = null;
        return zrSysFontsCache;
      });
      zrSysFontsPromise = Promise.race([real, guard]);
      return zrSysFontsPromise;
    }

    // #region font-choices  (scripts/test-font-family.mjs 会抠出这一段做无头验证，别把标记删了)
    //
    // 中文族名识别（2026-12-18 · issue #7 后续）。
    // 为什么需要：`localeCompare` 把「微软雅黑 / 宋体 / 等线」这类族名和 Inter、Lora 混在一起排，
    // 而中文用户扫到系统字体时，第一个想找的恰恰是这几个；混在几十条拉丁族名中间等于没有。
    //
    // 判据两条，宁可漏判也不误判（误判会把拉丁族名塞进中文组，比不分组更糟）：
    //   ① 族名里含汉字 / 全角标点 —— '微软雅黑'、'思源宋体'、'ＭＳ ゴシック' 之外的全角形；
    //   ② 拉丁转写的中文族名白名单 —— Microsoft YaHei / SimSun / PingFang SC / Source Han Sans 这类
    //      在 `queryLocalFonts` 里返回的是拉丁名，光靠 ① 一条都识别不到。
    // 刻意不收日文/韩文专有族（Yu Gothic / Meiryo / Malgun Gothic）：它们不是中文字体，
    // 混进「中文字体」组只会让分组失去意义。
    const ZR_CJK_NAME_RE = /[\u2e80-\u303f\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uff00-\uffef]/;
    const ZR_ZH_LATIN_RE = new RegExp('^(?:'
      + 'microsoft\\s+yahei|microsoft\\s+jhenghei|msyh|simsun|nsimsun|simhei|simkai|kaiti|fangsong|dengxian'
      + '|songti|heiti|stheiti|stkaiti|stfangsong|stsong|hiragino\\s+sans\\s+gb|pingfang'
      + '|source\\s+han|noto\\s+(?:sans|serif)\\s+(?:sc|cjk)|sarasa|lxgw|wenquanyi|wqy'
      + ')\\b', 'i');

    /**
     * 一个族名看起来是不是「中文字体」。
     * @param {string} fam - 单个族名。
     * @returns {boolean} 是则 true。
     */
    function zrIsChineseFamily(fam) {
      const s = String(fam == null ? '' : fam);
      if (!s) return false;
      return ZR_CJK_NAME_RE.test(s) || ZR_ZH_LATIN_RE.test(s);
    }

    /**
     * 把系统字体族名分成「中文」与「其余」两组（纯函数，便于单测）。
     * 组内用 zh-Hans 排序：中文按拼音、拉丁按字母，各自读起来都顺。
     * @param {string[]} list - 已去重的系统族名。
     * @param {Set<string>} [seen] - 已有选项（随包字体），命中则跳过。
     * @returns {{cjk: string[], latin: string[]}} 两组族名。
     */
    function zrGroupSystemFonts(list, seen) {
      const out = { cjk: [], latin: [] };
      const skip = seen || new Set();
      (list || []).forEach(function (fam) {
        if (!fam || skip.has(fam)) return;
        (zrIsChineseFamily(fam) ? out.cjk : out.latin).push(fam);
      });
      out.cjk.sort(function (a, b) { return a.localeCompare(b, 'zh-Hans'); });
      out.latin.sort(function (a, b) { return a.localeCompare(b); });
      return out;
    }

    /**
     * 下拉选项：随包字体在平铺区；系统字体按「中文字体 / 系统字体」分组，中文组置顶。
     * @returns {{options: Array<[string,string]>, groups: Array<{label: string, options: Array<[string,string]>}>}}
     */
    function zrFontChoices() {
      const options = FONT_CHOICES.slice();
      const seen = new Set(options.map(function (r) { return r[0]; }));
      const split = zrGroupSystemFonts(zrSysFontsCache || [], seen);
      const groups = [];
      // 中文组排在最前：它是中文用户打开下拉时最想找的一组。
      if (split.cjk.length) {
        groups.push({ label: t('panel.type.groupCjk'), options: split.cjk.map(function (f) { return [f, f]; }) });
      }
      if (split.latin.length) {
        groups.push({ label: t('panel.type.groupSys'), options: split.latin.map(function (f) { return [f, f]; }) });
      }
      return { options: options, groups: groups };
    }
    // #endregion font-choices

    /**
     * 本机是否真的装了这个字体族（canvas 宽度比对：装了就与 generic 宽度不同）。
     * 用于「枚举不可用、用户手填」时的诚实反馈——避免又回到静默回落。
     * @param {string} fam - 单个族名（不含逗号列表）。
     * @returns {boolean} 存在返回 true；无法判断时也返回 true（宁可不冤枉）。
     */
    function zrFontExists(fam) {
      const name = String(fam == null ? '' : fam).split(',')[0].replace(/["']/g, '').trim();
      if (!name) return true;
      try {
        const cvs = document.createElement('canvas');
        const c2d = cvs.getContext('2d');
        if (!c2d) return true;
        const probe = 'mmmmmmmmmmlli1O0';
        const generics = ['monospace', 'serif', 'sans-serif'];
        for (let i = 0; i < generics.length; i++) {
          c2d.font = '72px ' + generics[i];
          const w1 = c2d.measureText(probe).width;
          c2d.font = '72px "' + name + '", ' + generics[i];
          const w2 = c2d.measureText(probe).width;
          if (Math.abs(w1 - w2) > 0.5) return true;
        }
        return false;
      } catch (e) { return true; }
    }

    /**
     * 宿主当前设的正文字体（外观设置里那一栏）。用于把「以宿主为准」这条规则说清楚。
     * @returns {string} 用户设的族名列表；没设返回空串。
     */
    function zrHostTextFont() {
      try {
        return String(getComputedStyle(document.body).getPropertyValue('--dsh-font-family-text') || '')
          .split(',')[0].replace(/["']/g, '').trim();
      } catch (e) { return ''; }
    }

    // 下拉选择：比自由输入稳，选项外的历史值单独保留一项，不让用户丢配置
    // `groups` 可选：原生 <optgroup> 分组（系统字体里的「中文字体 / 系统字体」两档靠它区分）。
    function Select(props) {
      const { label, options, groups, value, noEmpty, emptyLabel, onChange } = props;
      const opts = options || [];
      const grps = (groups || []).filter(function (g) { return g && g.options && g.options.length; });
      const all = opts.concat.apply(opts, grps.map(function (g) { return g.options; }));
      const cur = value || '';
      const known = all.map(([optValue]) => optValue).includes(cur);
      return h('div', { className: 'zp-sel-wrap' },
        h('select', {
          className: 'zp-txt zp-sel',
          'aria-label': label,
          value: cur,
          onChange: (ev) => onChange(ev.target.value),
        },
          noEmpty ? null : h('option', { value: '__empty__' }, emptyLabel || t('panel.sel.follow')),
          opts.map(([optValue, optText]) => h('option', { key: optValue, value: optValue }, optText)),
          grps.map((g) => h('optgroup', { key: g.label, label: g.label },
            g.options.map(([optValue, optText]) => h('option', { key: optValue, value: optValue }, optText)))),
          cur && !known ? h('option', { key: '__cur__', value: cur }, t('panel.sel.current', { value: cur })) : null
        )
      );
    }

    function hueGap(a, b) {
      const d = Math.abs(a - b) % 360;
      return Math.min(d, 360 - d);
    }

    // 强调色预设的取色规则（v54）：
    //   1) 先放用户当前的自定义色（否则选中态看不见）；
    //   2) 再放当前主题自带的语义色（品牌 / 成功 / 警告 / 危险 / 链接 / 业务）；
    //   3) 主题自带色通常只有「品牌 + 绿 + 琥珀」三族，直接摆会是一排同色系圆点，
    //      不足时按品牌色的饱和度做色相环偏移补齐 —— 依旧全部由 token 推导，
    //      不含任何写死色值；单色主题（CRT / 荧光）也不会退化成一排灰点。
    function accentOptions(themeId, scheme, current) {
      const tk = tokensFor(themeId, scheme);
      const keys = [
        '--dsw-alias-brand-primary', '--dsw-alias-brand-primary-invert',
        '--dsw-alias-state-business-primary', '--dsw-alias-state-success-primary',
        '--dsw-alias-state-warn-primary', '--dsw-alias-state-error-primary',
        '--dsw-alias-link',
      ];
      const out = [];
      const picked = [];
      const push = (v) => {
        const s = String(v || '');
        // 有的主题这几个槽给的是 rgba()，色板收不了，直接跳过
        if (!/^#[0-9a-fA-F]{6}$/.test(s)) return;
        const hsl = hexHsl(s);
        if (!hsl) return;
        // 同色相 + 近明度视为重复：三个红点摆一排等于没有选择
        if (picked.some((p) => hueGap(p[0], hsl[0]) < 16 && Math.abs(p[2] - hsl[2]) < 0.1)) return;
        picked.push(hsl);
        out.push(s);
      };
      if (current) push(current);
      for (const k of keys) push(tk[k]);
      const brand = hexHsl(tk['--dsw-alias-brand-primary']);
      if (brand) {
        // 单色主题品牌色饱和度≈0，纯旋转会得到一排灰点；明度也压在可视区间内
        const s = brand[1] < 0.12 ? 0.55 : brand[1];
        const l = Math.min(0.62, Math.max(0.38, brand[2]));
        const offsets = [45, 90, 135, 180, 225, 270, 315];
        for (const offset of offsets) {
          if (out.length < 8) push(hslHex((brand[0] + offset) % 360, s, l));
        }
      }
      return out.slice(0, 8);
    }

    // 主题卡：预览块用「该主题自己的」token 上色 —— 这是面板里唯一引用非当前
    // token 的地方（不这样 11 张卡长得一模一样，用户没有选择依据）。
    // schema 由调用方传入当前实际明暗，避免把 dark 值画到浅色模式上。
    // Built-in theme names live in the dictionary: THEMES stores '@theme.<key>' and renders via t().
    function themeLabelOf(raw) {
      return raw && raw.charAt(0) === '@' ? t(`theme.${raw.slice(7)}`) : raw;
    }

    // 界面试样：把一套主题的底 / 表面 / 字 / 品牌 / 语义色搭成一个微型界面。
    // 这是面板里唯一引用非当前 token 的地方 —— 12 张卡不这样会长得一模一样，
    // 用户也没有选择依据。颜色一律经内联 --zp-spec-* 变量交给 CSS，PANEL_CSS 保持零色值。
    function specimenVars(tk) {
      const tokenMap = {
        '--zp-spec-bg': '--dsw-alias-bg-base',
        '--zp-spec-rail': '--dsw-alias-bg-layer-2',
        '--zp-spec-card': '--dsw-alias-bg-layer-3',
        '--zp-spec-line': '--dsw-alias-border-l2',
        '--zp-spec-ink': '--dsw-alias-label-primary',
        '--zp-spec-accent': '--dsw-alias-brand-primary',
        '--zp-spec-ok': '--dsw-alias-state-success-primary',
        '--zp-spec-warn': '--dsw-alias-state-warn-primary',
        '--zp-spec-err': '--dsw-alias-state-error-primary',
      };
      // 旧草稿可能缺某个 token：不写空值，让 CSS 的 var() 兜底。
      const pv = Object.fromEntries(
        Object.entries(tokenMap)
          .filter(([, token]) => tk[token])
          .map(([specVar, token]) => [specVar, tk[token]])
      );
      // 卡面缺 layer-3 时退回 layer-2；两个都没有就不给这个变量。
      const card = tk['--dsw-alias-bg-layer-2'];
      return card ? { ...pv, '--zp-spec-card': pv['--zp-spec-card'] || card } : pv;
    }

    function Specimen(props) {
      const { className, vars } = props;
      return h('span', {
        className: `zp-spec ${className || ''}`,
        style: vars || {}, 'aria-hidden': 'true',
      },
        h('span', { className: 'zp-spec-rail' }),
        h('span', { className: 'zp-spec-bar' }),
        h('span', { className: 'zp-spec-card' },
          h('span', { className: 'zp-spec-ln' }),
          h('span', { className: 'zp-spec-ln is-2' }),
          h('span', { className: 'zp-spec-btn' })
        ),
        h('span', { className: 'zp-spec-dots' },
          h('span', { className: 'zp-spec-dot' }),
          h('span', { className: 'zp-spec-dot is-warn' }),
          h('span', { className: 'zp-spec-dot is-err' })
        )
      );
    }

    // 主题卡：整张卡就是一块界面试样 + 用户可读的名字。
    // 内部 id（zhuoer / vintage-paper）不再上屏：那是系统语言，不是用户语言；
    // 只留在 title 里供排障。
    function Swatch(props) {
      const { scheme, id, active, onPick } = props;
      const def = props.def || {};
      const tk = def[scheme] || def.dark || {};
      const label = themeLabelOf(def.label || id);
      // 色温标签（2026-12-02 评审 D5）：从这套主题自己的品牌色现算「冷/暖/中性」。
      // 2026-12-02 真机采样后从「只进 title」升级为**可见**：浅色模式下 12 张卡的缩略图背景
      // 几乎是一色的奶油白，只有左侧强调条不同，光看名字仍然难分（真机截图取证）。
      // 做法是**卡内一行**、与名字同排，所以卡片高度不变 —— 树里的行数没变，
      // 视觉基线会因文字变化而旧，按发版流程在真机上重采（像素比对不在 verify:all 里）。
      // 筛选器暂不做：会把「当前选中的卡」筛掉的边界情况需要单独设计。
      const tagId = (typeof zrTempTag === 'function') ? zrTempTag(tk) : '';
      const tagText = tagId ? t(`panel.tag.${tagId}`) : '';
      const title = `${label} (${id})${tagText ? ' · ' + tagText : ''}`;
      return h('button', {
        type: 'button', className: 'zp-th', 'data-on': active ? '1' : '0', role: 'radio',
        'aria-checked': active, 'aria-pressed': active, title,
        'aria-label': title,
        onClick: () => onPick(id),
      },
        h(Specimen, { className: 'zp-th-p', vars: specimenVars(tk) }),
        // 名字与色温同排（一行），所以卡片高度与改动前一致。
        h('span', { className: 'zp-th-n' },
          h('span', { className: 'zp-th-nr' },
            h('span', { className: 'zp-th-nm' }, label),
            tagText ? h('span', { className: 'zp-th-tag' }, tagText) : null
          )
        )
      );
    }
