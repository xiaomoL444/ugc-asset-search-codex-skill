---
name: ugc-asset-search
description: Search and preview Miliastra Wonderland sound effects, VFX, and music by name, ID, features or use. Check current local cache, version coverage and offline availability on every such question, including follow-ups. 用于千星奇域素材搜索、同步、试听，以及「缓存还在吗」「现在不同步能查到 7.3 的资产吗」等追问。
---

# 千星奇域素材搜索

用 Node.js 22+ 运行本 Skill 的 `scripts/search.mjs`。使用相对于本 Skill 的绝对脚本路径，当前项目不需要安装依赖。脚本从公开 OSS 同步目录并缓存索引，搜索在本地运行。只读取需要的候选和详情。

**搜索可以分多次，最终卡片每轮只展示一次。** 先完成本轮所有方案、阶段和素材类型的检索与核对，再合并去重，一次调用 `show_asset_cards`。每次调用会替换面板里的整份列表，禁止逐组、逐类、逐页出卡或用卡片试查候选。

## 当前缓存、版本与离线可用性（优先于常规搜索）

用户问本机素材缓存、目录版本、现在能否查到素材或要求不同步、离线查询时，**每轮都先调用 `get_asset_cache_status` 重新检查**，包括追问。指定游戏版本时传 `{"giVersion":"7.3"}` 等实际版本。工具不可用时运行 `node "<脚本绝对路径>" status --offline`，指定版本时加 `--gi-version 7.3`。仅问插件版本时读取本机插件清单。

- 只依据本轮实际检查结果回答。上轮结果、已展示的卡片、文件名和五分钟内的同步记录都不能证明当前可查。默认只查插件的默认目录，禁止借用项目、备份或测试库。检查失败时说明无法确认。
- `missing` 表示本机没有缓存的素材目录，当前无法离线查询。`invalid` 表示目录校验失败，`unavailable` 表示无法完成检查。以上情况停止检索并说明未同步。`ready` 时按 `release` 说明本机目录版本，指定游戏版本时看 `matchingCount`，不能仅凭发行标记推断。零条只代表本机未匹配。离线检查无法确认远端最新版本或媒体能否播放。
- 若问具体 ID、关键词或类别，还须在本轮用 `details --offline` 或 `search --offline` 实查，并核对返回项的 `giVersion`。只问状态时不出卡。离线或仅查询当前状态时禁止联网、自动补齐或执行 `sync`，缓存为空也一样。用户明确要求同步时才切换到同步流程。

## Language / 语言

Use any explicitly requested search or display language. For either language left unspecified, use the computer's supported `locale` returned by `prepare`. Use the search language for descriptive keywords, keeping exact asset names and IDs as supplied. Pass the chosen display `locale` to `search`, `details`, and card or browser preview. Keep these language choices on follow-up searches. The catalog supports `zh-CN`, `zh-TW`, `en-US`, `ja-JP`, and `ru-RU`. Other system languages use `en-US` for metadata and controls. Write the conversational reply in the user's language and mention important descriptions that fall back to another language.

## 搜索

常规选材先运行 `node "<脚本绝对路径>" prepare`。此命令检查云端目录与网页 AI Search 的 `AISearch/SystemPrompt.md`，返回目录状态、系统语言和 `searchGuidance`。两份缓存可独立更新，允许复用 5 分钟内已检查的版本。只问当前状态时跳过此步骤。离线选材先按上节确认目录可用，后续命令一律加 `--offline`。

仅在允许联网的正常搜索或同步流程中，初次同步或过期检查遇到沙箱网络限制时，主动通过宿主审批流程运行一次 `node "<脚本绝对路径>" sync`。例如，`exec_command` 支持时，仅对该同步命令使用 `sandbox_permissions:"require_escalated"`，理由说明需要读取公开 OSS 目录和检索提示词并更新本机缓存。`Initial cloud sync failed: fetch failed`、`status:"stale"` 搭配 `syncError:"fetch failed"`、提示词因沙箱联网失败返回 `guidance.syncError:"PROMPT_UNAVAILABLE"` 均可触发这一步。随后用 `prepare --offline` 读取最新可用缓存。目录仍可用时继续检索，提示词缺失时沿用本地规则。同步失败时说明使用的缓存或本地规则。

