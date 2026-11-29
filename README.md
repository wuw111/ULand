# ULand 领地系统插件

**发行日期：** 2026/11/27
**当前版本：** v1.0.0_rc.1
**开发版本：** v0.3.8
**适配加载器：** LeviLamina / LLBDS（LegacyScriptEngine-QuickJS）
**发行协议：** CASAL v1.0（Cloud-Aware Source-Available License）
**作者：** wuw111
**BUG反馈群：** 1097933637

> 本版本为 `v1.0.0` 的首个发行候选预览版本（RC），用于正式版发布前的综合验证，建议先在测试服或小规模服务器上试用。

---

## 一、简介

ULand 是一款面向 Minecraft 基岩版服务端（LeviLamina / LegacyScriptEngine-QuickJS）的 2D/3D 领地保护与管理插件。插件针对服务器日常运维与玩家共建场景设计，提供从圈地保护、子领地分级租赁、全服交易与公开参观市场，到周期维护税、数据自动备份热恢复、标准格式迁移导入与 WebHub 网页面板集成的完整领地体系。

---

## 二、安装与升级

### 2.1 安装步骤

1. 确保服务端已正确安装 LeviLamina（或 LLBDS）与 LegacyScriptEngine-QuickJS。
2. 将本目录下的 `ULand` 文件夹整体放入服务端的 `plugins/`（或 `mods/`）目录，形成如下结构：

```text
plugins/ULand/
├── ULand.js
├── manifest.json
├── LICENSE
├── README.md
├── CHANGELOG.md
└── web/
    ├── player.html
    ├── market.html
    └── admin.html
```

> 文件夹名称须保持为 `ULand`，与 `manifest.json` 中的 `name` 一致。

3. 启动服务端。控制台输出以下信息即表示加载成功：

```text
[ULand] ULand v1.0.0_rc.1 加载完成！已加载领地: <数量> 块
```

若服务端同时启用了 WebHub，还会输出：

```text
[ULand] 已成功接入 WebHub 网页管理平台 (v1.0.0_rc.1)
```

### 2.2 首次启动生成目录

首次启动并运行后，插件会自动创建以下配置文件与数据目录：

| 路径 | 说明 |
|---|---|
| `plugins/ULand/config.json` | 插件主配置文件（升级时自动补齐缺失字段，不覆盖已有配置） |
| `plugins/ULand/lands_kv/` | 领地、玩家偏好与离线通知队列的增量键值对数据库（LevelDB） |
| `plugins/ULand/backups/` | 自动与手动全量备份 JSON 快照目录（支持不停服热恢复） |
| `plugins/ULand/import/` | 标准领地数据包导出与迁移导入目录 |
| `logs/ULand/` | 按日拆分的经济流水与操作审计 CSV 日志 |

### 2.3 升级与经济前置

- **升级方式**：覆盖 `ULand.js`、`manifest.json` 及 `web/` 目录下的页面文件即可，原有领地数据与已有配置项不受影响。
- **经济前置**：默认使用 `llmoney` 计费；也支持在 `config.json` 的 `economy.currencies` 中配置计分板（`scoreboard`）经济与多币种。

---

## 三、核心功能概览

### 3.1 2D / 3D 领地圈地与选点向导

- 支持同一服务器内 **2D 全高领地** 与 **3D 立体领地** 并存，可按维度分别配置单价、尺寸上下限与高度范围。
- 支持多种圈地方式：
  - 使用选区工具（默认木锄 `minecraft:wooden_hoe`，支持潜行快速选点）左键/右键分别设定对角点；
  - 使用 `/land pos1`、`/land pos2` 以当前脚下坐标设点；
  - 使用 `/land claim <边长> [2d|3d]` 以脚下为中心一键划定正方形/正方体选区；
  - 使用 `/land` 打开向导菜单逐步确认并购买。
- 选点与预览支持粒子边界提示（主领地默认 `minecraft:villager_happy`，子领地默认 `minecraft:endrod`）与操作音效反馈；玩家可在个人偏好中独立静音或调整偏好。

