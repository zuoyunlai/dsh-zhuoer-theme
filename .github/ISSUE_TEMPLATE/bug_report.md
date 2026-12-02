---
name: 问题反馈 / Bug report
about: 主题显示不对、设置不生效、装完界面异常
title: "[主题 id] 一句话现象"
labels: ["bug"]
body:
  - type: markdown
    attributes:
      value: |
        感谢反馈。下面 4 项填齐能省一轮来回。截图可以直接拖进来。
  - type: input
    id: theme
    attributes:
      label: 当前主题
      description: 设置页顶部显示的名字，或自定义主题的名称；不确定就写「默认」
      placeholder: 卓尔 · 朱砂 / 自定义「xxx」
    validations:
      required: true
  - type: input
    id: versions
    attributes:
      label: DSH 版本 与 插件版本
      description: DSH 版本在「设置 → 关于」；插件版本在「设置 → 插件 → 卓尔主题」页脚（形如 构建 0.7.10）
      placeholder: DSH 0.2.2-rc.5 / 插件 0.7.10
    validations:
      required: true
  - type: textarea
    id: what
    attributes:
      label: 现象（看到了什么 vs 期望看到什么）
      placeholder: |
        看到的：侧栏开了透明度后底纹看不见
        期望：侧栏能透出线稿
    validations:
      required: true
  - type: textarea
    id: steps
    attributes:
      label: 复现步骤
      placeholder: |
        1. 设置 → 卓尔主题 → 底图 → 用主题底纹
        2. 侧栏通透度拉到 70
        3. 看 左侧栏
  - type: textarea
    id: context
    attributes:
      label: 截图 / 其它
      description: 明暗模式、是否开了「纯配色」、是不是自定义主题——这些会直接影响判断
