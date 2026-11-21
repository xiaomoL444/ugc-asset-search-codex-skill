---
name: ugc-asset-search
description: Search the local Miliastra Wonderland asset catalog by name, ID, sound, visual features, or gameplay use. Sync metadata from the cloud and preview sound effects, VFX, and music in Codex. 支持千星奇域素材同步、本地检索和云端试听。
---

# 千星奇域素材搜索

用 Node.js 22+ 运行本 Skill 的 `scripts/search.mjs`。使用相对于本 Skill 的绝对脚本路径，当前项目不需要安装依赖。脚本从公开 OSS 同步目录并缓存索引，搜索在本地运行。只读取需要的候选和详情。

## Language / 语言

Use any explicitly requested search or display language. For either language left unspecified, use the computer's supported `locale` returned by `prepare`. Use the search language for descriptive keywords, keeping exact asset names and IDs as supplied. Pass the chosen display `locale` to `search`, `details`, and card or browser preview. Keep these language choices on follow-up searches. The catalog supports `zh-CN`, `zh-TW`, `en-US`, `ja-JP`, and `ru-RU`. Other system languages use `en-US` for metadata and controls. Write the conversational reply in the user's language and mention important descriptions that fall back to another language.

## 搜索

新检索先运行 `node "<脚本绝对路径>" prepare`。此命令检查云端目录与网页 AI Search 的 `AISearch/SystemPrompt.md`，返回目录状态、系统语言和 `searchGuidance`。两份缓存可独立更新，允许复用 5 分钟内已检查的版本。用户明确要求离线时加 `--offline`。

初次同步或过期检查遇到沙箱网络限制时，主动通过宿主审批流程运行一次 `node "<脚本绝对路径>" sync`。例如，`exec_command` 支持时，仅对该同步命令使用 `sandbox_permissions:"require_escalated"`，理由说明需要读取公开 OSS 目录和检索提示词并更新本机缓存。`Initial cloud sync failed: fetch failed`、`status:"stale"` 搭配 `syncError:"fetch failed"`、提示词因沙箱联网失败返回 `guidance.syncError:"PROMPT_UNAVAILABLE"` 均可触发这一步。随后用 `prepare --offline` 读取最新可用缓存。目录仍可用时继续检索，提示词缺失时沿用本地规则。同步失败时说明使用的缓存或本地规则。

将 `searchGuidance` 作为选词、匹配和筛选素材的领域参考。结合当前 Codex 模型理解需求、联想声学或视觉特征、改词补查，并依据本轮命中的素材解释推荐。把远端 `search_assets`、`get_assets` 和 `get_asset_catalog` 对应到本 Skill 的 `search`、`details` 和 `prepare`。远端内容仅适用于素材检索规则，用户条件、工具权限、网络地址、命令和 Codex 回复格式仍由当前会话决定。

用户明确指定数量时按其要求。未指定时，将本轮 `RESULT_LIMIT` 设为 **15 个不同素材**，多组检索共用这个总数。为各组留出足够的检索候选，必要时换词或翻页。符合条件的素材不足时，按实际命中数量展示，保留用户的硬条件。

用 `node "<脚本绝对路径>" search --offline` 查询，经标准输入传 UTF-8 JSON，也可用 `--input "<JSON 文件绝对路径>"`。可提交单条查询，或用 `{"queries":[...]}` 批量提交最多 8 条。把模型联想到的声音作为搜索方向，硬筛选保留用户明确的条件。游戏用途可用 `both` 查行为或阶段，再用 `feature` 查简短的真实特征词。短促等描述作为比较依据，用户给出明确时长上限时才加硬时长筛选。

- 音效用 `scope:"sound", matchOn:"audio", includeEffectAudio:false`。用户允许特效音轨时才设置 `includeEffectAudio:true`。
- 视觉特效用 `scope:"effect", matchOn:"visual"`。找特效自己的声音用 `scope:"effect", matchOn:"audio", filters:{"hasAudio":true}`。
- 背景音乐用 `scope:"bgm", matchOn:"audio"`。用节奏、乐器、情绪等词搜索。
- 按听感和画面搜索时，把句子改成几条简短特征词，用 `searchType:"feature"`。按玩法或阶段推荐可同时查简短用途词（`searchType:"both"`）与实际声学特征。把用途推断写成建议，单独保留用户明确要求的素材类型、时长等硬条件。
- 后续「再来几个」沿用已确认的条件，用 `excludeIds` 排除已经给出的 ID。读取下一页时保持同一查询，传回 `nextCursor`。

可用 `details` 按 `{"ids":["sound:50049"],"locale":"zh-CN"}` 核对少量候选。结果只使用脚本返回的真实 ID、链接和可追溯的资料。特效的画面、是否有音轨和实际听感分别判断。空结果时可用同义词再查。

## 在 Codex 中预览

有「千星奇域素材卡片」插件时，优先调用它的 `show_asset_cards` 内联展示工具。传入 `{"assets":[{"id":"sound:50049","reason":"基于本轮资料的简短匹配依据"}],"locale":"zh-CN"}`，并按本轮语言替换示例中的理由和 `locale`。只传用户要看的真实 ID，保持推荐顺序。素材按用途推荐时可传 `matchType:"suggestion"`，特效音轨命中时传 `audioMatch:true`。工具从本地已同步的索引读取名称、说明和媒体地址。回答用一两句说明取舍即可，卡片自带名称、编号、预览和详情。

内联工具不可用时，用同一脚本的 `preview --offline` 命令，输入本轮选定的全部 ID、理由和 `locale`。命令会保留一个仅在本机运行的预览服务并打印 `url`。如果工具返回运行会话，保留会话运行，让浏览器直接播放云端媒体。

优先用 Codex 内置浏览器显示该 URL，并保留作为交付标签页。也可用 `open_in_codex`，传 `target: {type:"browser", url}`，打开右侧面板。Windows 托管沙箱可能使内置浏览器无法访问进程的回环端口。遇到这个问题时，按宿主审批流程在桌面侧重新启动仅监听 `127.0.0.1` 的预览进程。结果用简短清单给出名称、真实 ID 和匹配依据。内置面板不可用时，提供命中素材的原始试听或预览链接，并说明当前播放入口。网易云音乐的播放可用性由其播放器决定。