### 3.2 子领地划区与分级租赁

- 主领地领主可在名下领地内划分子领地，支持将子领地出租给其他玩家（含租金周期、自动续租、手动续租、到期收回策略及管理员强制终止租约）。
- 租约成交、续租、收回与到期等事件会自动写入离线通知队列，玩家下次上线时汇总推送；启用 WebHub 时同步发送站内通知。

### 3.3 主领地交易与公开参观市场

- 支持主领地挂牌出售、子领地挂牌招租与设置公开参观传送点。
- 游戏内「领地交易与租赁市场」「公开参观领地」及「快捷传送」菜单均支持关键词搜索、按维度筛选与价格排序，方便玩家看房、比价与传送。

### 3.4 权限体系与防熊保护

- **39 项细粒度访客权限**：涵盖容器交互、红石与机关、功能方块、建造与方块修改、实体交互与战斗、生活与通行六大分类。
- **4 套预设模板与跨领地复制**：在访客权限设置中内置「私有家园」「商业店铺」「公共参观」「共享农场」4 套一键模板，并支持从名下或有管理权限的其他领地直接复制全部 39 项访客权限。
- **成员分级与黑名单**：支持领主、租客、领地管理员、信任成员与黑名单管理，黑名单玩家将被禁止进入或被驱离领地。
- **11 项环境与跨界防熊保护**：涵盖防爆炸、防火焰蔓延、防农田踩踏、防凋灵破坏、防末影人搬运、防敌对生物生成、防跨界活塞推拉、防跨界流体倒吸（兼容领地内合法发射器流体桶行为）、防跨界漏斗吸取以及边缘植物入侵防护等。

### 3.5 周期维护税、欠费冻结与离线回收

- 可按需开启领地周期维护税（默认关闭），支持配置计费周期、2D/3D 费率、宽限期及宽限期满处理策略。
- 欠费期间领地进入冻结状态并向领主发出通知；同时支持配置长期离线玩家领地自动回收策略。

### 3.6 全量备份、在线热恢复与数据迁移

- **自动与手动备份**：默认每 6 小时检查一次数据变更状态，仅在存在变动时写出全量 JSON 快照（含领地数据、玩家偏好、离线通知与配置）；保护快照与常规历史快照分开保留。
- **在线热恢复**：管理员可在游戏内管理员面板或服务端控制台执行 `/land restore <备份文件名>`，恢复前自动创建保护快照，支持选择仅恢复数据或连同 `config.json` 一并回滚。
- **标准格式导出与迁移导入**：支持一键导出全服标准领地包至 `plugins/ULand/import/`，或导入外部标准 ULand JSON；提供导入前预检、增量合并（自动跳过重叠并重映射冲突 ID）与全量覆盖两种模式。

---

## 四、游戏内命令

主命令为 `/land`（别名 `/ld`）。

### 4.1 玩家常用命令

| 命令 | 说明 |
|---|---|
| `/land` | 打开领地主菜单（处于选点或向导流程中时直达当前步骤） |
| `/land mode [2d\|3d]` | 开启/退出选点模式，或切换 2D / 3D 圈地模式 |
| `/land pos1` / `/land pos2` | 将当前脚下位置设为第 1 / 第 2 选点 |
| `/land claim <边长> [2d\|3d]` | 以脚下为中心按指定边长一键划定选区（边长范围 `4` 至 `256`） |
| `/land buy [名称]` | 直接购买当前选定的主领地，或创建当前选定的子领地 |
| `/land cancel` | 退出圈地模式并清除当前选点 |
| `/land info` | 查看脚下所在领地的详细信息 |
| `/land border` | 点亮脚下所在领地的边界粒子 |
| `/land settp` | 将当前位置设为所在领地的传送点（需领主或管理员权限） |
| `/land tp [领地名或ID]` | 不带参数打开分组快捷传送菜单（支持搜索与维度筛选）；带参数直接传送或匹配检索 |
| `/land trust <玩家名>` | 将指定玩家加入脚下领地的信任成员 |
| `/land untrust <玩家名>` | 将指定玩家移出脚下领地的信任成员 |
| `/land list` | 查看自己拥有的领地列表（OP 与控制台查看全服领地总数） |
| `/land help` | 查看常用命令帮助 |

