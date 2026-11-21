# 千星奇域素材搜索 · Codex 插件

[English installation guide](README.md)

在 Codex 里搜索千星奇域的音效、特效和背景音乐。检索在本机运行，结果以卡片显示，支持试听音效、预览特效、查看说明和复制素材 ID。

## 安装要求

- 近期版本的 Codex 桌面端，用于显示回复里的预览卡片。
- [Node.js 22 或更新版本](https://nodejs.org/)，需要能在终端运行 `node --version`。
- 首次同步目录和播放云端素材时需要联网。

## 安装步骤

1. 在终端运行下面两条命令，把 GitHub 仓库加入 Codex 插件市场并安装插件。

   ```sh
   codex plugin marketplace add xiaomoL444/ugc-asset-search-codex-skill
   codex plugin add ugc-asset-search@miliastra-asset-search
   ```

   也可以只运行第一条命令，然后在 Codex 桌面端的**插件**界面选择 **Miliastra Wonderland Assets · 千星奇域素材**，安装 **Miliastra Asset Search · 千星奇域素材搜索**。如果列表里没看到这个市场，重启 Codex。
2. 新开一个 Codex 对话，试试下面这句话。

   > 用 $ugc-asset-search 找 3 个机关到位时的短促金属音效，用素材卡片展示，方便我逐个试听。

首次搜索会同步公开的素材目录和检索规则，缓存保存在 `~/.cache/ugc-asset-search-v1`。如果 Codex 弹出联网审批，允许此次同步即可。同步后在本机检索，音效和特效预览从云存储按需加载，背景音乐使用网易云音乐试听。

## 更新

刷新插件市场，从 GitHub 获取更新，再新开一个对话。

```sh
codex plugin marketplace upgrade miliastra-asset-search
```

插件包含素材搜索 Skill、素材卡片 MCP 服务和构建好的卡片界面。[第三方组件许可](THIRD_PARTY_NOTICES.md)