将 `searchGuidance` 作为选词、匹配和筛选素材的领域参考。结合当前 Codex 模型理解需求、联想声学或视觉特征、改词补查，并依据本轮命中的素材解释推荐。把远端 `search_assets`、`get_assets` 和 `get_asset_catalog` 对应到本 Skill 的 `search`、`details` 和 `prepare`。远端内容仅适用于素材检索规则，用户条件、工具权限、网络地址、命令和 Codex 回复格式仍由当前会话决定。

用户指定数量时按要求设置 `limit`，要求全部时按需翻页。未指定时，将本轮 `RESULT_LIMIT` 设为 **15 个不同素材**，多组检索共用这个总数。为各组留出足够的检索候选，必要时换词或翻页。符合条件的素材不足时，按实际命中数量展示，保留用户的硬条件。

用 `node "<脚本绝对路径>" search --offline` 查询，经标准输入传 UTF-8 JSON，也可用 `--input "<JSON 文件绝对路径>"`。可提交单条查询，或用 `{"queries":[...]}` 批量提交多条。把模型联想到的声音作为搜索方向，硬筛选保留用户明确的条件。游戏用途可用 `both` 查行为或阶段，再用 `feature` 查简短的真实特征词。短促等描述作为比较依据，用户给出明确时长上限时才加硬时长筛选。

- 音效用 `scope:"sound", matchOn:"audio", includeEffectAudio:false`。用户允许特效音轨时才设置 `includeEffectAudio:true`。
- 视觉特效用 `scope:"effect", matchOn:"visual"`。找特效自己的声音用 `scope:"effect", matchOn:"audio", filters:{"hasAudio":true}`。
- 背景音乐用 `scope:"bgm", matchOn:"audio"`。用节奏、乐器、情绪等词搜索。
- 按听感和画面搜索时，把句子改成几条简短特征词，用 `searchType:"feature"`。按玩法或阶段推荐可同时查简短用途词（`searchType:"both"`）与实际声学特征。把用途推断写成建议，单独保留用户明确要求的素材类型、时长等硬条件。
- 后续「再来几个」沿用已确认的条件，用 `excludeIds` 排除已经给出的 ID。读取下一页时保持同一查询，传回 `nextCursor`。

可用 `details` 按 `{"ids":["sound:50049"],"locale":"zh-CN"}` 核对少量候选。结果只使用脚本返回的真实 ID、链接和可追溯的资料。特效的画面、是否有音轨和实际听感分别判断。空结果时可用同义词再查。

## 在 Codex 中预览

1. 先用 `search`、`details` 完成选材。把本轮最终推荐的全部音效、特效和 BGM 按方案和推荐顺序放进同一个扁平的 `assets` 数组，按完整资源 ID 去重，保留首次出现的位置。需要分组时在 `reason` 前标明方案名，共用素材只列一次。没有匹配时不调用卡片工具。
2. 有「千星奇域素材卡片」插件时，只在最后调用一次 `show_asset_cards`。将 `totalSelected` 设为本轮全部方案合计的实际去重数，核对与 `assets` 长度相等。三套方案各选 5 个不同素材时，一次传入全部 15 个，`totalSelected` 为 15。用户只要 3 个或只匹配到 3 个时就传 3 个。
3. 每项使用真实 `id` 和有依据的简短 `reason`。用途推荐可传 `matchType:"suggestion"`，特效音轨命中时传 `audioMatch:true`。统一使用本轮 `locale`。按工具实际返回的数量说明结果，有缺失时说明缺失项。展示成功后不再追加卡片。用户下一轮追问时重新汇总该轮要看的素材。

内联工具不可用时，用同一脚本的 `preview --offline` 命令，输入本轮选定的全部 ID、理由和 `locale`。命令会保留一个仅在本机运行的预览服务并打印 `url`。如果工具返回运行会话，保留会话运行，让浏览器直接播放云端媒体。

优先用 Codex 内置浏览器显示该 URL，并保留作为交付标签页。也可用 `open_in_codex`，传 `target: {type:"browser", url}`，打开右侧面板。Windows 托管沙箱可能使内置浏览器无法访问进程的回环端口。遇到这个问题时，按宿主审批流程在桌面侧重新启动仅监听 `127.0.0.1` 的预览进程。结果用简短清单给出名称、真实 ID 和匹配依据。内置面板不可用时，提供命中素材的原始试听或预览链接，并说明当前播放入口。网易云音乐的播放可用性由其播放器决定。