### 4.2 管理员与控制台命令

| 命令 | 执行权限 | 说明 |
|---|---|---|
| `/land admin` | 仅游戏内 OP | 开启或关闭管理员绕过模式（可无视保护与免费建地） |
| `/land reload` | OP / 控制台 | 热重载 `config.json` 并同步刷新防护监听器、定时器与 WebHub 注册状态 |
| `/land backup` | OP / 控制台 | 立即执行一次全量备份并输出至 `plugins/ULand/backups/` |
| `/land import` | OP / 控制台 | OP 打开迁移导入菜单；控制台列出 `plugins/ULand/import/` 中的待导入文件 |
| `/land importfile <文件名>` | OP / 控制台 | 从 `plugins/ULand/import/` 以增量合并模式导入指定标准 JSON |
| `/land restore <备份文件名>` | OP / 控制台 | 从 `plugins/ULand/backups/` 按指定快照执行在线热恢复 |

---

## 五、网页面板（WebHub 集成）

ULand 支持软接入 WebHub 网页平台；未安装 WebHub 时插件会短暂探测后静默跳过，不影响游戏内任何功能。接入后将在 WebHub 中注册「领地系统」入口，提供 3 个角色页面、3 个概览瓷贴与 12 个远程操作动作：

| 页面 | 适用角色 | 主要能力 |
|---|---|---|
| 我的领地与局部地图（`player.html`） | 玩家 | 展示个人持有、承租与受信任领地的 2D Canvas 交互地图及有限周边邻域（他人未公开且未挂牌领地仅显示为「已占用区域（隐私保护）」轮廓，不泄露领主或内部布局）；支持远程修改基础信息与欢迎语、套用访客权限模板、增删成员、管理续租与下架挂牌 |
| 领地买卖与租赁市场（`market.html`） | 玩家 | 按维度、关键词与价格排序浏览在售主领地、招租子领地与公开参观领地 |
| 全服领地 2D 地图与审计（`admin.html`） | 管理员 | 查看全服全维度 2D 平面地图（支持缩放、拖拽、核心区居中、全图总览、动态比例尺与搜索），查看主/子领地嵌套与租约详情、强制终止租约、手动触发维护税巡检、热重载配置、查看当日经济/审计 CSV 日志与安全创建全量备份 |

> 出于数据安全考虑，高危的备份覆盖恢复与迁移导入操作不开放网页端入口，请通过游戏内 OP 菜单或服务端控制台执行。

---

## 六、配置文件说明

`plugins/ULand/config.json` 在首次启动时生成，并在版本更新时自动补齐新增配置段。管理员也可通过游戏内 `/land` 管理员面板直接可视化调整各项配置并立即生效。

| 配置段 | 说明 |
|---|---|
| `economy` | 币种定义（`llmoney` / `scoreboard`）、各维度 2D/3D 圈地单价与尺寸限制、退款比例、周期维护税与离线清理规则 |
| `market` | 主领地买卖税率、子领地租赁开关与税率、最短/最长租赁周期 |
| `limits` | 单人最大领地数/总面积/最大承租数、领地间距与植物入侵缓冲、子领地数量与手续费上限、名称与欢迎语长度限制、OP 免费购地开关 |
| `selection` | 圈地工具物品、潜行快速选点开关、主/子领地边界粒子类型与预览时长/间隔/点数上限 |
| `sound` | 全局操作音效开关及选点、成功、拒绝、通知音效名称 |
| `webhub` | WebHub 接入开关、站内通知开关、玩家端局部地图邻域半径（`0` 表示关闭）与远程操作开关 |
| `backup` | 自动备份开关、检查间隔（小时）、常规备份保留上限、仅脏数据备份与启动备份开关 |
| `movement` | 玩家移动领地边界检测间隔、ActionBar 提示开关与拒绝提示冷却时间 |
| `guards` | 跨界活塞、流体、漏斗、红石、踩踏压力板、生物生成等防护事件总开关 |
| `defaultVisitorPerms` | 新建领地的 39 项默认访客权限 |
| `defaultEnvFlags` | 新建领地的 11 项默认环境防熊开关 |
| `auditLog` | 按日输出经济流水 CSV 与操作审计 CSV 的开关 |

