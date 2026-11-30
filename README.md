# proxy-rules

个人代理客户端覆写脚本与场景规则集合。目前收录 FlClash、Sparkle、Clash Verge Rev 的 JavaScript 覆写脚本，以及三种 WiFi Calling 场景版本。

本仓库按客户端与使用场景组织，后续可加入 iOS 代理客户端规则及 metacubexd 相关配置。当前仅发布下表所列文件，不代表已经支持其他客户端或平台。

## 脚本入口

| 客户端 / 场景 | 文件 | 文件头标注版本 | Raw 下载 |
| --- | --- | --- | --- |
| FlClash | [override.js](clients/flclash/override.js) | v16.15 | [Raw](https://raw.githubusercontent.com/alieismy/proxy-rules/main/clients/flclash/override.js) |
| Sparkle | [override.js](clients/sparkle/override.js) | v16.13 | [Raw](https://raw.githubusercontent.com/alieismy/proxy-rules/main/clients/sparkle/override.js) |
| Clash Verge Rev | [override.js](clients/clash-verge-rev/override.js) | v16.9 | [Raw](https://raw.githubusercontent.com/alieismy/proxy-rules/main/clients/clash-verge-rev/override.js) |
| WiFi Calling：英国全网版 | [uk.js](scenarios/wifi-calling/uk.js) | v16.1 | [Raw](https://raw.githubusercontent.com/alieismy/proxy-rules/main/scenarios/wifi-calling/uk.js) |
| WiFi Calling：英国德国版 | [uk-de.js](scenarios/wifi-calling/uk-de.js) | v16.1 | [Raw](https://raw.githubusercontent.com/alieismy/proxy-rules/main/scenarios/wifi-calling/uk-de.js) |
| WiFi Calling：英国德国美国统一版 | [uk-de-us.js](scenarios/wifi-calling/uk-de-us.js) | v16.9 | [Raw](https://raw.githubusercontent.com/alieismy/proxy-rules/main/scenarios/wifi-calling/uk-de-us.js) |

版本来自当前文件头，不能代替 Git 提交标识。上述 Raw 链接随 `main` 更新；需要可复现配置时，把 URL 中的 `main` 替换为已检查的完整提交 SHA。

**2026-11-30：Sparkle v16.13 / FlClash v16.15 / Clash Verge Rev v16.9，移除指定业务组的直连候选。**

- AI、开发工具、谷歌服务三个 `select` 组移除“全局直连”，其余候选及顺序保持不变。
- 保留“全局直连”组、苹果服务、微软服务、下载、漏网之鱼等其他组，以及现有路由、DNS 和空组保护。FlClash 保留 v16.14 的小红书 / 飞书直连配置；WiFi Calling 场景脚本未修改。
- 本次仅调整显式候选，不构成系统级防旁路保证。已通过仓库检查及九组生成配置差异核对；客户端导入后的实际选择及访问结果待验收。

**2026-11-30：Sparkle v16.12 / FlClash v16.13 / Clash Verge Rev v16.8 更新 Claude 分流。**

- 新增 `claude.dev` 后缀匹配，以及 `claude.new`、`claudeacademy.com` 精确匹配，目标均为 `AI`；对应海外 DNS 例外置于集合策略之前。
- 按 [Anthropic 官方入站清单](https://platform.claude.com/docs/en/api/ip-addresses)，将 `160.79.104.0/21` 收窄为 `/23`、`2607:6bc0::/32` 收窄为 `/48`，保留 `153.61.224.0/22`；移除 `IP-ASN,399358` 整个自治系统兜底。IPv6 开关保持原样。
- 保留 Datadog 进程限定规则及验证码、支付、Statsig 等共享服务的既有策略。三份客户端脚本以外的场景脚本不在本次变更范围。
- 三份脚本均已通过仓库检查和 Mihomo v1.19.34 的 `-t` 配置校验；Sparkle v16.12 另已完成用户导入后的实机规则核对、三个域名的 DNS 查询及六个目标的未认证 HTTPS 请求分流验证，范围见下文。FlClash / Clash Verge Rev 未进行本轮实机验证，Claude 登录／对话仍未验收。

**此前 Sparkle v16.11 / FlClash v16.12 基于恢复的 v16.8 / v16.9 修正 DNS 例外优先级；Sparkle 另按用户要求将 TUN 堆栈设置为 `mips`，启停仍由客户端控制。** 明确的域名解析例外前置，国内 `geosite` 策略随后，海外 `geosite` 兜底仍在末尾；解析服务器及业务路由规则保持原样。Mihomo v1.19.34 的前置集合策略命中时，会先于后续域名条目返回，依据见 [策略解析](https://github.com/MetaCubeX/mihomo/blob/v1.19.34/config/config.go#L1340)及[解析器匹配](https://github.com/MetaCubeX/mihomo/blob/v1.19.34/dns/resolver.go#L568)。当前 AI 是普通 `select` 组，生成候选首项为“🇺🇸 手动-US”，实际选择可能沿用 `store-selected` 保存的记录；不含单节点绑定保护。历史实现与证据保留在 [AI 单节点保护历史说明](docs/ai-single-node-guard.md)。本地未发布修订不会更新上述远程 Raw 链接。

## 使用方式与边界

1. 先备份客户端当前配置及覆写内容，选择对应客户端的一份脚本。
2. 在客户端提供的 JavaScript 覆写入口导入或粘贴文件；如果该版本支持远程脚本，可使用表中的 Raw 链接。具体入口以正在使用的客户端版本为准。
3. 这些脚本提供 `main(config)` 入口，不包含节点订阅或代理凭据；输入需要已有 `proxies` 或 `proxy-providers`，两者均为空时抛错。Sparkle / FlClash 保留输入中的动态 provider，由核心按策略组配置纳入候选。
4. 应用后检查最终生成配置、策略组和核心日志，再验证实际访问。TUN 的启停由客户端控制；脚本同时配置 DNS、TUN 参数、嗅探、策略组和路由规则。
5. 出现异常时停用新覆写，恢复备份并重新加载配置。

**每份都是完整覆写脚本。** 它们会替换 `rules`、`proxy-groups`、`rule-providers` 和 DNS 等字段，不是只追加几条规则。WiFi Calling 版本同样包含通用分流；不要把它与普通客户端版直接串联，也不要假定多个完整脚本能够叠加。

现有客户端脚本保留各自的平台差异及分流策略，包括关闭 IPv6 等。Sparkle / FlClash 仍将输入的内联节点写为 `udp: true`，动态 provider 的运行时节点不经过这段处理；节点的 `udp: true` 不能证明上游 UDP 可用。WiFi Calling 文件基于 Sparkle / Mihomo，尚未作为 iOS 客户端原生规则适配。

DNS 监听范围也有差异：Clash Verge Rev 版生成 `0.0.0.0:1053`，其余五份生成 `127.0.0.1:1053`。前者请求监听所有 IPv4 接口，实际能否从其他设备访问仍取决于最终配置、核心监听和系统防火墙；导入前应确认这符合所需的 DNS 访问范围。

## WiFi Calling 版本区别

版本选择与操作顺序见 [WiFi Calling 版本选择与最小实机验证](docs/wifi-calling-validation.md)。文档区分已完成的仓库／核心隔离验证与待完成的手机实测，并给出空组保护、UDP 500/4500 分流、IMS 状态及通话／短信的核对步骤。

| 文件 | 源码中的默认行为与用途 |
| --- | --- |
| `uk.js` | 加载后即把 UK / Vodafone DE 的 ePDG 送入对应策略组，组首项分别为自动 UK / DE；并注入 Vodafone DE 固定 hosts 和对应 IP 规则。没有统一版的 `OFF` 开关。 |
| `uk-de.js` | UK / Vodafone DE 的 ePDG 同样进入对应策略组，组首项分别为自动 UK / DE；普通 DE 组首项为 `DIRECT`。固定地址回退开关默认 `false`，仅关闭该 hosts / IP 回退，不关闭上述域名分流，也不清除输入配置已有的 hosts。 |
| `uk-de-us.js` | `VOWIFI_ACTIVE_PROFILE` 默认 `OFF`：脚本列出的 ePDG DNS 出口和域名规则使用 `DIRECT`，不生成 UDP 500/4500 接管规则，也不新增固定 ePDG hosts。四个 VoWiFi 手动候选组首项为 `REJECT`。`OFF` 不停用通用覆写，也不清除输入配置已有的 hosts。 |

表中“组首项”是生成配置中的顺序；脚本启用了 `store-selected`，客户端保存的历史选择可能继续生效，应用后须核对实际选择。

三个版本保留各自的场景逻辑，不能只按文件名中的国家范围互换，也不能按版本号认定统一版包含普通 Sparkle 版的全部更新。统一版继承 Sparkle v16.4 基线，本次仅同步以下通用修复：

- 三份脚本各 8 个自动测速组均设置 `empty-fallback: REJECT`；修正通用地区筛选、信息节点排除、GAME 标签边界，以及地区组与“其他”组的识别一致性。
- 把 AI Gateway 精确规则移至 Cloudflare 通用直连规则之前；补齐 VS Code 同步规则及 `oaistatsig.com`、`claude.app`、`claudemcpcontent.com` 的 AI 规则与 DNS。
- 英国全网版、英国德国版另同步 OneDrive 的“节点选择”路由与海外 DNS，移除 `dns.strategy`，缩小普通手动选择组的周期检查范围；电话组保留原周期。

本次不调整 App Store、Oracle、漏网之鱼的分流策略。各版 ePDG、hosts 回退及统一版 profile / UDP 端口保护逻辑保持；统一版 VoWiFi 专用候选过滤独立保留。英国全网版和英国德国版的电话组复用通用地区过滤，因此候选节点会随上述筛选修复变化。

核心须支持 [`empty-fallback`](https://wiki.metacubex.one/en/config/proxy-groups/#empty-fallback)；本次实际验证使用 Mihomo v1.19.33，不据此声明最低支持版本。`REJECT` 保护针对过滤后没有候选的自动组，不保证候选全部测速失败时拒绝连接，也不证明节点 UDP、手机 IMS 注册或通话可用。统一版的 VoWiFi 手动候选组保护与自动组空组保护分别生效。其余 `select` 组保留固定候选以避免空组；这不会取消旧版电话组中的 `DIRECT` 候选或已保存的选择，也不会把英国德国版普通 DE 组原有的默认直连改成拒绝。

统一版的 profile、源地址范围与启用步骤见其文件开头注释。WiFi Calling 是否成功仍需要手机流量路径、节点 UDP、运营商条件和 IMS 注册、通话、短信等实际验证。

脚本中的客户端版本、运营商政策、DNS 观测、历史测试结果和故障归因是原文件携带的记录。首次导入及本次通用修复均未重新核验这些历史主张。本次核心隔离验证范围见下文；未进行客户端部署或 WiFi Calling 业务验收。

## 目录与后续扩展

```text
clients/
  flclash/override.js
  sparkle/override.js
  clash-verge-rev/override.js
scenarios/
  wifi-calling/
    uk.js
    uk-de.js
    uk-de-us.js
docs/
  initial-import.md
  wifi-calling-validation.md
scripts/
  check.cjs
```

- 客户端专用内容放在 `clients/<client>/`。未来 iOS 客户端也按实际软件和格式分目录，例如 `clients/surge/`、`clients/shadowrocket/`；有内容时再创建。
- 特定业务场景放在 `scenarios/<scenario>/`，注明目标客户端、格式与叠加方式。
- 未来 metacubexd 相关配置可放在 `integrations/metacubexd/`；实际分流文件按所属核心或客户端归档，并说明接入方式，不预设各平台格式互通。
- 文件路径保持稳定，版本变化由 Git 记录，避免每次更新都更换订阅或下载地址。
- 私人节点、订阅、控制器凭据和本机定制保存在忽略的 `local/` 或 `private/` 中；提交前单独检查。

## 导入、来源与验证

[首次导入记录](docs/initial-import.md) 列出原文件名、目标路径、首次导入 SHA-256 与当时的验证范围。六份脚本首次按来源工作文件逐字节导入；此后三份 WiFi Calling 脚本在本仓库内独立维护，FlClash 也已更新，历史导入哈希不代表更新后的内容。首次导入未修改原项目文件，也未导入源目录的 Git 历史、备份、日志、参考资料或开发工具状态。

2026-11-11，FlClash v16.8 补齐 `wxa.wxs.qq.com` 与 `dns.weixin.qq.com.cn` 的精确 DIRECT 规则，置于广告拦截之前，并同步到原项目的 FlClash 脚本。保留 `info` 日志和 Cloudflare 出口检测规则；本次未加载到客户端，实际生效与微信业务结果待验收。

原脚本保留了历史 SSH 管理规则的变更注释；当前三个客户端版本没有这些私人地址的 SSH 直连例外，应以实际规则为准。

安装 Node.js 后，在仓库根目录运行：

```sh
node scripts/check.cjs
```

检查不需要安装 npm 依赖、不访问网络、不读入个人配置，也不写出生成配置。`check.cjs` 复查六份脚本的语法、18 组配置生成、6 组空输入抛错、规则引用、DNS 监听与 WiFi Calling 默认行为，并检查通用修复、代表性过滤反例、保留的分流策略和各组的空组保护配置。Sparkle / FlClash 另检查 DNS 显式域名例外位于集合策略之前，以及代表域名与国内集合的解析服务器配置。统一版按独立预期表核对 profile 定义，并覆盖 8 个活动 profile × 2 种源地址范围的 UDP 主规则与相邻拒绝规则，以及各国代表 ePDG 的域名路由、DNS 目标和 fake-IP 排除。正则反例使用 JavaScript 引擎，不能代替核心实际过滤。该命令不检查外部规则可达性、发布内容敏感信息或原文件字节同一性，也不能替代客户端及网络验收。

`scripts/check-ai-guard.cjs` 保留为历史 AI 单节点保护实现的专用检查，适用提交与运行方式见 [历史说明](docs/ai-single-node-guard.md)。它不是当前脚本的活动验证入口，不应据此报告当前版本具有 AI 单节点保护。

**2026-11-30：Sparkle v16.12 用户导入后的实机核对与 DNS 查询验证。** 当前运行核心为 Mihomo v1.19.34、`rule` 模式。通过本地控制接口只读获取 `/rules`，按 API 的规则类型名称、逻辑表达式格式及 GeoIP 大小写规范化后，全部 192 条运行规则的类型、匹配内容、目标策略和顺序与已发布脚本一致，均未禁用。确认新增三个域名进入 `AI`，三个官方入站 IP 范围已加载，旧宽网段及 `IP-ASN,399358` 兜底已移除。Datadog 仍限定精确端点与 `claude.exe` 进程；验证码、Stripe、Statsig 的既有目标及规则顺序保持不变。

最终生成配置中，`+.claude.dev`、`claude.new`、`claudeacademy.com` 的 DNS 例外位于策略第 1–3 项，早于第 57 项开始的 `geosite` 集合；上游为 `https://1.1.1.1/dns-query` 与 `https://8.8.8.8/dns-query`。`/configs` 不返回完整 DNS 策略，因此另通过当前核心的 `/dns/query` 对三个原域名分别发起 A 查询，同时使用只读 `/logs?level=debug` 订阅观察上游事件，未更改日志级别。

| 查询域名 | 核心缓存 | 记录到的 DoH 查询上游 | 本次成功响应 | DNS 结果 |
| --- | --- | --- | --- | --- |
| `claude.dev` | 未命中 | `1.1.1.1`、`8.8.8.8` | `1.1.1.1` | `NOERROR`，1 条回答记录 |
| `claude.new` | 未命中 | `1.1.1.1`、`8.8.8.8` | `1.1.1.1` | `NOERROR`，1 条回答记录 |
| `claudeacademy.com` | 未命中 | `1.1.1.1`、`8.8.8.8` | `1.1.1.1` | `NOERROR`，1 条回答记录 |

**验证范围与限制：** 上述上游结论依据三次查询各自的 `resolve … from …` 和成功响应日志，不只依据解析结果或磁盘配置。确认这三个域名在所测 A 查询中使用指定海外解析器；不单独证明 `8.8.8.8` 本次也成功返回，不覆盖所有子域名、记录类型、应用独立 DNS、TUN 接管路径、代理节点出口或 Claude 登录／对话。DNS 查询接口调用核心解析器，不能替代浏览器或应用的端到端验证。IPv6 仍关闭，IPv6 规则已加载不等于 IPv6 流量已验收；共享服务规则不变也不证明动态规则集内容或策略组具体节点不变。

验证未修改配置、切换节点、清缓存、重载或重启客户端；核心通用运行配置前后一致，日志级别保持 `warning`，49 个客户端相关文件前后哈希一致，Sparkle 与 Mihomo 进程 ID 不变，临时日志订阅已关闭。正常 DNS 查询可能自然写入缓存。本次实机结论仅适用于所测 Sparkle 环境，不延伸到 FlClash / Clash Verge Rev。

**2026-11-30：Sparkle v16.12 实际 HTTPS 请求分流验证。** 通过当前运行核心的本地 HTTP 代理入口，对以下目标分别发起不携带账号认证的 HTTPS GET；启用 TLS 证书校验，未自动跟随重定向。同步订阅核心分流日志，每个目标均记录到对应规则及 `using AI`。六次请求均成功建立代理 CONNECT 隧道（200）、通过 TLS 证书校验并收到 HTTP 响应。

| 请求目标 | 核心实际命中规则 | 策略组 | HTTP 结果 |
| --- | --- | --- | --- |
| `https://claude.ai/` | `DomainSuffix(claude.ai)` | `AI` | 403 |
| `https://claude.com/` | `DomainSuffix(claude.com)` | `AI` | 200 |
| `https://api.anthropic.com/v1/models` | `Domain(api.anthropic.com)` | `AI` | 401 |
| `https://claude.dev/` | `DomainSuffix(claude.dev)` | `AI` | 200 |
| `https://claude.new/` | `Domain(claude.new)` | `AI` | 302，指向 `claude.ai` |
| `https://claudeacademy.com/` | `Domain(claudeacademy.com)` | `AI` | 301，指向 `academy.claude.com` |

**分流通过与业务可用性分别判断：** 六个目标的 `AI` 分流命中均有实际请求日志支持。`claude.ai` 的 403 后经只读诊断确认是 Cloudflare 挑战页，不能据此确认浏览器正常使用或认定出口被封，详见下文；API 的 401 对应未携带认证的请求，未验证授权后的 API 或模型调用。两个入口的 301/302 仅证明入口请求及返回的重定向，不证明完整跳转链已通过验证；200 也不等于登录、对话或页面全部依赖可用。上述结果仅覆盖显式使用当前 HTTP 代理入口的六次请求，不替代浏览器、桌面应用或 TUN 接管路径的端到端验收，也不验证出口地域、其他节点或长期稳定性。

本次访问验证未改配置、切换节点、清缓存、重载或重启客户端。核心通用运行配置、`AI` 组当前选择、49 个客户端相关文件哈希及 Sparkle / Mihomo 进程均与验证前一致；临时日志订阅已关闭。实际请求可能自然更新连接统计、日志和缓存。

**2026-11-30：`claude.ai` 403 的只读诊断。** 保持现有 Sparkle 代理入口及节点选择，不登录账号，检查响应头、公开响应正文并做有限对照：

| 诊断请求 | 观察结果 | 证据含义 |
| --- | --- | --- |
| curl 访问 `https://claude.ai/` | 403；`cf-mitigated: challenge`；标题 `Just a moment...`；提示启用 JavaScript 和 Cookie | 已确认是 Cloudflare 浏览器挑战页 |
| 同一请求仅替换为 Chrome 风格 User-Agent | 仍返回具有相同标识的 403 挑战页 | 简单替换 User-Agent 不足以完成挑战 |
| `https://claude.ai/cdn-cgi/trace` | 200；`loc=US`、`colo=LAX`、TLS 1.3 | 当前路径能到达同域名的 Cloudflare 服务；所测请求被识别为美国来源 |
| 无认证访问 `https://api.anthropic.com/v1/models` | 401；JSON `authentication_error`，消息为 `x-api-key header is required`；无挑战标识 | API 返回明确的缺少认证响应，未出现相同挑战页 |

Cloudflare 官方将 [`cf-mitigated: challenge`](https://developers.cloudflare.com/cloudflare-challenges/challenge-types/challenge-pages/detect-response) 定义为挑战页响应标识，并明确说明 [curl 等缺少所需 JavaScript 执行能力的命令行工具不受挑战支持](https://developers.cloudflare.com/cloudflare-challenges/reference/supported-browsers)。因此，本次请求停在 403 的直接原因已确认是浏览器挑战，curl 无法完成该挑战足以解释观测结果；这不等于已经确定站点为什么向该请求发出挑战。

**尚未排除的因素与边界：** 出口 IP 信誉、代理特征可能参与触发挑战，与客户端无法完成挑战可以同时成立。本次未切换出口做对照，也无法读取站点侧风控判定，不能认定出口已被封或出口信誉完全无问题。同域名诊断端点的 200、API 的认证错误以及 `loc=US` 不支持“代理链路整体不可达”这一解释，但不能证明主站对该出口没有更严格的策略，也不能替代 Anthropic 的地域判定或账号可用性验证。[Cloudflare 排查资料](https://developers.cloudflare.com/cloudflare-challenges/troubleshooting/challenge-solve-issues/)也分别列出浏览器、脚本执行及代理／网络因素。

上述命令行诊断期间未改配置、切换节点、重载或重启客户端，49 个客户端相关文件哈希、核心通用运行配置及 Sparkle / Mihomo 进程均保持一致；未公开出口 IP、Cookie 或挑战令牌。

**2026-11-30：Edge 无痕模式访问结果（用户实测反馈）。** 用户反馈：使用 Edge 无痕模式访问 `https://claude.ai/`，完成验证后到达登录页。本次测试约定保持当前节点和客户端运行配置不变、不登录账号；用户反馈确认的是上述浏览器访问结果。助手未独立读取浏览器页面、关联本次浏览器连接日志，或核对测试前后的节点及配置状态。因此，此前“普通浏览器尚未验证”的状态更新为“用户已反馈普通浏览器通过验证并到达登录页”，不表述为助手独立完成浏览器验收。

结合此前 curl 停留在 Cloudflare 挑战页的结果，普通浏览器能够完成验证、命令行请求未能完成挑战，可以解释本次访问结果的差异。在节点及配置保持不变的前提下，该反馈支持当前路径能够到达 Claude 的匿名登录入口，不支持仅凭命令行 403 判定出口完全无法访问 Claude。**浏览器通过验证不排除前述出口 IP 信誉或代理特征参与触发挑战的可能性。**

**验证边界：** 本次浏览器结果仅覆盖完成验证并到达登录页；登录、账号可用性、对话及模型调用功能均未验证，也不证明全部页面依赖、其他节点或长期稳定性。现有证据不支持为本次 curl 403 修改覆写规则、共享验证码分流或更换节点。此次记录更新仅修改 README，不修改客户端运行配置。

2026-11-30，Sparkle v16.12 / FlClash v16.13 / Clash Verge Rev v16.8 的 Claude 分流修订通过 `node scripts/check.cjs`。三份脚本各 3 组合成输入的修改前后配置对照确认：仅有新增域名与 DNS、IP 范围及 ASN 兜底的预期变化，其余字段与原有规则相对顺序保留。使用同一个本地 Mihomo v1.19.34 核心，以虚构 SOCKS5 节点和关闭 TUN 的输入生成配置，在独立目录复制本地公开规则与 GEO 缓存，三份配置的 `-t` 均以退出码 0 通过，日志无 warning/error。该检查为测试后退出，不启动配置承接实际流量；不验证各客户端内嵌核心、最终合并、监听端口、远程规则更新或 Claude 登录／对话。验证期间未重载或重启现有客户端，相关配置文件前后哈希一致。

2026-11-30，Sparkle v16.11 / FlClash v16.12 的 `check.cjs` 检查通过。另以本轮修改前的恢复版本为基线，对两份脚本各 6 组合成输入逐字段比较：生成配置仅有 DNS 策略键顺序变化，策略值及其余字段不变。使用 Mihomo v1.19.34，将规则 provider 映射为本地公开缓存并关闭 TUN / DNS 监听后，两份完整生成规则的 `-t` 解析通过。独立 DNS 夹具保留当前策略顺序，将上游替换为两个回环解析器，使用 `redir-host` 验证：`apps.apple.com`、`itunes.apple.com`、`copilot.microsoft.com`、`marketplace.visualstudio.com` 均选择海外解析器，`api.openai.com` 仍选择海外、`www.baidu.com` 仍选择国内。生产脚本仍为 `fake-ip`；以上不验证缓存新鲜度、远端解析/节点连通性或客户端合并行为，未进行 Sparkle / FlClash 部署及业务验收。

2026-11-10 另用 Mihomo v1.19.33 对三份完整生成配置运行 `-t`，均通过；规则解析使用本机已有的公开规则缓存，未验证外部来源的新鲜度。随后对每份脚本分别运行混合候选、内联节点全被过滤、文件 provider 节点全被过滤三种隔离配置，共读回 72 个自动组，验证实际筛选及空组回退到 `REJECT`。运行配置关闭 TUN、DNS 和代理监听，使用虚构节点及本机检查地址；这些结果不代表客户端导入、远端 UDP 或 WiFi Calling 业务验收。

脚本引用的外部规则及图标包括 Loyalsoldier、Sukka、blackmatrix7 和 Clash Verge Rev 等项目；具体 URL 保留在各文件中，规则加载仍依赖这些外部来源。本次未打包外部规则，也未更改其来源。

仓库暂未指定统一的开源许可证；原有第三方来源和许可边界需要分别保留，不能从仓库公开状态推定这些材料已获得统一授权。
