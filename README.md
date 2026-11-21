# Miliastra Asset Search for Codex

[中文安装说明](README.zh-CN.md)

Search the Miliastra Wonderland catalog for sound effects, visual effects, and background music. Codex runs the search locally and displays results as cards with playback, descriptions, asset IDs, and links.

## Requirements

- A current version of Codex Desktop. The desktop app displays the inline preview cards.
- [Node.js 22 or later](https://nodejs.org/) available on your `PATH`. Check with `node --version`.
- Internet access to the public catalog for the first sync and to the media hosts for previews.

## Install

1. Add the GitHub repository as a Codex marketplace and install the plugin with the Codex CLI.

   ```sh
   codex plugin marketplace add xiaomoL444/ugc-asset-search-codex-skill
   codex plugin add ugc-asset-search@miliastra-asset-search
   ```

   You can also run the first command, then open **Plugins** in Codex Desktop, select **Miliastra Wonderland Assets · 千星奇域素材**, and install **Miliastra Asset Search · 千星奇域素材搜索**. Restart the app if the marketplace does not appear.
2. Start a new Codex chat and try the example below.

   > Use $ugc-asset-search to find three short metallic sounds for a mechanism locking into place. Show them as asset cards so I can preview each one.

The first search syncs the public catalog and search guidance to `~/.cache/ugc-asset-search-v1`. If Codex requests network approval, allow that sync. Results are searched locally after syncing. Sound and VFX previews load on demand from cloud storage. Music previews use NetEase Cloud Music.

## Update

Refresh the marketplace to get updates from GitHub, then start a new chat.

```sh
codex plugin marketplace upgrade miliastra-asset-search
```

The plugin bundles the search skill, the asset card MCP server, and the card UI build. See [third-party notices](THIRD_PARTY_NOTICES.md) for the UI dependencies.