---

## 七、对外公共 API（`ll.exports`）

其他 LSE 或原生插件可通过 `ll.imports("ULand", "<函数名>")` 调用以下共 30 项公开导出接口：

### 7.1 空间与领地查询

| 导出函数名 | 参数 | 返回值 |
|---|---|---|
| `getLandAt` | `(dimid, x, y, z)` | 命中的领地摘要对象或 `null` |
| `getLandById` | `(landId)` | 领地摘要对象或 `null` |
| `getAllLands` | `()` | 全服所有领地摘要数组 |
| `getPlayerLands` | `(xuid)` | 玩家名下主/子领地摘要数组 |
| `getPlayerTrustedLands` | `(xuid)` | 玩家作为信任成员或管理员加入的领地摘要数组 |
| `getPlayerRents` | `(xuid)` | 玩家当前承租的子领地摘要数组 |
| `getPlayerCurrentLand` | `(xuid)` | 玩家当前脚下所在领地摘要对象或 `null` |
| `getSubLands` | `(parentLandId)` | 指定主领地下属子领地摘要数组 |
| `getMarketLands` | `()` | 当前买卖市场在售主领地摘要数组 |
| `getRentMarketLands` | `()` | 当前租赁市场招租子领地摘要数组 |
| `getLandMembers` | `(landId)` | 成员结构 `{ id, name, isSystem, owner, tenant, admins, members, bans }` 或 `null` |
| `checkOverlap` | `(dimid, mode, bounds, ignoreLandId)` | 检测是否与已有主领地冲突，返回冲突领地摘要或 `null` |
| `getEconomyQuote` | `(xuid, mode, dimid, bounds)` | 购地报价与合法性结果对象 |

### 7.2 信任成员、角色与细粒度权限校验

| 导出函数名 | 参数 | 返回值 |
|---|---|---|
| `isTrustedMember` | `(xuid, landId)` | `Boolean`（领主、租客、管理员或信任成员返回 `true`） |
| `isTrustedMemberAt` | `(xuid, dimid, x, y, z)` | `Boolean`（按坐标定位领地并判定） |
| `getPlayerRole` | `(xuid, landId)` | `"owner" \| "tenant" \| "admin" \| "member" \| "banned" \| "visitor"`，领地不存在返回 `null` |
| `getPlayerRoleAt` | `(xuid, dimid, x, y, z)` | 同上，荒野返回 `null` |
| `isLandOwner` | `(xuid, landId)` | `Boolean` |
| `isLandManager` | `(xuid, landId)` | `Boolean`（含领主、租客、领地管理员及处于绕过模式的 OP） |
| `isPlayerBanned` | `(xuid, landId)` | `Boolean` |
| `hasPerm` | `(xuid, dimid, x, y, z, permKey)` | `Boolean`（校验 39 项细粒度权限之一，荒野返回 `true`） |
| `hasLandPermById` | `(xuid, landId, permKey)` | `Boolean`（按领地 ID 校验权限） |
| `isProtectedInRadius` | `(dimid, x, y, z, radius, flagKey)` | `Boolean` |

### 7.3 跨插件事件订阅与 WebHub 网关

| 导出函数名 | 参数 | 返回值 | 说明 |
|---|---|---|---|
| `onPlayerEnterLeave` | `(namespace, callbackName)` | `Boolean` | 订阅玩家进出领地事件 |
| `offPlayerEnterLeave` | `(namespace, callbackName)` | `Boolean` | 退订进出领地事件 |
| `onLandLifecycle` | `(namespace, callbackName)` | `Boolean` | 订阅全套领地生命周期广播 |
| `offLandLifecycle` | `(namespace, callbackName)` | `Boolean` | 退订生命周期广播 |
| `registerEventListener` | `(eventType, namespace, callbackName)` | `Boolean` | 按指定事件类型或通配符订阅 |
| `unregisterEventListener` | `(eventType, namespace, callbackName)` | `Boolean` | 退订指定事件类型（传 `"*"` 退订全部） |
| `webhub.dispatch` | `(reqJson)` | `String` | WebHub 内部网关分发接口（返回 JSON 字符串） |

支持的 `eventType` 取值：

- **通用组**：`"*"`（全部事件）、`"move"`（全部进出事件）、`"lifecycle"`（全部生命周期广播）
- **玩家进出**：`"land_enter"`、`"land_leave"`（负载字段：`{ event, xuid, uuid, playerName, dimid, x, y, z, timestamp, landId, land, role?, fromLand, toLand }`）
- **生命周期广播**：`"land_create"`、`"subland_create"`、`"land_delete"`、`"land_resize"`、`"land_transfer"`、`"land_member_change"`、`"land_market_change"`、`"land_freeze_change"`、`"land_update"`（负载字段：`{ event, timestamp, actorXuid, actorName, landId, land, detail }`）

**调用示例（在第三方 LSE 插件中）：**

```javascript
ll.exports((ev) => {
    logger.info(`[${ev.event}] 玩家 ${ev.playerName} -> 领地 ${ev.land ? ev.land.name : "无"}`);
}, "MyPlugin", "onULandMove");

ll.exports((ev) => {
    logger.info(`[生命周期:${ev.event}] 领地=${ev.landId} 操作人=${ev.actorName}`);
}, "MyPlugin", "onULandLife");

const onPlayerEnterLeave = ll.imports("ULand", "onPlayerEnterLeave");
const onLandLifecycle = ll.imports("ULand", "onLandLifecycle");

onPlayerEnterLeave("MyPlugin", "onULandMove");
onLandLifecycle("MyPlugin", "onULandLife");
```

---

## 八、授权与反馈

本插件采用 **CASAL v1.0（Cloud-Aware Source-Available License）** 授权，协议全文见同目录 `LICENSE` 文件及 `ULand.js` 开头授权声明。核心要点如下：

- **运行环境限制**：本插件仅限服务端运行；未经作者书面许可，不得将插件本体或衍生作品分发至任何客户端设备。
- **二次开发与公开义务**：允许修改和二次开发；若将修改后的版本用于面向公众的服务器或网络服务，必须免费公开完整对应源码并继续沿用 CASAL v1.0 协议。
- **商业使用与禁止付费**：允许在商业服务器上部署使用；严禁售卖插件文件、将插件文件置于赞助/会员/付费门槛之后，或将插件功能修改为付费解锁。
- **官方发布渠道**：仅限 GitHub、KLPBBS、MineBBS，禁止未经许可的转载。

- **项目地址**：<https://github.com/wuw111/ULand>
- **作者**：wuw111
- **BUG 反馈群**：1097933637

---

## 九、文件说明

| 文件 | 内容 |
|---|---|
| `ULand.js` | 插件主程序（含 CASAL v1.0 授权声明） |
| `manifest.json` | 插件清单文件 |
| `LICENSE` | 发行协议原文（CASAL v1.0） |
| `README.md` | 插件使用与配置说明文档 |
| `CHANGELOG.md` | 发行版本变更记录 |
| `web/player.html` | WebHub 玩家领地与局部地图页面 |
| `web/market.html` | WebHub 领地买卖、租赁与公开参观市场页面 |
| `web/admin.html` | WebHub 管理员全服 2D 地图与审计页面 |
