/*-----------------------------------------------------------------------
ULand 领地插件 - v1.0.0_rc.1
Copyright (c) 2024-2026 wuw111. All rights reserved.
[授权声明 - CASAL v1.0]
本项目采用 Cloud-Aware Source-Available License v1.0（CASAL v1.0）授权，协议全文见同目录 LICENSE 文件。
官方发布渠道仅限 GitHub、KLPBBS、MineBBS，禁止未经许可的转载。
运行环境：本插件仅限服务端运行；未经书面许可，不得将本插件或其衍生作品分发至任何客户端设备。
允许二次开发，但修改后的版本用于面向公众的服务器时，必须公开完整源码并继续沿用 CASAL v1.0 协议。
商业使用：允许在商业服务器上部署使用；禁止售卖插件文件、将插件文件置于付费门槛之后，或把插件功能改为付费解锁。
项目地址：https://github.com/wuw111/ULand
-----------------------------------------------------------------------*/
const PLUGIN_NAME = "ULand";
const VERSION = "1.0.0_rc.1";
const PREFIX = "§b§l[ULand]§r ";
const DIR_PATH = "plugins/" + PLUGIN_NAME;
const CONFIG_PATH = DIR_PATH + "/config.json";
const KV_PATH = DIR_PATH + "/lands_kv";
const LOG_DIR = "logs/" + PLUGIN_NAME;
const BACKUP_DIR = DIR_PATH + "/backups";
const IMPORT_DIR = DIR_PATH + "/import";

logger.setTitle(PLUGIN_NAME);
if (!File.exists(DIR_PATH)) File.mkdir(DIR_PATH);
if (!File.exists(LOG_DIR)) File.mkdir(LOG_DIR);
if (!File.exists(BACKUP_DIR)) File.mkdir(BACKUP_DIR);
if (!File.exists(IMPORT_DIR)) File.mkdir(IMPORT_DIR);

const DIM_NAMES = { "0": "主世界", "1": "下界", "2": "末地" };

function getDimName(dimid) {
    return DIM_NAMES[String(dimid)] || ("维度" + dimid);
}

function formatDate(ts) {
    const d = ts ? new Date(ts) : new Date();
    const pad = (n) => (n < 10 ? "0" + n : String(n));
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
}

function formatDateTime(ts) {
    const d = ts ? new Date(ts) : new Date();
    const pad = (n) => (n < 10 ? "0" + n : String(n));
    return formatDate(d.getTime()) + " " + pad(d.getHours()) + ":" + pad(d.getMinutes()) + ":" + pad(d.getSeconds());
}

function formatDurationHours(sec) {
    const h = Math.max(1, Math.round(sec / 3600));
    if (h >= 24 && h % 24 === 0) return (h / 24) + " 天";
    return h + " 小时";
}

function formatRemainTime(expireAt) {
    const diff = expireAt - Date.now();
    if (diff <= 0) return "即将到期";
    const totalMin = Math.ceil(diff / 60000);
    const days = Math.floor(totalMin / 1440);
    const hours = Math.floor((totalMin % 1440) / 60);
    const mins = totalMin % 60;
    if (days > 0) return days + " 天 " + hours + " 小时";
    if (hours > 0) return hours + " 小时 " + mins + " 分钟";
    return mins + " 分钟";
}

const DEFAULT_CONFIG = {
    economy: {
        defaultCurrency: "default",
        currencies: {
            default: {
                type: "llmoney",
                sbName: "money",
                sbDisplayName: "金币",
                unitName: "金币"
            },
            scoreboardExample: {
                type: "scoreboard",
                sbName: "land_coin",
                sbDisplayName: "领地币",
                unitName: "领地币"
            }
        },
        pricing: {
            refundRate: 0.7,
            tierStepRate: 0.0,
            rounding: "ceil",
            dimensions: {
                "0": {
                    enabled: true,
                    allow2d: true,
                    allow3d: true,
                    price2dPerBlock: 10,
                    price3dBaseArea: 2,
                    price3dPerVolume: 0.5,
                    minSizeX: 4,
                    minSizeZ: 4,
                    maxSizeX: 256,
                    maxSizeZ: 256,
                    minSizeY: 4,
                    maxSizeY: 256,
                    minYLimit: -64,
                    maxYLimit: 319,
                    spawnProtectRadius: 0
                },
                "1": {
                    enabled: true,
                    allow2d: true,
                    allow3d: true,
                    price2dPerBlock: 15,
                    price3dBaseArea: 3,
                    price3dPerVolume: 0.8,
                    minSizeX: 4,
                    minSizeZ: 4,
                    maxSizeX: 128,
                    maxSizeZ: 128,
                    minSizeY: 4,
                    maxSizeY: 128,
                    minYLimit: 0,
                    maxYLimit: 127,
                    spawnProtectRadius: 0
                },
                "2": {
                    enabled: false,
                    allow2d: true,
                    allow3d: true,
                    price2dPerBlock: 20,
                    price3dBaseArea: 4,
                    price3dPerVolume: 1.0,
                    minSizeX: 4,
                    minSizeZ: 4,
                    maxSizeX: 128,
                    maxSizeZ: 128,
                    minSizeY: 4,
                    maxSizeY: 128,
                    minYLimit: 0,
                    maxYLimit: 255,
                    spawnProtectRadius: 0
                }
            }
        },
        billing: {
            defaultModel: "buyout",
            taxCurrency: "default",
            marketCurrency: "default",
            upkeepEnabled: false,
            upkeepCycleHours: 168,
            upkeepRatePerBlock2d: 0.5,
            upkeepRatePerVolume3d: 0.05,
            gracePeriodHours: 72,
            autoDeleteAfterGrace: false,
            inactiveCleanupDays: 0,
            checkIntervalSeconds: 60
        }
    },
    market: {
        enabled: true,
        saleTaxRate: 0.05,
        rentEnabled: true,
        rentTaxRate: 0.05,
        minRentCycleHours: 1,
        maxRentCycleHours: 720
    },
    limits: {
        maxLandsPerPlayer: 5,
        maxTotalAreaPerPlayer: 50000,
        maxRentsPerPlayer: 5,
        minHorizontalGap: 0,
        minVerticalGap: 0,
        plantIntrusionBuffer: 5,
        allowSubLands: true,
        maxSubLandsPerLand: 20,
        minSubLandSide: 2,
        subLandCreateFee: 0,
        maxLandNameLength: 24,
        maxWelcomeLength: 60,
        opFreeBuy: true
    },
    selection: {
        toolItem: "minecraft:wooden_hoe",
        sneakQuickSelect: true,
        particleType: "minecraft:villager_happy",
        subParticleType: "minecraft:endrod",
        previewDurationSeconds: 12,
        previewIntervalMs: 1000,
        maxParticlePoints: 120
    },
    sound: {
        enabled: true,
        selectPos: "random.click",
        success: "random.levelup",
        deny: "note.bass",
        uiNotify: "random.orb"
    },
    webhub: {
        enabled: true,
        notifyEnabled: true,
        playerMapNearbyRadius: 64,
        allowRemoteActions: true
    },
    backup: {
        enabled: true,
        autoIntervalHours: 6,
        maxKeepCount: 20,
        onlyWhenDirty: true,
        backupOnStartup: false
    },
    movement: {
        checkIntervalMs: 1000,
        showActionBar: true,
        denyHintCooldownMs: 1500
    },
    guards: {
        antiCrossPiston: true,
        pistonPush: true,
        redstoneUpdate: true,
        antiCrossLiquid: true,
        antiCrossHopper: true,
        antiEdgePlantIntrusion: true,
        stepOnPressurePlate: true,
        spawnProjectile: false,
        mobTrySpawn: true
    },
    defaultVisitorPerms: {

        chest: false,
        barrel: false,
        shulkerBox: false,
        furnace: false,
        brewer: false,
        redstoneContainer: false,
        otherContainer: false,

        door: true,
        trapdoor: false,
        buttonPlate: true,
        lever: false,
        otherRedstone: false,

        workstation: true,
        anvil: false,
        beacon: false,
        bookshelfLectern: false,
        sign: false,
        otherInteract: false,

        breakBlock: false,
        placeBlock: false,
        crop: false,
        bucket: false,
        ignite: false,
        itemFrame: false,
        armorStand: false,
        otherBuild: false,

        pvp: false,
        attackHostile: true,
        attackFriendly: false,
        tradeVillager: true,
        vehicleContainer: false,
        ride: false,
        fishingHook: false,
        projectile: false,
        otherEntityInteract: false,

        pickupItem: true,
        dropItem: true,
        bed: false,
        teleport: true
    },
    defaultEnvFlags: {
        antiExplode: true,
        antiFireSpread: true,
        antiFarmlandDecay: true,
        antiWither: true,
        antiEnderman: true,
        antiHostileSpawn: false,
        antiCrossPiston: true,
        antiCrossLiquid: true,
        antiCrossHopper: true,
        allowRedstone: true,
        allowPiston: true
    },
    auditLog: {
        economyCsv: true,
        auditCsv: true
    }
};

function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
}

function mergeMissing(target, defaults) {
    let changed = false;
    for (const k in defaults) {
        const dv = defaults[k];
        if (target[k] === undefined || target[k] === null) {
            target[k] = deepClone(dv);
            changed = true;
        } else if (typeof dv === "object" && !Array.isArray(dv) && typeof target[k] === "object" && !Array.isArray(target[k])) {
            if (mergeMissing(target[k], dv)) changed = true;
        }
    }
    return changed;
}

let config = deepClone(DEFAULT_CONFIG);

function loadConfig(isReload) {
    const wasUpkeepEnabled = !!config.economy.billing.upkeepEnabled;
    if (!File.exists(CONFIG_PATH)) {
        config = deepClone(DEFAULT_CONFIG);
        File.writeTo(CONFIG_PATH, JSON.stringify(config, null, 4));
        if (isReload) {
            registerEnabledGuards();
            restartMoveCheckTimer();
            restartBillingTimer(wasUpkeepEnabled);
        }
        return true;
    }
    const raw = File.readFrom(CONFIG_PATH);
    if (raw === null) {
        logger.error("读取配置文件失败: " + CONFIG_PATH);
        return false;
    }
    let parsed = null;
    try {
        parsed = JSON.parse(raw);
    } catch (e) {
        logger.error("解析配置文件 JSON 失败: " + e);
        if (!isReload) {
            config = deepClone(DEFAULT_CONFIG);
            logger.warn("已临时回退默认内存配置，请修复 config.json 后执行 /land reload");
        }
        return false;
    }
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
        logger.error("配置文件根节点必须为 JSON 对象");
        return false;
    }
    if (mergeMissing(parsed, DEFAULT_CONFIG)) {
        File.writeTo(CONFIG_PATH, JSON.stringify(parsed, null, 4));
    }
    config = parsed;
    if (isReload) {
        registerEnabledGuards();
        restartMoveCheckTimer();
        restartBillingTimer(wasUpkeepEnabled);
        restartBackupTimer();
        syncWebHubRegistration();
    }
    return true;
}

loadConfig(false);

const kvDb = new KVDatabase(KV_PATH);
if (!kvDb) {
    logger.fatal("无法打开领地数据库: " + KV_PATH);
    throw new Error("KVDatabase init failed: " + KV_PATH);
}

const landsById = new Map();
const landsByOwner = new Map();
const landsByMember = new Map();
const landsByTenant = new Map();
const subLandsByParent = new Map();
const playerPrefs = new Map();
let nextLandSeq = 10000;
let dataDirtySinceLastBackup = false;

function csvEscape(v) {
    const s = String(v === undefined || v === null ? "" : v);
    if (s.indexOf(",") !== -1 || s.indexOf("\"") !== -1 || s.indexOf("\n") !== -1) {
        return "\"" + s.replace(/\"/g, "\"\"") + "\"";
    }
    return s;
}

function appendCsv(prefixName, header, row) {
    const path = LOG_DIR + "/" + prefixName + "_" + formatDate() + ".csv";
    if (!File.exists(path)) {
        File.writeLine(path, header.join(","));
    }
    File.writeLine(path, row.map(csvEscape).join(","));
}

function writeEconomyLog(action, currency, fromXuid, toXuid, amount, tax, note) {
    if (!config.auditLog.economyCsv) return;
    appendCsv(
        "economy",
        ["time", "action", "currency", "fromXuid", "toXuid", "amount", "tax", "note"],
        [formatDateTime(), action, currency, fromXuid || "", toXuid || "", amount, tax || 0, note || ""]
    );
}

function writeAuditLog(actorXuid, actorName, action, landId, detail) {
    if (!config.auditLog.auditCsv) return;
    appendCsv(
        "audit",
        ["time", "actorXuid", "actorName", "action", "landId", "detail"],
        [formatDateTime(), actorXuid || "", actorName || "", action, landId || "", detail || ""]
    );
}

function addSetEntry(map, key, val) {
    let set = map.get(key);
    if (!set) {
        set = new Set();
        map.set(key, set);
    }
    set.add(val);
}

function removeSetEntry(map, key, val) {
    const set = map.get(key);
    if (!set) return;
    set.delete(val);
    if (set.size === 0) map.delete(key);
}

function registerMemoryIndexes(land) {
    landsById.set(land.id, land);
    if (land.parentId !== null) {
        addSetEntry(subLandsByParent, land.parentId, land.id);
    }
    if (!land.isSystem) {
        addSetEntry(landsByOwner, land.owner.xuid, land.id);
    }
    if (land.market.tenant) {
        addSetEntry(landsByTenant, land.market.tenant.xuid, land.id);
    }
    for (let i = 0; i < land.admins.length; i++) {
        addSetEntry(landsByMember, land.admins[i], land.id);
    }
    for (const mx in land.members) {
        addSetEntry(landsByMember, mx, land.id);
    }
}

function unregisterMemoryIndexes(land) {
    landsById.delete(land.id);
    if (land.parentId !== null) {
        removeSetEntry(subLandsByParent, land.parentId, land.id);
    }
    if (!land.isSystem) {
        removeSetEntry(landsByOwner, land.owner.xuid, land.id);
    }
    if (land.market.tenant) {
        removeSetEntry(landsByTenant, land.market.tenant.xuid, land.id);
    }
    for (let i = 0; i < land.admins.length; i++) {
        removeSetEntry(landsByMember, land.admins[i], land.id);
    }
    for (const mx in land.members) {
        removeSetEntry(landsByMember, mx, land.id);
    }
}

function getSubLandsOf(parentId) {
    const set = subLandsByParent.get(parentId);
    const out = [];
    if (set) {
        set.forEach((id) => out.push(landsById.get(id)));
    }
    return out;
}

function saveLand(land) {
    dataDirtySinceLastBackup = true;
    return kvDb.set("land:" + land.id, land);
}

function allocLandId() {
    nextLandSeq++;
    kvDb.set("meta:seq", nextLandSeq);
    return "L" + nextLandSeq;
}

function getPlayerPref(xuid) {
    let pref = playerPrefs.get(xuid);
    if (pref) return pref;
    const saved = kvDb.get("pref:" + xuid);
    pref = saved || { hideMoveTip: false, muteSound: false };
    if (pref.muteSound === undefined) pref.muteSound = false;
    playerPrefs.set(xuid, pref);
    return pref;
}

function savePlayerPref(xuid, pref) {
    playerPrefs.set(xuid, pref);
    dataDirtySinceLastBackup = true;
    kvDb.set("pref:" + xuid, pref);
}

function playPlayerSound(player, soundKey) {
    if (!config.sound.enabled || !player || player.isSimulatedPlayer()) return;
    if (getPlayerPref(player.xuid).muteSound) return;
    const snd = config.sound[soundKey] || soundKey;
    const safeName = String(player.realName).replace(/"/g, "");
    mc.runcmdEx("playsound " + snd + ' "' + safeName + '"');
}

function pushPlayerNotice(xuid, title, body) {
    const pl = mc.getPlayer(xuid);
    if (pl && !pl.isSimulatedPlayer()) {
        pl.tell(PREFIX + "§e[" + title + "] §f" + body);
        playPlayerSound(pl, "uiNotify");
    } else {
        const key = "notice:" + xuid;
        const list = kvDb.get(key) || [];
        list.push({ ts: Date.now(), title: title, body: body });
        if (list.length > 20) list.splice(0, list.length - 20);
        kvDb.set(key, list);
        dataDirtySinceLastBackup = true;
    }
    if (webhubRegistered && config.webhub.notifyEnabled && ll.hasExported("WebHub", "notify")) {
        ll.imports("WebHub", "notify")(PLUGIN_NAME, xuid, String(title).slice(0, 120), String(body).slice(0, 4000));
    }
}

function readOfflineNotices(xuid) {
    const list = kvDb.get("notice:" + xuid);
    return Array.isArray(list) ? list : [];
}

function flushOfflineNotices(player) {
    const key = "notice:" + player.xuid;
    const list = kvDb.get(key);
    if (!Array.isArray(list) || list.length === 0) return;
    kvDb.delete(key);
    dataDirtySinceLastBackup = true;
    player.tell(PREFIX + "§6===== 离线期间领地通知汇总 (" + list.length + " 条) =====");
    for (let i = 0; i < list.length; i++) {
        const n = list[i];
        player.tell("§7[" + formatDateTime(n.ts) + "] §e" + n.title + "§f：" + n.body);
    }
    playPlayerSound(player, "uiNotify");
}

const CHUNK_OFFSET = 1048576;
const CHUNK_STRIDE = 2097152;
const dimChunks = new Map();

function chunkKey(cx, cz) {
    return (cx + CHUNK_OFFSET) * CHUNK_STRIDE + (cz + CHUNK_OFFSET);
}

function getDimBucketMap(dimid) {
    let m = dimChunks.get(dimid);
    if (!m) {
        m = new Map();
        dimChunks.set(dimid, m);
    }
    return m;
}

function indexLand(land) {
    const m = getDimBucketMap(land.dimid);
    const b = land.bounds;
    const minCx = b.minX >> 4;
    const maxCx = b.maxX >> 4;
    const minCz = b.minZ >> 4;
    const maxCz = b.maxZ >> 4;
    for (let cx = minCx; cx <= maxCx; cx++) {
        for (let cz = minCz; cz <= maxCz; cz++) {
            const key = chunkKey(cx, cz);
            let list = m.get(key);
            if (!list) {
                list = [];
                m.set(key, list);
            }
            if (list.indexOf(land) === -1) list.push(land);
        }
    }
}

function unindexLand(land) {
    const m = dimChunks.get(land.dimid);
    if (!m) return;
    const b = land.bounds;
    const minCx = b.minX >> 4;
    const maxCx = b.maxX >> 4;
    const minCz = b.minZ >> 4;
    const maxCz = b.maxZ >> 4;
    for (let cx = minCx; cx <= maxCx; cx++) {
        for (let cz = minCz; cz <= maxCz; cz++) {
            const key = chunkKey(cx, cz);
            const list = m.get(key);
            if (!list) continue;
            const idx = list.indexOf(land);
            if (idx !== -1) {
                list.splice(idx, 1);
                if (list.length === 0) m.delete(key);
            }
        }
    }
}

function containsPoint(land, ix, iy, iz) {
    const b = land.bounds;
    if (ix < b.minX || ix > b.maxX || iz < b.minZ || iz > b.maxZ) return false;
    if (land.mode === "3d") {
        return iy >= b.minY && iy <= b.maxY;
    }
    return true;
}

function getLandAt(dimid, x, y, z) {
    const m = dimChunks.get(dimid);
    if (!m) return null;
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const iz = Math.floor(z);
    const list = m.get(chunkKey(ix >> 4, iz >> 4));
    if (!list) return null;
    let best = null;
    for (let i = 0; i < list.length; i++) {
        const land = list[i];
        if (!containsPoint(land, ix, iy, iz)) continue;
        if (!best) {
            best = land;
        } else if (land.parentId !== null && best.parentId === null) {
            best = land;
        } else if (land.mode === "3d" && best.mode === "2d") {
            best = land;
        }
    }
    return best;
}

function getLandAtPos(pos) {
    return getLandAt(pos.dimid, pos.x, pos.y, pos.z);
}

function boundsIntersect(modeA, bA, modeB, bB, hGap, vGap) {
    const xOverlap = (bA.minX - hGap) <= bB.maxX && (bA.maxX + hGap) >= bB.minX;
    if (!xOverlap) return false;
    const zOverlap = (bA.minZ - hGap) <= bB.maxZ && (bA.maxZ + hGap) >= bB.minZ;
    if (!zOverlap) return false;
    if (modeA === "2d" || modeB === "2d") return true;
    return (bA.minY - vGap) <= bB.maxY && (bA.maxY + vGap) >= bB.minY;
}

function findOverlap(dimid, mode, bounds, excludeLandId) {
    const m = dimChunks.get(dimid);
    if (!m) return null;
    const hGap = Math.max(0, config.limits.minHorizontalGap | 0);
    const vGap = Math.max(0, config.limits.minVerticalGap | 0);
    const minCx = (bounds.minX - hGap) >> 4;
    const maxCx = (bounds.maxX + hGap) >> 4;
    const minCz = (bounds.minZ - hGap) >> 4;
    const maxCz = (bounds.maxZ + hGap) >> 4;
    const visited = new Set();
    for (let cx = minCx; cx <= maxCx; cx++) {
        for (let cz = minCz; cz <= maxCz; cz++) {
            const list = m.get(chunkKey(cx, cz));
            if (!list) continue;
            for (let i = 0; i < list.length; i++) {
                const other = list[i];
                if (other.id === excludeLandId || other.parentId !== null || visited.has(other.id)) continue;
                visited.add(other.id);
                if (boundsIntersect(mode, bounds, other.mode, other.bounds, hGap, vGap)) {
                    return other;
                }
            }
        }
    }
    return null;
}

function validateInsideParent(parentLand, subMode, subBounds) {
    if (parentLand.parentId !== null) {
        return { ok: false, error: "子领地内部不能再嵌套划分子领地" };
    }
    if (parentLand.mode === "3d" && subMode === "2d") {
        return { ok: false, error: "3D 父领地内部只能划分 3D 子领地" };
    }
    const pb = parentLand.bounds;
    if (subBounds.minX < pb.minX || subBounds.maxX > pb.maxX || subBounds.minZ < pb.minZ || subBounds.maxZ > pb.maxZ) {
        return { ok: false, error: "子领地水平范围必须完全处于父领地 [" + parentLand.name + "] 内部" };
    }
    if (parentLand.mode === "3d" && (subBounds.minY < pb.minY || subBounds.maxY > pb.maxY)) {
        return { ok: false, error: "子领地高度范围必须完全处于父领地 [" + parentLand.name + "] 内部" };
    }
    const dcfg = PricingEngine.getDimConfig(parentLand.dimid);
    if (subMode === "3d" && dcfg && (subBounds.minY < dcfg.minYLimit || subBounds.maxY > dcfg.maxYLimit)) {
        return { ok: false, error: "高度越界，允许范围 Y=" + dcfg.minYLimit + "~" + dcfg.maxYLimit };
    }
    const m = PricingEngine.calcBoundsMetrics(subMode, subBounds);
    const minSide = Math.max(1, config.limits.minSubLandSide | 0);
    if (m.dx < minSide || m.dz < minSide || (subMode === "3d" && m.dy < minSide)) {
        return { ok: false, error: "子领地尺寸过小，各边长最小需 " + minSide + " 格" };
    }
    return { ok: true, metrics: m };
}

function findSubLandOverlap(parentId, subMode, subBounds, excludeSubLandId) {
    const subs = getSubLandsOf(parentId);
    for (let i = 0; i < subs.length; i++) {
        const other = subs[i];
        if (other.id === excludeSubLandId) continue;
        if (boundsIntersect(subMode, subBounds, other.mode, other.bounds, 0, 0)) {
            return other;
        }
    }
    return null;
}

function validateChildrenContained(land, newBounds) {
    const subs = getSubLandsOf(land.id);
    for (let i = 0; i < subs.length; i++) {
        const child = subs[i];
        const cb = child.bounds;
        const xIn = cb.minX >= newBounds.minX && cb.maxX <= newBounds.maxX;
        const zIn = cb.minZ >= newBounds.minZ && cb.maxZ <= newBounds.maxZ;
        const yIn = land.mode === "2d" || (cb.minY >= newBounds.minY && cb.maxY <= newBounds.maxY);
        if (!xIn || !zIn || !yIn) {
            return { ok: false, error: "新范围必须完整包含内部子领地 [" + child.name + "]" };
        }
    }
    return { ok: true };
}

function hasProtectedLandInAABB(dimid, minX, minY, minZ, maxX, maxY, maxZ, flagKey) {
    const m = dimChunks.get(dimid);
    if (!m) return false;
    const minCx = minX >> 4;
    const maxCx = maxX >> 4;
    const minCz = minZ >> 4;
    const maxCz = maxZ >> 4;
    const visited = new Set();
    for (let cx = minCx; cx <= maxCx; cx++) {
        for (let cz = minCz; cz <= maxCz; cz++) {
            const list = m.get(chunkKey(cx, cz));
            if (!list) continue;
            for (let i = 0; i < list.length; i++) {
                const land = list[i];
                if (visited.has(land.id)) continue;
                visited.add(land.id);
                if (!land.envFlags[flagKey]) continue;
                const b = land.bounds;
                if (minX <= b.maxX && maxX >= b.minX && minZ <= b.maxZ && maxZ >= b.minZ) {
                    if (land.mode === "2d" || (minY <= b.maxY && maxY >= b.minY)) {
                        return true;
                    }
                }
            }
        }
    }
    return false;
}

function hasProtectedLandInRadius(dimid, pos, radius, flagKey) {
    const r = Math.ceil(radius);
    return hasProtectedLandInAABB(
        dimid,
        Math.floor(pos.x) - r,
        Math.floor(pos.y) - r,
        Math.floor(pos.z) - r,
        Math.floor(pos.x) + r,
        Math.floor(pos.y) + r,
        Math.floor(pos.z) + r,
        flagKey
    );
}

function normalizeLandRecord(land) {
    land.parentId = (typeof land.parentId === "string" && land.parentId.length > 0) ? land.parentId : null;
    land.isSystem = !!land.isSystem;
    if (land.mode === "2d") {
        land.bounds.minY = null;
        land.bounds.maxY = null;
    }
    if (!Array.isArray(land.admins)) land.admins = [];
    if (!land.members || typeof land.members !== "object" || Array.isArray(land.members)) land.members = {};
    if (!land.bans || typeof land.bans !== "object" || Array.isArray(land.bans)) land.bans = {};
    if (!land.visitorPerms || typeof land.visitorPerms !== "object") land.visitorPerms = {};
    mergeMissing(land.visitorPerms, config.defaultVisitorPerms);
    if (!land.envFlags || typeof land.envFlags !== "object") land.envFlags = {};
    mergeMissing(land.envFlags, config.defaultEnvFlags);
    if (!land.meta || typeof land.meta !== "object") land.meta = {};
    land.meta.welcomeMsg = land.meta.welcomeMsg || "";
    land.meta.leaveMsg = land.meta.leaveMsg || "";
    land.meta.isPublic = !!land.meta.isPublic;
    if (!land.meta.tp || typeof land.meta.tp !== "object") {
        const b = land.bounds;
        land.meta.tp = {
            x: Math.floor((b.minX + b.maxX) / 2) + 0.5,
            y: land.mode === "3d" ? b.minY + 1 : 65,
            z: Math.floor((b.minZ + b.maxZ) / 2) + 0.5,
            dimid: land.dimid
        };
    }
    if (!land.billing || typeof land.billing !== "object") land.billing = {};
    land.billing.model = land.billing.model || config.economy.billing.defaultModel;
    land.billing.currency = land.billing.currency || config.economy.defaultCurrency;
    land.billing.paidAmount = Number(land.billing.paidAmount || 0);
    land.billing.taxRateOverride = (typeof land.billing.taxRateOverride === "number" && Number.isFinite(land.billing.taxRateOverride)) ? land.billing.taxRateOverride : null;
    land.billing.lastPaidAt = (typeof land.billing.lastPaidAt === "number" && Number.isFinite(land.billing.lastPaidAt)) ? land.billing.lastPaidAt : null;
    land.billing.nextDueAt = (typeof land.billing.nextDueAt === "number" && Number.isFinite(land.billing.nextDueAt)) ? land.billing.nextDueAt : null;
    land.billing.graceUntil = (typeof land.billing.graceUntil === "number" && Number.isFinite(land.billing.graceUntil)) ? land.billing.graceUntil : null;
    land.billing.frozen = !!land.billing.frozen;
    if (!land.market || typeof land.market !== "object") land.market = {};
    land.market.status = land.market.status || "none";
    land.market.currency = land.market.currency || config.economy.billing.marketCurrency;
    land.market.price = Number(land.market.price || 0);
    land.market.rentCycleSeconds = Number(land.market.rentCycleSeconds || 0);
    land.market.maxTotalCycles = Number(land.market.maxTotalCycles || 4);
    land.market.allowRenew = land.market.allowRenew !== false;
    land.market.relistOnExpire = land.market.relistOnExpire !== false;
    land.market.tenant = (land.market.tenant && typeof land.market.tenant === "object" && land.market.tenant.xuid) ? land.market.tenant : null;
    land.market.rentExpireAt = (typeof land.market.rentExpireAt === "number" && Number.isFinite(land.market.rentExpireAt)) ? land.market.rentExpireAt : null;
    land.market.autoRenew = !!land.market.autoRenew;
    land.market.preRentSnapshot = (land.market.preRentSnapshot && typeof land.market.preRentSnapshot === "object" && land.market.preRentSnapshot.visitorPerms) ? land.market.preRentSnapshot : null;
    return land;
}

function clearAllLandState(clearExtras) {
    landsById.clear();
    landsByOwner.clear();
    landsByMember.clear();
    landsByTenant.clear();
    subLandsByParent.clear();
    dimChunks.clear();
    playerMoveCache.clear();
    const keys = kvDb.listKey();
    for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        if (k.startsWith("land:")) {
            kvDb.delete(k);
        } else if (clearExtras && (k.startsWith("pref:") || k.startsWith("notice:"))) {
            kvDb.delete(k);
        }
    }
    if (clearExtras) {
        playerPrefs.clear();
    }
}

function loadAllLands() {
    landsById.clear();
    landsByOwner.clear();
    landsByMember.clear();
    landsByTenant.clear();
    subLandsByParent.clear();
    dimChunks.clear();

    const seq = kvDb.get("meta:seq");
    if (typeof seq === "number" && seq >= 10000) nextLandSeq = seq;
    const keys = kvDb.listKey();
    const mainLands = [];
    const subLands = [];
    for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        if (!k.startsWith("land:")) continue;
        const land = kvDb.get(k);
        if (!land) continue;
        normalizeLandRecord(land);
        const m = /^L(\d+)$/.exec(land.id);
        if (m) {
            const num = Number(m[1]);
            if (num > nextLandSeq) nextLandSeq = num;
        }
        if (land.parentId === null) mainLands.push(land);
        else subLands.push(land);
    }
    for (let i = 0; i < mainLands.length; i++) {
        registerMemoryIndexes(mainLands[i]);
        indexLand(mainLands[i]);
    }
    for (let i = 0; i < subLands.length; i++) {
        registerMemoryIndexes(subLands[i]);
        indexLand(subLands[i]);
    }
    const count = mainLands.length + subLands.length;
    logger.info("已加载 " + count + " 块领地数据（主领地 " + mainLands.length + " 块，子领地 " + subLands.length + " 块）");
}

loadAllLands();

function formatCompactTimestamp(ts) {
    const d = ts ? new Date(ts) : new Date();
    const p2 = (n) => (n < 10 ? "0" + n : String(n));
    const p3 = (n) => (n < 10 ? "00" + n : (n < 100 ? "0" + n : String(n)));
    return d.getFullYear() + p2(d.getMonth() + 1) + p2(d.getDate()) + "_" +
        p2(d.getHours()) + p2(d.getMinutes()) + p2(d.getSeconds()) + "_" + p3(d.getMilliseconds());
}

function isSafeJsonFileName(fileName) {
    const s = String(fileName || "").trim();
    if (!s || !s.toLowerCase().endsWith(".json")) return false;
    if (s.indexOf("/") !== -1 || s.indexOf("\\") !== -1 || s.indexOf("..") !== -1) return false;
    return true;
}

function readJsonFile(fullPath, kindLabel) {
    const raw = File.readFrom(fullPath);
    if (!raw) return { ok: false, error: "读取" + kindLabel + "文件失败" };
    try {
        return { ok: true, data: JSON.parse(raw.replace(/^\uFEFF/, "")) };
    } catch (e) {
        return { ok: false, error: "解析" + kindLabel + " JSON 失败: " + e };
    }
}

function listJsonFilesInDir(dirPath) {
    const entries = File.getFilesList(dirPath);
    const out = [];
    for (let i = 0; i < entries.length; i++) {
        const name = entries[i];
        if (!name.toLowerCase().endsWith(".json")) continue;
        const full = dirPath + "/" + name;
        if (File.checkIsDir(full)) continue;
        out.push({
            fileName: name,
            sizeBytes: File.getFileSize(full)
        });
    }
    out.sort((a, b) => b.fileName.localeCompare(a.fileName));
    return out;
}

const BackupService = {
    collectAllFullState(reason) {
        const lands = [];
        landsById.forEach((l) => lands.push(deepClone(l)));
        const prefsOut = {};
        const noticesOut = {};
        const keys = kvDb.listKey();
        for (let i = 0; i < keys.length; i++) {
            const k = keys[i];
            if (k.startsWith("pref:")) {
                const xuid = k.slice(5);
                const val = playerPrefs.get(xuid) || kvDb.get(k);
                if (val) prefsOut[xuid] = deepClone(val);
            } else if (k.startsWith("notice:")) {
                const xuid = k.slice(7);
                const val = kvDb.get(k);
                if (Array.isArray(val) && val.length > 0) noticesOut[xuid] = deepClone(val);
            }
        }
        playerPrefs.forEach((val, xuid) => {
            if (!prefsOut[xuid]) prefsOut[xuid] = deepClone(val);
        });
        return {
            schemaVersion: 1,
            pluginVersion: VERSION,
            createdAt: Date.now(),
            createdAtText: formatDateTime(),
            reason: reason,
            nextLandSeq: nextLandSeq,
            config: deepClone(config),
            lands: lands,
            playerPrefs: prefsOut,
            offlineNotices: noticesOut
        };
    },

    listBackups() {
        return listJsonFilesInDir(BACKUP_DIR);
    },

    pruneOldBackups() {
        const maxKeep = Math.max(3, config.backup.maxKeepCount | 0);
        const maxGuardKeep = Math.max(5, maxKeep);
        const list = this.listBackups();
        let regularCount = 0;
        let guardCount = 0;
        for (let i = 0; i < list.length; i++) {
            const fn = list[i].fileName;
            const isGuard = fn.endsWith("_pre_restore.json") || fn.endsWith("_pre_import.json");
            if (isGuard) {
                guardCount++;
                if (guardCount <= maxGuardKeep) continue;
            } else {
                regularCount++;
                if (regularCount <= maxKeep) continue;
            }
            const fullPath = BACKUP_DIR + "/" + fn;
            if (!File.delete(fullPath)) {
                logger.warn("清理旧备份文件失败: " + fullPath);
            }
        }
    },

    createBackup(reason, actorXuid, actorName) {
        const fileName = "backup_" + formatCompactTimestamp(Date.now()) + "_" + reason + ".json";
        const payload = this.collectAllFullState(reason);
        const jsonStr = JSON.stringify(payload, null, 2);
        const fullPath = BACKUP_DIR + "/" + fileName;
        if (!File.writeTo(fullPath, jsonStr)) {
            return { ok: false, error: "写入备份文件失败: " + fullPath };
        }
        dataDirtySinceLastBackup = false;
        this.pruneOldBackups();
        writeAuditLog(actorXuid || "SYSTEM", actorName || "SYSTEM", "create_backup", "", fileName + " lands=" + payload.lands.length);
        return {
            ok: true,
            fileName: fileName,
            landCount: payload.lands.length,
            prefCount: Object.keys(payload.playerPrefs).length,
            noticeCount: Object.keys(payload.offlineNotices).length,
            sizeBytes: File.getFileSize(fullPath)
        };
    },

    restoreBackup(fileName, restoreConfigFlag, actorXuid, actorName) {
        if (!isSafeJsonFileName(fileName)) {
            return { ok: false, error: "无效的备份文件名" };
        }
        const fullPath = BACKUP_DIR + "/" + fileName;
        if (!File.exists(fullPath)) {
            return { ok: false, error: "备份文件不存在: " + fileName };
        }
        const readRes = readJsonFile(fullPath, "备份");
        if (!readRes.ok) return readRes;
        const payload = readRes.data;
        if (!payload || typeof payload !== "object" || !Array.isArray(payload.lands)) {
            return { ok: false, error: "备份文件结构无效，缺少 lands 数组" };
        }
        for (let i = 0; i < payload.lands.length; i++) {
            const vErr = MigrationService.validateImportLand(payload.lands[i]);
            if (vErr) {
                return { ok: false, error: "备份文件第 #" + i + " 条领地记录损坏: " + vErr };
            }
        }

        const preBak = this.createBackup("pre_restore", actorXuid, actorName);
        if (!preBak.ok) return preBak;

        const mainLands = [];
        const subLands = [];
        for (let i = 0; i < payload.lands.length; i++) {
            const rec = normalizeLandRecord(deepClone(payload.lands[i]));
            if (rec.parentId === null) mainLands.push(rec);
            else subLands.push(rec);
        }

        const hasPrefs = payload.playerPrefs && typeof payload.playerPrefs === "object";
        const hasNotices = payload.offlineNotices && typeof payload.offlineNotices === "object";
        clearAllLandState(true);

        let maxSeq = 10000;
        if (typeof payload.nextLandSeq === "number" && payload.nextLandSeq > maxSeq) maxSeq = payload.nextLandSeq;
        for (let i = 0; i < mainLands.length; i++) {
            const l = mainLands[i];
            const m = /^L(\d+)$/.exec(l.id);
            if (m && Number(m[1]) > maxSeq) maxSeq = Number(m[1]);
            registerMemoryIndexes(l);
            indexLand(l);
            kvDb.set("land:" + l.id, l);
        }
        for (let i = 0; i < subLands.length; i++) {
            const l = subLands[i];
            const m = /^L(\d+)$/.exec(l.id);
            if (m && Number(m[1]) > maxSeq) maxSeq = Number(m[1]);
            registerMemoryIndexes(l);
            indexLand(l);
            kvDb.set("land:" + l.id, l);
        }
        nextLandSeq = maxSeq;
        kvDb.set("meta:seq", nextLandSeq);

        let prefCount = 0;
        if (hasPrefs) {
            for (const xuid in payload.playerPrefs) {
                const p = deepClone(payload.playerPrefs[xuid]);
                if (p && typeof p === "object") {
                    playerPrefs.set(xuid, p);
                    kvDb.set("pref:" + xuid, p);
                    prefCount++;
                }
            }
        }
        let noticeCount = 0;
        if (hasNotices) {
            for (const xuid in payload.offlineNotices) {
                const arr = payload.offlineNotices[xuid];
                if (Array.isArray(arr) && arr.length > 0) {
                    kvDb.set("notice:" + xuid, deepClone(arr));
                    noticeCount++;
                }
            }
        }

        if (restoreConfigFlag && payload.config && typeof payload.config === "object" && !Array.isArray(payload.config)) {
            const nextCfg = deepClone(payload.config);
            mergeMissing(nextCfg, DEFAULT_CONFIG);
            File.writeTo(CONFIG_PATH, JSON.stringify(nextCfg, null, 4));
            loadConfig(true);
        }

        dataDirtySinceLastBackup = false;
        writeAuditLog(actorXuid || "SYSTEM", actorName || "SYSTEM", "restore_backup", "", fileName + " pre=" + preBak.fileName);
        emitLandLifecycleEvent("land_update", null, actorXuid || "SYSTEM", actorName || "SYSTEM", {
            action: "restore_backup",
            fileName: fileName,
            landCount: mainLands.length + subLands.length
        });
        return {
            ok: true,
            fileName: fileName,
            preBackupFile: preBak.fileName,
            restoredLands: mainLands.length + subLands.length,
            restoredPrefs: prefCount,
            restoredNotices: noticeCount
        };
    }
};

const MigrationService = {
    listImportFiles() {
        return listJsonFilesInDir(IMPORT_DIR);
    },

    exportToImportDir(actorXuid, actorName) {
        const fileName = "export_" + formatCompactTimestamp(Date.now()) + ".json";
        const payload = BackupService.collectAllFullState("export");
        const fullPath = IMPORT_DIR + "/" + fileName;
        if (!File.writeTo(fullPath, JSON.stringify(payload, null, 2))) {
            return { ok: false, error: "写出导出文件失败: " + fullPath };
        }
        writeAuditLog(actorXuid || "SYSTEM", actorName || "SYSTEM", "export_data", "", fileName);
        return { ok: true, fileName: fileName, landCount: payload.lands.length };
    },

    validateImportLand(raw) {
        if (!raw || typeof raw !== "object" || Array.isArray(raw)) return "非领地 JSON 对象";
        if (typeof raw.id !== "string" || !raw.id.trim()) return "缺少合法领地 id";
        if (typeof raw.name !== "string" || !raw.name.trim()) return "缺少领地名称 name";
        if (raw.mode !== "2d" && raw.mode !== "3d") return "mode 必须为 2d 或 3d";
        if (!Number.isInteger(raw.dimid) || raw.dimid < 0 || raw.dimid > 2) return "dimid 必须为 0/1/2";
        const b = raw.bounds;
        if (!b || typeof b !== "object" || !Number.isInteger(b.minX) || !Number.isInteger(b.maxX) ||
            !Number.isInteger(b.minZ) || !Number.isInteger(b.maxZ) ||
            b.minX > b.maxX || b.minZ > b.maxZ) {
            return "bounds 水平坐标不合法";
        }
        if (raw.mode === "3d" && (!Number.isInteger(b.minY) || !Number.isInteger(b.maxY) || b.minY > b.maxY)) {
            return "3D 领地 bounds 高度坐标不合法";
        }
        if (!raw.isSystem && (!raw.owner || typeof raw.owner !== "object" || !raw.owner.xuid)) {
            return "非系统领地缺少 owner.xuid";
        }
        return null;
    },

    findOverlapInArray(arr, dimid, mode, bounds) {
        const hGap = Math.max(0, config.limits.minHorizontalGap | 0);
        const vGap = Math.max(0, config.limits.minVerticalGap | 0);
        for (let i = 0; i < arr.length; i++) {
            const other = arr[i];
            if (other.dimid !== dimid) continue;
            if (boundsIntersect(mode, bounds, other.mode, other.bounds, hGap, vGap)) return other;
        }
        return null;
    },

    previewImport(fileName, mode) {
        if (!isSafeJsonFileName(fileName)) return { ok: false, error: "无效的导入文件名" };
        const fullPath = IMPORT_DIR + "/" + fileName;
        if (!File.exists(fullPath)) return { ok: false, error: "导入文件不存在: " + fileName };
        const readRes = readJsonFile(fullPath, "导入");
        if (!readRes.ok) return readRes;
        const parsed = readRes.data;

        const rawLands = Array.isArray(parsed) ? parsed : (parsed && Array.isArray(parsed.lands) ? parsed.lands : null);
        if (!rawLands) return { ok: false, error: "格式不合法：须为领地数组或含 lands 数组的 ULand 标准 JSON" };

        const rawMains = [];
        const rawSubs = [];
        const errors = [];
        for (let i = 0; i < rawLands.length; i++) {
            const item = rawLands[i];
            const err = this.validateImportLand(item);
            if (err) {
                errors.push("#" + i + ": " + err);
                continue;
            }
            const cloned = normalizeLandRecord(deepClone(item));
            if (cloned.parentId === null) rawMains.push(cloned);
            else rawSubs.push(cloned);
        }

        const acceptedMains = [];
        const acceptedMainMap = new Map();
        const conflicts = [];
        for (let i = 0; i < rawMains.length; i++) {
            const ml = rawMains[i];
            if (mode === "merge") {
                const existOverlap = findOverlap(ml.dimid, ml.mode, ml.bounds, null);
                if (existOverlap) {
                    conflicts.push("主领地 [" + ml.name + "] 与本服 [" + existOverlap.name + "] 重叠");
                    continue;
                }
            }
            const batchOverlap = this.findOverlapInArray(acceptedMains, ml.dimid, ml.mode, ml.bounds);
            if (batchOverlap) {
                conflicts.push("主领地 [" + ml.name + "] 与同批 [" + batchOverlap.name + "] 重叠");
                continue;
            }
            acceptedMains.push(ml);
            acceptedMainMap.set(ml.id, ml);
        }

        const acceptedSubs = [];
        const subsByParentTmp = new Map();
        for (let i = 0; i < rawSubs.length; i++) {
            const sl = rawSubs[i];
            const parent = acceptedMainMap.get(sl.parentId);
            if (!parent) {
                conflicts.push("子领地 [" + sl.name + "] 所属父领地 (" + sl.parentId + ") 未进入本次导入");
                continue;
            }
            if (sl.dimid !== parent.dimid) {
                errors.push("子领地 [" + sl.name + "] 维度与父领地不一致");
                continue;
            }
            if (parent.mode === "3d" && sl.mode === "2d") {
                errors.push("子领地 [" + sl.name + "] 为 2D，无法嵌套在 3D 父领地中");
                continue;
            }
            const pb = parent.bounds;
            const sb = sl.bounds;
            if (sb.minX < pb.minX || sb.maxX > pb.maxX || sb.minZ < pb.minZ || sb.maxZ > pb.maxZ ||
                (parent.mode === "3d" && (sb.minY < pb.minY || sb.maxY > pb.maxY))) {
                errors.push("子领地 [" + sl.name + "] 越出父领地 [" + parent.name + "] 边界");
                continue;
            }
            const sibs = subsByParentTmp.get(parent.id) || [];
            let sibOverlap = false;
            for (let j = 0; j < sibs.length; j++) {
                if (boundsIntersect(sl.mode, sb, sibs[j].mode, sibs[j].bounds, 0, 0)) {
                    sibOverlap = true;
                    break;
                }
            }
            if (sibOverlap) {
                conflicts.push("子领地 [" + sl.name + "] 与同级子领地重叠");
                continue;
            }
            sibs.push(sl);
            subsByParentTmp.set(parent.id, sibs);
            acceptedSubs.push(sl);
        }

        const prefsObj = (!Array.isArray(parsed) && parsed.playerPrefs && typeof parsed.playerPrefs === "object") ? parsed.playerPrefs : {};
        const noticesObj = (!Array.isArray(parsed) && parsed.offlineNotices && typeof parsed.offlineNotices === "object") ? parsed.offlineNotices : {};
        return {
            ok: true,
            fileName: fileName,
            mode: mode,
            totalLands: rawLands.length,
            validMainCount: acceptedMains.length,
            validSubCount: acceptedSubs.length,
            conflictCount: conflicts.length,
            invalidCount: errors.length,
            prefCount: Object.keys(prefsObj).length,
            noticeCount: Object.keys(noticesObj).length,
            conflicts: conflicts,
            errors: errors,
            acceptedMains: acceptedMains,
            acceptedSubs: acceptedSubs,
            playerPrefs: prefsObj,
            offlineNotices: noticesObj
        };
    },

    executeImport(fileName, mode, importExtras, actorXuid, actorName) {
        const importMode = mode === "overwrite" ? "overwrite" : "merge";
        const preview = this.previewImport(fileName, importMode);
        if (!preview.ok) return preview;
        const validLands = preview.validMainCount + preview.validSubCount;
        if (importMode === "overwrite" && validLands === 0) {
            return { ok: false, error: "全量覆盖导入失败：文件中无有效可导入的领地记录，已中止操作以保护本服数据" };
        }
        if (importMode === "merge" && validLands === 0 && (!importExtras || (preview.prefCount === 0 && preview.noticeCount === 0))) {
            return { ok: false, error: "增量合并导入失败：无有效可导入的数据（全部冲突或格式异常）" };
        }

        const preBak = BackupService.createBackup("pre_import", actorXuid, actorName);
        if (!preBak.ok) return preBak;

        if (importMode === "overwrite") {
            clearAllLandState(!!importExtras);
            let maxSeq = 10000;
            for (let i = 0; i < preview.acceptedMains.length; i++) {
                const l = preview.acceptedMains[i];
                const m = /^L(\d+)$/.exec(l.id);
                if (m && Number(m[1]) > maxSeq) maxSeq = Number(m[1]);
                registerMemoryIndexes(l);
                indexLand(l);
                kvDb.set("land:" + l.id, l);
            }
            for (let i = 0; i < preview.acceptedSubs.length; i++) {
                const l = preview.acceptedSubs[i];
                const m = /^L(\d+)$/.exec(l.id);
                if (m && Number(m[1]) > maxSeq) maxSeq = Number(m[1]);
                registerMemoryIndexes(l);
                indexLand(l);
                kvDb.set("land:" + l.id, l);
            }
            nextLandSeq = maxSeq;
            kvDb.set("meta:seq", nextLandSeq);
        } else {
            const idRemap = new Map();
            for (let i = 0; i < preview.acceptedMains.length; i++) {
                const l = preview.acceptedMains[i];
                const oldId = l.id;
                if (landsById.has(oldId)) {
                    l.id = allocLandId();
                } else {
                    const m = /^L(\d+)$/.exec(l.id);
                    if (m && Number(m[1]) > nextLandSeq) {
                        nextLandSeq = Number(m[1]);
                        kvDb.set("meta:seq", nextLandSeq);
                    }
                }
                idRemap.set(oldId, l.id);
                registerMemoryIndexes(l);
                indexLand(l);
                kvDb.set("land:" + l.id, l);
            }
            for (let i = 0; i < preview.acceptedSubs.length; i++) {
                const l = preview.acceptedSubs[i];
                if (idRemap.has(l.parentId)) l.parentId = idRemap.get(l.parentId);
                if (landsById.has(l.id)) {
                    l.id = allocLandId();
                } else {
                    const m = /^L(\d+)$/.exec(l.id);
                    if (m && Number(m[1]) > nextLandSeq) {
                        nextLandSeq = Number(m[1]);
                        kvDb.set("meta:seq", nextLandSeq);
                    }
                }
                registerMemoryIndexes(l);
                indexLand(l);
                kvDb.set("land:" + l.id, l);
            }
        }

        let importedPrefs = 0;
        let importedNotices = 0;
        if (importExtras) {
            for (const xuid in preview.playerPrefs) {
                const p = deepClone(preview.playerPrefs[xuid]);
                if (p && typeof p === "object") {
                    playerPrefs.set(xuid, p);
                    kvDb.set("pref:" + xuid, p);
                    importedPrefs++;
                }
            }
            for (const xuid in preview.offlineNotices) {
                const arr = preview.offlineNotices[xuid];
                if (!Array.isArray(arr) || arr.length === 0) continue;
                let merged = importMode === "overwrite" ? [] : readOfflineNotices(xuid).slice();
                merged = merged.concat(deepClone(arr));
                if (merged.length > 20) merged.splice(0, merged.length - 20);
                kvDb.set("notice:" + xuid, merged);
                importedNotices++;
            }
        }

        dataDirtySinceLastBackup = true;
        writeAuditLog(actorXuid || "SYSTEM", actorName || "SYSTEM", "import_data", "", fileName + " mode=" + importMode + " lands=" + (preview.acceptedMains.length + preview.acceptedSubs.length));
        emitLandLifecycleEvent("land_update", null, actorXuid || "SYSTEM", actorName || "SYSTEM", {
            action: "import_data",
            fileName: fileName,
            mode: importMode,
            importedMain: preview.acceptedMains.length,
            importedSub: preview.acceptedSubs.length
        });
        return {
            ok: true,
            fileName: fileName,
            mode: importMode,
            importedMain: preview.acceptedMains.length,
            importedSub: preview.acceptedSubs.length,
            skippedConflict: preview.conflictCount,
            skippedInvalid: preview.invalidCount,
            importedPrefs: importedPrefs,
            importedNotices: importedNotices,
            preBackupFile: preBak.fileName
        };
    }
};

if (config.backup.enabled && config.backup.backupOnStartup) {
    BackupService.createBackup("startup", "SYSTEM", "SYSTEM");
}

const EconomyAdapter = {
    resolveCurrency(currencyKey) {
        const defKey = config.economy.defaultCurrency;
        const key = (currencyKey && config.economy.currencies[currencyKey]) ? currencyKey : defKey;
        return { key: key, cfg: config.economy.currencies[key] };
    },

    ensureScoreObjective(sbName, displayName) {
        let ob = mc.getScoreObjective(sbName);
        if (!ob) {
            ob = mc.newScoreObjective(sbName, displayName || sbName);
        }
        return ob;
    },

    resolveAccount(account) {
        const xuid = account.xuid || "";
        const pl = account.player || (xuid ? mc.getPlayer(xuid) : null);
        let uuid = account.uuid || (pl ? pl.uuid : "");
        if (!uuid && xuid) {
            uuid = data.xuid2uuid(xuid) || "";
        }
        const name = account.name || (pl ? pl.realName : (xuid ? (data.xuid2name(xuid) || "") : ""));
        return { xuid: xuid, uuid: uuid, name: name, player: pl };
    },

    getBalance(account, currencyKey) {
        const { cfg } = this.resolveCurrency(currencyKey);
        const acc = this.resolveAccount(account);
        if (cfg.type === "llmoney") {
            return acc.xuid ? money.get(acc.xuid) : 0;
        }
        this.ensureScoreObjective(cfg.sbName, cfg.sbDisplayName);
        if (acc.player) return acc.player.getScore(cfg.sbName);
        if (acc.uuid) return mc.getPlayerScore(acc.uuid, cfg.sbName);
        return null;
    },

    charge(account, amount, currencyKey, reason) {
        const amt = Math.floor(amount);
        if (amt <= 0) return true;
        const { key, cfg } = this.resolveCurrency(currencyKey);
        const acc = this.resolveAccount(account);
        let ok = false;
        if (cfg.type === "llmoney") {
            const bal = acc.xuid ? money.get(acc.xuid) : 0;
            if (bal < amt) return false;
            ok = acc.xuid ? money.reduce(acc.xuid, amt) : false;
        } else {
            this.ensureScoreObjective(cfg.sbName, cfg.sbDisplayName);
            const bal = acc.player ? acc.player.getScore(cfg.sbName) : (acc.uuid ? mc.getPlayerScore(acc.uuid, cfg.sbName) : null);
            if (bal === null || bal < amt) return false;
            if (acc.player) ok = acc.player.reduceScore(cfg.sbName, amt);
            else ok = mc.reducePlayerScore(acc.uuid, cfg.sbName, amt);
        }
        if (ok) writeEconomyLog("charge", key, acc.xuid, "SYSTEM", amt, 0, reason);
        return ok;
    },

    refund(account, amount, currencyKey, reason) {
        const amt = Math.floor(amount);
        if (amt <= 0) return true;
        const { key, cfg } = this.resolveCurrency(currencyKey);
        const acc = this.resolveAccount(account);
        let ok = false;
        if (cfg.type === "llmoney") {
            ok = acc.xuid ? money.add(acc.xuid, amt) : false;
        } else {
            this.ensureScoreObjective(cfg.sbName, cfg.sbDisplayName);
            if (acc.player) ok = acc.player.addScore(cfg.sbName, amt);
            else if (acc.uuid) ok = mc.addPlayerScore(acc.uuid, cfg.sbName, amt);
        }
        if (ok) writeEconomyLog("refund", key, "SYSTEM", acc.xuid, amt, 0, reason);
        return ok;
    }
};

function roundPrice(raw) {
    const mode = config.economy.pricing.rounding;
    if (mode === "floor") return Math.floor(raw);
    if (mode === "round") return Math.round(raw);
    return Math.ceil(raw);
}

const PricingEngine = {
    getDimConfig(dimid) {
        return config.economy.pricing.dimensions[String(dimid)] || null;
    },

    calcBoundsMetrics(mode, bounds) {
        const dx = bounds.maxX - bounds.minX + 1;
        const dz = bounds.maxZ - bounds.minZ + 1;
        const area = dx * dz;
        const dy = mode === "3d" ? (bounds.maxY - bounds.minY + 1) : 0;
        const volume = mode === "3d" ? (area * dy) : 0;
        return { dx: dx, dy: dy, dz: dz, area: area, volume: volume };
    },

    validateBounds(dimid, mode, bounds, asSystem) {
        const dcfg = this.getDimConfig(dimid);
        if (!dcfg) return { ok: false, error: getDimName(dimid) + " 未在配置中定义" };
        const m = this.calcBoundsMetrics(mode, bounds);
        if (mode === "3d" && (bounds.minY < dcfg.minYLimit || bounds.maxY > dcfg.maxYLimit)) {
            return { ok: false, error: "高度越界，允许范围 Y=" + dcfg.minYLimit + "~" + dcfg.maxYLimit };
        }
        if (!asSystem) {
            if (!dcfg.enabled) return { ok: false, error: getDimName(dimid) + " 未开放圈地" };
            if (mode === "2d" && !dcfg.allow2d) return { ok: false, error: getDimName(dimid) + " 不允许 2D 领地" };
            if (mode === "3d" && !dcfg.allow3d) return { ok: false, error: getDimName(dimid) + " 不允许 3D 领地" };

            if (m.dx < dcfg.minSizeX || m.dz < dcfg.minSizeZ) {
                return { ok: false, error: "尺寸过小，最小需 " + dcfg.minSizeX + "x" + dcfg.minSizeZ };
            }
            if (m.dx > dcfg.maxSizeX || m.dz > dcfg.maxSizeZ) {
                return { ok: false, error: "尺寸过大，最大限制 " + dcfg.maxSizeX + "x" + dcfg.maxSizeZ };
            }
            if (mode === "3d" && (m.dy < dcfg.minSizeY || m.dy > dcfg.maxSizeY)) {
                return { ok: false, error: "3D 高度需在 " + dcfg.minSizeY + "~" + dcfg.maxSizeY + " 之间" };
            }
            if (dcfg.spawnProtectRadius > 0) {
                const r = dcfg.spawnProtectRadius;
                if (bounds.minX <= r && bounds.maxX >= -r && bounds.minZ <= r && bounds.maxZ >= -r) {
                    return { ok: false, error: "该区域位于出生点保护半径 (" + r + " 格) 内，禁止圈地" };
                }
            }
        }
        return { ok: true, metrics: m, dcfg: dcfg };
    },

    calcValuation(mode, dimid, bounds, ownedCount) {
        const dcfg = this.getDimConfig(dimid);
        if (!dcfg) return 0;
        const m = this.calcBoundsMetrics(mode, bounds);
        const base = mode === "2d"
            ? m.area * dcfg.price2dPerBlock
            : (m.area * dcfg.price3dBaseArea + m.volume * dcfg.price3dPerVolume);
        const multiplier = 1 + Math.max(0, ownedCount || 0) * config.economy.pricing.tierStepRate;
        return Math.max(0, roundPrice(base * multiplier));
    },

    quoteCreate(xuid, mode, dimid, bounds, asSystem) {
        const v = this.validateBounds(dimid, mode, bounds, asSystem);
        if (!v.ok) return v;
        const ownedCount = getPlayerMainLandCount(xuid);
        const cost = asSystem ? 0 : this.calcValuation(mode, dimid, bounds, ownedCount);
        const curKey = config.economy.defaultCurrency;
        const { cfg } = EconomyAdapter.resolveCurrency(curKey);
        return {
            ok: true,
            cost: cost,
            currencyKey: curKey,
            unitName: cfg.unitName,
            area: v.metrics.area,
            volume: v.metrics.volume,
            dx: v.metrics.dx,
            dy: v.metrics.dy,
            dz: v.metrics.dz
        };
    },

    quoteResize(xuid, land, newBounds) {
        const v = this.validateBounds(land.dimid, land.mode, newBounds, land.isSystem);
        if (!v.ok) return v;
        const curKey = land.billing.currency;
        const { cfg } = EconomyAdapter.resolveCurrency(curKey);
        if (land.isSystem) {
            return { ok: true, delta: 0, isRefund: false, currencyKey: curKey, unitName: cfg.unitName, metrics: v.metrics };
        }
        const oldVal = this.calcValuation(land.mode, land.dimid, land.bounds, 0);
        const newVal = this.calcValuation(land.mode, land.dimid, newBounds, 0);
        const diff = newVal - oldVal;
        if (diff >= 0) {
            return { ok: true, delta: diff, isRefund: false, currencyKey: curKey, unitName: cfg.unitName, metrics: v.metrics };
        }

        const paidBase = Math.min(oldVal, land.billing.paidAmount);
        const ratio = oldVal > 0 ? Math.min(1, (-diff) / oldVal) : 0;
        const refundAmt = Math.floor(paidBase * ratio * config.economy.pricing.refundRate);
        return { ok: true, delta: refundAmt, isRefund: true, currencyKey: curKey, unitName: cfg.unitName, metrics: v.metrics };
    },

    quoteAbandonRefund(land) {
        if (land.isSystem) return 0;
        if (land.parentId !== null) {
            return Math.max(0, Math.floor(land.billing.paidAmount * config.economy.pricing.refundRate));
        }
        const curVal = this.calcValuation(land.mode, land.dimid, land.bounds, 0);
        const paidBase = Math.min(curVal, land.billing.paidAmount);
        return Math.max(0, Math.floor(paidBase * config.economy.pricing.refundRate));
    }
};

const BillingService = {
    syncUpkeepSchedules(forceResetAll) {
        if (!config.economy.billing.upkeepEnabled) return;
        const now = Date.now();
        const cycleMs = Math.max(1, config.economy.billing.upkeepCycleHours) * 3600000;
        landsById.forEach((land) => {
            if (land.isSystem || land.parentId !== null || land.billing.frozen) return;
            if (forceResetAll || land.billing.nextDueAt === null) {
                land.billing.nextDueAt = now + cycleMs;
                saveLand(land);
            }
        });
    },

    calcUpkeepAmount(land) {
        if (land.isSystem || land.parentId !== null) return 0;
        const m = PricingEngine.calcBoundsMetrics(land.mode, land.bounds);
        const raw = land.mode === "2d"
            ? (m.area * config.economy.billing.upkeepRatePerBlock2d)
            : (m.volume * config.economy.billing.upkeepRatePerVolume3d);
        const factor = land.billing.taxRateOverride !== null ? land.billing.taxRateOverride : 1;
        return Math.max(0, roundPrice(raw * factor));
    },

    payUpkeepAndUnfreeze(player, land) {
        if (land.isSystem || land.parentId !== null) {
            return { ok: false, error: "系统领地或子领地无需缴纳维护税" };
        }
        const amt = this.calcUpkeepAmount(land);
        const curKey = config.economy.billing.taxCurrency;
        const { cfg } = EconomyAdapter.resolveCurrency(curKey);
        if (amt > 0) {
            if (!EconomyAdapter.charge({ xuid: player.xuid, uuid: player.uuid, name: player.realName, player: player }, amt, curKey, "manual_upkeep:" + land.id)) {
                return { ok: false, error: "余额不足，需要 " + amt + " " + cfg.unitName };
            }
        }
        const now = Date.now();
        const cycleMs = Math.max(1, config.economy.billing.upkeepCycleHours) * 3600000;
        land.billing.lastPaidAt = now;
        land.billing.nextDueAt = Math.max(now, land.billing.nextDueAt || now) + cycleMs;
        land.billing.frozen = false;
        land.billing.graceUntil = null;
        saveLand(land);
        writeAuditLog(player.xuid, player.realName, "pay_upkeep", land.id, "amount=" + amt);
        emitLandLifecycleEvent("land_freeze_change", land, player.xuid, player.realName, { action: "unfreeze", amount: amt });
        playPlayerSound(player, "success");
        return { ok: true, amount: amt, unitName: cfg.unitName };
    },

    runCycleCheck(nowTs) {
        const now = nowTs || Date.now();
        const stats = { checked: 0, charged: 0, frozen: 0, reclaimedUpkeep: 0, reclaimedInactive: 0, rentRenewed: 0, rentExpired: 0 };
        const inactiveDays = config.economy.billing.inactiveCleanupDays;
        const upkeepEnabled = config.economy.billing.upkeepEnabled;
        const rentEnabled = config.market.rentEnabled;
        if (inactiveDays <= 0 && !upkeepEnabled && landsByTenant.size === 0) return stats;

        if (landsByTenant.size > 0) {
            const rentedIds = [];
            landsByTenant.forEach((set) => set.forEach((id) => rentedIds.push(id)));
            for (let i = 0; i < rentedIds.length; i++) {
                const sub = landsById.get(rentedIds[i]);
                if (now < sub.market.rentExpireAt) continue;
                if (rentEnabled && sub.market.autoRenew && sub.market.allowRenew && !isLandFrozen(sub)) {
                    const tAcc = { xuid: sub.market.tenant.xuid, uuid: sub.market.tenant.uuid, name: sub.market.tenant.name };
                    const renewRes = executeRenewRent(tAcc, sub, 1, true, now);
                    if (renewRes.ok) {
                        stats.rentRenewed++;
                        pushPlayerNotice(
                            sub.market.tenant.xuid,
                            "自动续租成功",
                            "子领地 [" + sub.name + "] 已自动续租 1 期，扣除 " + renewRes.totalPrice + " " + renewRes.unitName + "。"
                        );
                        continue;
                    }
                    terminateLease("SYSTEM", "SYSTEM", sub, "auto_renew_failed");
                    stats.rentExpired++;
                } else {
                    terminateLease("SYSTEM", "SYSTEM", sub, "rent_expired");
                    stats.rentExpired++;
                }
            }
        }

        if (inactiveDays <= 0 && !upkeepEnabled) return stats;

        const allLands = Array.from(landsById.values());
        const inactiveLimitMs = inactiveDays * 86400000;
        const cycleMs = Math.max(1, config.economy.billing.upkeepCycleHours) * 3600000;
        const graceMs = Math.max(1, config.economy.billing.gracePeriodHours) * 3600000;
        const taxCurKey = config.economy.billing.taxCurrency;

        for (let i = 0; i < allLands.length; i++) {
            const land = allLands[i];
            if (land.isSystem || land.parentId !== null) continue;
            stats.checked++;

            if (inactiveDays > 0 && (now - land.meta.ownerLastSeenAt >= inactiveLimitMs)) {
                if (checkSubLandsDeletable(land).ok) {
                    const oXuid = land.owner.xuid;
                    const oName = land.name;
                    deleteLandCascade("SYSTEM", "SYSTEM", land, "inactive_auto_reclaim", "offlineDays=" + inactiveDays);
                    pushPlayerNotice(oXuid, "领地离线回收", "主领地 [" + oName + "] 因连续离线超过 " + inactiveDays + " 天已被系统自动回收。");
                    stats.reclaimedInactive++;
                    continue;
                }
            }

            if (!upkeepEnabled) continue;

            if (land.billing.nextDueAt === null) {
                land.billing.nextDueAt = now + cycleMs;
                saveLand(land);
                continue;
            }

            if (!land.billing.frozen && now >= land.billing.nextDueAt) {
                const taxAmt = this.calcUpkeepAmount(land);
                if (taxAmt <= 0 || EconomyAdapter.charge({ xuid: land.owner.xuid, uuid: land.owner.uuid, name: land.owner.name }, taxAmt, taxCurKey, "auto_upkeep:" + land.id)) {
                    land.billing.lastPaidAt = now;
                    land.billing.nextDueAt = now + cycleMs;
                    saveLand(land);
                    stats.charged++;
                } else {
                    land.billing.frozen = true;
                    land.billing.graceUntil = now + graceMs;
                    saveLand(land);
                    writeAuditLog("SYSTEM", "SYSTEM", "upkeep_freeze", land.id, "unpaid=" + taxAmt);
                    emitLandLifecycleEvent("land_freeze_change", land, "SYSTEM", "SYSTEM", { action: "freeze", unpaidAmount: taxAmt, graceUntil: land.billing.graceUntil });
                    pushPlayerNotice(land.owner.xuid, "维护税欠费冻结", "主领地 [" + land.name + "] 因余额不足未缴纳维护税 (" + taxAmt + ") 已冻结，请在宽限期内及时补缴解冻！");
                    stats.frozen++;
                }
            }

            if (land.billing.frozen && config.economy.billing.autoDeleteAfterGrace && land.billing.graceUntil !== null && now >= land.billing.graceUntil) {
                if (checkSubLandsDeletable(land).ok) {
                    const oXuid = land.owner.xuid;
                    const oName = land.name;
                    deleteLandCascade("SYSTEM", "SYSTEM", land, "upkeep_expire_reclaim", "graceExpired");
                    pushPlayerNotice(oXuid, "领地欠费回收", "主领地 [" + oName + "] 因欠缴维护税且超过宽限期已被系统回收。");
                    stats.reclaimedUpkeep++;
                }
            }
        }
        return stats;
    }
};

const opBypassXuids = new Set();
const denyHintCooldown = new Map();

const PERM_LABELS = {

    chest: "打开箱子 / 陷阱箱 / 铜箱",
    barrel: "打开木桶",
    shulkerBox: "打开潜影盒",
    furnace: "使用熔炉 / 高炉 / 烟熏炉",
    brewer: "使用酿造台",
    redstoneContainer: "打开发射器 / 投掷器 / 漏斗 / 自动合成器",
    otherContainer: "打开其它容器（兜底）",

    door: "开关门 / 栅栏门",
    trapdoor: "翻动活板门",
    buttonPlate: "按按钮 / 踩压力板",
    lever: "拨动拉杆",
    otherRedstone: "操作其它红石元件（兜底）",

    workstation: "使用工作台 / 附魔台 / 末影箱等常规设施",
    anvil: "使用铁砧",
    beacon: "使用信标",
    bookshelfLectern: "操作讲台 / 雕纹书架",
    sign: "编辑 / 涂蜡告示牌",
    otherInteract: "其它功能方块交互（兜底）",

    breakBlock: "破坏普通方块",
    placeBlock: "放置普通方块",
    crop: "收割 / 播种农作物与撒骨粉",
    bucket: "使用水桶 / 岩浆桶 / 生物桶",
    ignite: "打火石 / 火焰弹点火",
    itemFrame: "操作与放置物品展示框",
    armorStand: "操作与放置盔甲架",
    otherBuild: "放置载具 / 水晶 / 刷怪蛋 / 工具改性等其它修改（兜底）",

    pvp: "玩家间 PVP 攻击",
    attackHostile: "攻击敌对生物",
    attackFriendly: "攻击友好生物 / 村民 / 宠物 / 载具",
    tradeVillager: "与村民 / 流浪商人交易",
    vehicleContainer: "打开箱子矿车 / 漏斗矿车 / 运输船 / 坐骑背包",
    ride: "骑乘船 / 矿车 / 坐骑",
    fishingHook: "使用钓鱼竿拉扯实体",
    projectile: "发射弹射物",
    otherEntityInteract: "喂食 / 剪毛 / 拴绳 / 染色等其它实体交互（兜底）",

    pickupItem: "拾取掉落物",
    dropItem: "丢弃物品",
    bed: "使用床 / 重生锚",
    teleport: "访客传送至此领地"
};

const PERM_GROUPS = [
    { title: "1. 容器类权限（箱子/木桶/潜影盒/发射器/兜底）", keys: ["chest", "barrel", "shulkerBox", "furnace", "brewer", "redstoneContainer", "otherContainer"] },
    { title: "2. 红石与机关（门/活板门/按钮踏板/拉杆/兜底）", keys: ["door", "trapdoor", "buttonPlate", "lever", "otherRedstone"] },
    { title: "3. 功能方块交互（工作台/铁砧/信标/书架/告示牌/兜底）", keys: ["workstation", "anvil", "beacon", "bookshelfLectern", "sign", "otherInteract"] },
    { title: "4. 建造与方块修改（破坏/放置/农作物/桶/点火/展示框/兜底）", keys: ["breakBlock", "placeBlock", "crop", "bucket", "ignite", "itemFrame", "armorStand", "otherBuild"] },
    { title: "5. 实体交互与战斗（PVP/打怪/村民交易/载具容器/骑乘/兜底）", keys: ["pvp", "attackHostile", "attackFriendly", "tradeVillager", "vehicleContainer", "ride", "fishingHook", "projectile", "otherEntityInteract"] },
    { title: "6. 生活与通行（拾取/丢弃/床与重生锚/传送）", keys: ["pickupItem", "dropItem", "bed", "teleport"] }
];

const ENV_LABELS = {
    antiExplode: "防爆炸破坏与炸伤",
    antiFireSpread: "防火焰蔓延",
    antiFarmlandDecay: "防非成员踩踏耕地",
    antiWither: "防凋灵破坏方块",
    antiEnderman: "防末影人搬运方块",
    antiHostileSpawn: "禁止领地内自然刷怪",
    antiCrossPiston: "防跨界活塞推拉",
    antiCrossLiquid: "防跨界液体流入",
    antiCrossHopper: "防跨界漏斗吸吐物品",
    allowRedstone: "允许领地内红石信号传递",
    allowPiston: "允许领地内活塞推动"
};

function buildPermPresetMap(allowKeys) {
    const out = {};
    const allowSet = new Set(allowKeys);
    for (const k in PERM_LABELS) {
        out[k] = allowSet.has(k);
    }
    return out;
}

const VISITOR_PERM_PRESETS = [
    {
        id: "private",
        title: "私有家园（严格防打扰）",
        desc: "禁止开门、传送与全部设施交互，仅放行打怪/拾取/丢弃。",
        perms: buildPermPresetMap(["attackHostile", "pickupItem", "dropItem"])
    },
    {
        id: "shop",
        title: "商业店铺（欢迎顾客光顾）",
        desc: "允许传送、开关门、按钮踏板、常规设施与村民交易，严禁容器、拉杆与建造。",
        perms: buildPermPresetMap(["door", "trapdoor", "buttonPlate", "workstation", "tradeVillager", "attackHostile", "pickupItem", "dropItem", "teleport"])
    },
    {
        id: "public_visit",
        title: "公共参观（仅游览通行）",
        desc: "允许传送参观、开关门与按钮踏板，禁止箱子、功能方块与任何修改行为。",
        perms: buildPermPresetMap(["door", "buttonPlate", "attackHostile", "pickupItem", "dropItem", "teleport"])
    },
    {
        id: "shared_farm",
        title: "共享农场（开放作物与补给箱）",
        desc: "允许收割播种、打开箱子/木桶/熔炉与门禁，禁止破坏建筑、放水点火与 PVP。",
        perms: buildPermPresetMap(["chest", "barrel", "furnace", "door", "trapdoor", "buttonPlate", "workstation", "crop", "attackHostile", "pickupItem", "dropItem", "teleport"])
    }
];

function isLandRented(land) {
    return land.market.status === "rented" && land.market.tenant !== null;
}

function isLandTenant(land, xuid) {
    return isLandRented(land) && land.market.tenant.xuid === xuid;
}

function isSpecialSubLand(land) {
    return land.parentId !== null && (isLandRented(land) || land.billing.frozen);
}

function isLandFrozen(land) {
    if (land.billing.frozen) return true;
    if (land.parentId !== null) {
        const parent = landsById.get(land.parentId);
        if (parent && parent.billing.frozen) return true;
    }
    return false;
}

function resolveRole(land, xuid) {
    if (!xuid) return "visitor";
    if (isLandRented(land)) {
        if (land.market.tenant.xuid === xuid) return "tenant";
        if (land.admins.indexOf(xuid) !== -1) return "admin";
        if (land.bans[xuid]) return "banned";
        if (land.members[xuid]) return "member";
        return "visitor";
    }
    if (!land.isSystem && land.owner.xuid === xuid) return "owner";
    if (land.admins.indexOf(xuid) !== -1) return "admin";
    if (land.parentId !== null && !isSpecialSubLand(land)) {
        const parent = landsById.get(land.parentId);
        if (parent) {
            if (!parent.isSystem && parent.owner.xuid === xuid) return "owner";
            if (parent.admins.indexOf(xuid) !== -1) return "admin";
        }
    }
    if (land.bans[xuid]) return "banned";
    if (land.members[xuid]) return "member";
    return "visitor";
}

function isManagerRole(role) {
    return role === "owner" || role === "tenant" || role === "admin";
}

function hasLandPerm(land, xuid, permKey) {
    if (opBypassXuids.has(xuid)) return true;
    if (isLandFrozen(land) && permKey !== "teleport" && permKey !== "pickupItem" && permKey !== "dropItem") {
        return false;
    }
    const role = resolveRole(land, xuid);
    if (role === "owner" || role === "tenant" || role === "admin") return true;
    if (role === "banned") return false;
    if (role === "member") {
        const override = land.members[xuid].perms;
        if (override[permKey] !== undefined) return !!override[permKey];
        return true;
    }
    return !!land.visitorPerms[permKey];
}

function shouldSendHint(xuid, hintKey) {
    const now = Date.now();
    let perPlayer = denyHintCooldown.get(xuid);
    if (!perPlayer) {
        perPlayer = new Map();
        denyHintCooldown.set(xuid, perPlayer);
    }
    const last = perPlayer.get(hintKey) || 0;
    if (now - last < config.movement.denyHintCooldownMs) return false;
    perPlayer.set(hintKey, now);
    return true;
}

function notifyDeny(player, actionKey, land) {
    if (!shouldSendHint(player.xuid, actionKey)) return;
    playPlayerSound(player, "deny");
    if (isLandFrozen(land)) {
        player.tell("§c[领地冻结] §f领地 §e" + land.name + " §f因欠缴维护税已冻结，请领主在 /land 管理面板补缴解冻！", 5);
        return;
    }
    const label = PERM_LABELS[actionKey] || actionKey;
    const ownerName = land.isSystem ? "系统领地" : land.owner.name;
    player.tell("§c[领地保护] §f无权在 §e" + land.name + " §7(" + ownerName + ") §f内执行：" + label, 5);
}

function checkPermAndNotify(player, dimid, x, y, z, permKey) {
    const land = getLandAt(dimid, x, y, z);
    if (!land) return true;
    if (hasLandPerm(land, player.xuid, permKey)) return true;
    notifyDeny(player, permKey, land);
    return false;
}

const HOSTILE_MOBS = new Set([
    "minecraft:zombie", "minecraft:zombie_villager", "minecraft:zombie_villager_v2", "minecraft:husk", "minecraft:drowned",
    "minecraft:skeleton", "minecraft:stray", "minecraft:wither_skeleton", "minecraft:bogged",
    "minecraft:creeper", "minecraft:spider", "minecraft:cave_spider", "minecraft:enderman", "minecraft:endermite",
    "minecraft:silverfish", "minecraft:slime", "minecraft:magma_cube", "minecraft:blaze", "minecraft:ghast",
    "minecraft:witch", "minecraft:evocation_illager", "minecraft:vindicator", "minecraft:pillager", "minecraft:ravager",
    "minecraft:vex", "minecraft:phantom", "minecraft:guardian", "minecraft:elder_guardian", "minecraft:shulker",
    "minecraft:hoglin", "minecraft:zoglin", "minecraft:piglin", "minecraft:piglin_brute", "minecraft:warden",
    "minecraft:breeze", "minecraft:wither", "minecraft:ender_dragon"
]);

const CROP_BLOCKS = new Set([
    "minecraft:wheat", "minecraft:carrots", "minecraft:potatoes", "minecraft:beetroot",
    "minecraft:melon_stem", "minecraft:pumpkin_stem", "minecraft:melon_block", "minecraft:pumpkin",
    "minecraft:carved_pumpkin", "minecraft:nether_wart", "minecraft:cocoa", "minecraft:reeds",
    "minecraft:sugar_cane", "minecraft:cactus", "minecraft:torchflower_crop", "minecraft:pitcher_crop",
    "minecraft:sweet_berry_bush", "minecraft:cave_vines",
    "minecraft:cave_vines_body_with_berries", "minecraft:cave_vines_head_with_berries"
]);

const CROP_SEED_ITEMS = new Set([
    "minecraft:wheat_seeds", "minecraft:beetroot_seeds", "minecraft:melon_seeds", "minecraft:pumpkin_seeds",
    "minecraft:torchflower_seeds", "minecraft:pitcher_pod", "minecraft:carrot", "minecraft:potato",
    "minecraft:nether_wart", "minecraft:cocoa_beans", "minecraft:sugar_cane", "minecraft:reeds",
    "minecraft:bamboo", "minecraft:sweet_berries", "minecraft:glow_berries", "minecraft:bone_meal"
]);

const OTHER_BUILD_ITEMS = new Set([
    "minecraft:painting", "minecraft:end_crystal",
    "minecraft:tnt_minecart", "minecraft:hopper_minecart", "minecraft:chest_minecart",
    "minecraft:command_block_minecart", "minecraft:minecart",
    "minecraft:oak_boat", "minecraft:spruce_boat", "minecraft:birch_boat", "minecraft:jungle_boat",
    "minecraft:acacia_boat", "minecraft:dark_oak_boat", "minecraft:mangrove_boat", "minecraft:cherry_boat",
    "minecraft:bamboo_raft", "minecraft:oak_chest_boat", "minecraft:spruce_chest_boat",
    "minecraft:birch_chest_boat", "minecraft:jungle_chest_boat", "minecraft:acacia_chest_boat",
    "minecraft:dark_oak_chest_boat", "minecraft:mangrove_chest_boat", "minecraft:cherry_chest_boat",
    "minecraft:bamboo_chest_raft"
]);

const BUCKET_ITEMS = new Set([
    "minecraft:bucket", "minecraft:water_bucket", "minecraft:lava_bucket", "minecraft:powder_snow_bucket",
    "minecraft:cod_bucket", "minecraft:salmon_bucket", "minecraft:tropical_fish_bucket",
    "minecraft:pufferfish_bucket", "minecraft:axolotl_bucket", "minecraft:tadpole_bucket"
]);

const CONTAINER_MOUNT_ENTITIES = new Set([
    "minecraft:donkey", "minecraft:mule", "minecraft:llama", "minecraft:trader_llama",
    "minecraft:horse", "minecraft:skeleton_horse", "minecraft:zombie_horse", "minecraft:camel"
]);

const SIDE_OFFSETS = [
    [0, -1, 0], [0, 1, 0], [0, 0, -1], [0, 0, 1], [-1, 0, 0], [1, 0, 0]
];

const OTHER_REDSTONE_BLOCKS = new Set([
    "minecraft:unpowered_repeater", "minecraft:powered_repeater",
    "minecraft:unpowered_comparator", "minecraft:powered_comparator",
    "minecraft:daylight_detector", "minecraft:daylight_detector_inverted",
    "minecraft:noteblock", "minecraft:jukebox", "minecraft:bell", "minecraft:target", "minecraft:redstone_wire"
]);

const WORKSTATION_BLOCKS = new Set([
    "minecraft:crafting_table", "minecraft:enchanting_table",
    "minecraft:stonecutter", "minecraft:stonecutter_block",
    "minecraft:grindstone", "minecraft:loom", "minecraft:cartography_table",
    "minecraft:smithing_table", "minecraft:ender_chest"
]);

const OTHER_INTERACT_KEYWORDS = [
    "composter", "cauldron", "cake", "decorated_pot", "dragon_egg",
    "flower_pot", "campfire", "lodestone", "candle", "bee_nest", "beehive"
];

function isIntrusivePlantType(type) {
    if (!type) return false;
    if (type.endsWith("_sapling")) return true;
    return type === "minecraft:mangrove_propagule" ||
        type === "minecraft:azalea" ||
        type === "minecraft:flowering_azalea" ||
        type === "minecraft:red_mushroom" ||
        type === "minecraft:brown_mushroom" ||
        type === "minecraft:crimson_fungus" ||
        type === "minecraft:warped_fungus" ||
        type === "minecraft:chorus_flower" ||
        type === "minecraft:bamboo";
}

function checkEdgePlantIntrusion(player, dimid, x, y, z) {
    if (!config.guards.antiEdgePlantIntrusion || opBypassXuids.has(player.xuid)) return true;
    const m = dimChunks.get(dimid);
    if (!m) return true;
    const buf = Math.max(1, config.limits.plantIntrusionBuffer | 0);
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const iz = Math.floor(z);
    const minCx = (ix - buf) >> 4;
    const maxCx = (ix + buf) >> 4;
    const minCz = (iz - buf) >> 4;
    const maxCz = (iz + buf) >> 4;
    const visited = new Set();
    for (let cx = minCx; cx <= maxCx; cx++) {
        for (let cz = minCz; cz <= maxCz; cz++) {
            const list = m.get(chunkKey(cx, cz));
            if (!list) continue;
            for (let i = 0; i < list.length; i++) {
                const land = list[i];
                if (visited.has(land.id)) continue;
                visited.add(land.id);
                const b = land.bounds;
                if (ix < b.minX - buf || ix > b.maxX + buf || iz < b.minZ - buf || iz > b.maxZ + buf) continue;
                if (land.mode === "3d" && ((iy - 2) > b.maxY || (iy + 32) < b.minY)) continue;
                if (!hasLandPerm(land, player.xuid, "placeBlock")) {
                    if (shouldSendHint(player.xuid, "plantIntrusion")) {
                        player.tell("§c[领地保护] §f距离领地 §e" + land.name + " §f过近（" + buf + "格内），禁止种植或催熟可侵入领地的植物！", 5);
                    }
                    return false;
                }
            }
        }
    }
    return true;
}

function getKnownContainerPermKey(type) {
    if (type === "minecraft:chest" || type === "minecraft:trapped_chest" || type === "minecraft:copper_chest" || type.endsWith("_copper_chest")) return "chest";
    if (type === "minecraft:barrel") return "barrel";
    if (type === "minecraft:undyed_shulker_box" || type.endsWith("_shulker_box")) return "shulkerBox";
    if (type === "minecraft:furnace" || type === "minecraft:lit_furnace" || type === "minecraft:blast_furnace" || type === "minecraft:lit_blast_furnace" || type === "minecraft:smoker" || type === "minecraft:lit_smoker") return "furnace";
    if (type === "minecraft:brewing_stand") return "brewer";
    if (type === "minecraft:dispenser" || type === "minecraft:dropper" || type === "minecraft:hopper" || type === "minecraft:crafter") return "redstoneContainer";
    return null;
}

function getContainerPermKey(block) {
    return getKnownContainerPermKey(block.type) || "otherContainer";
}

function classifyBlockInteractPerm(block) {
    const t = block.type;
    if (t === "minecraft:respawn_anchor" || t.endsWith("_bed") || t === "minecraft:bed") return "bed";
    if (t === "minecraft:frame" || t === "minecraft:glow_frame") return "itemFrame";
    if (t === "minecraft:sweet_berry_bush" || t === "minecraft:cave_vines" || t === "minecraft:cave_vines_body_with_berries" || t === "minecraft:cave_vines_head_with_berries") return "crop";

    const knownContainer = getKnownContainerPermKey(t);
    if (knownContainer) return knownContainer;

    if (t === "minecraft:trapdoor" || t === "minecraft:iron_trapdoor" || t.endsWith("_trapdoor")) return "trapdoor";
    if (block.isDoorBlock || block.isFenceGateBlock || t.endsWith("_door") || t.endsWith("_fence_gate")) return "door";
    if (block.isButtonBlock || t.endsWith("_button") || t.endsWith("_pressure_plate")) return "buttonPlate";
    if (t === "minecraft:lever") return "lever";
    if (OTHER_REDSTONE_BLOCKS.has(t)) return "otherRedstone";

    if (WORKSTATION_BLOCKS.has(t)) return "workstation";
    if (t === "minecraft:anvil" || t.endsWith("_anvil")) return "anvil";
    if (t === "minecraft:beacon") return "beacon";
    if (t === "minecraft:lectern" || t === "minecraft:chiseled_bookshelf") return "bookshelfLectern";
    if (t.endsWith("_sign")) return "sign";

    for (let i = 0; i < OTHER_INTERACT_KEYWORDS.length; i++) {
        if (t.indexOf(OTHER_INTERACT_KEYWORDS[i]) !== -1) return "otherInteract";
    }
    if (block.hasContainer()) return "otherContainer";
    return null;
}

function classifyBuildItemPerm(item, targetBlock) {
    if (!item || item.isNull()) return null;
    const t = item.type;
    if (targetBlock && targetBlock.type.endsWith("_sign")) {
        if (t.endsWith("_dye") || t === "minecraft:glow_ink_sac" || t === "minecraft:ink_sac" || t === "minecraft:honeycomb") {
            return "sign";
        }
    }
    if (t === "minecraft:flint_and_steel" || t === "minecraft:fire_charge") return "ignite";
    if (t === "minecraft:armor_stand") return "armorStand";
    if (t === "minecraft:item_frame" || t === "minecraft:glow_item_frame") return "itemFrame";
    if (CROP_SEED_ITEMS.has(t)) return "crop";
    if (OTHER_BUILD_ITEMS.has(t) || t.endsWith("_spawn_egg") || t.endsWith("_hoe") || t.endsWith("_shovel") || t.endsWith("_axe")) {
        return "otherBuild";
    }
    return null;
}

const selectStates = new Map();

function getSelectState(xuid) {
    let st = selectStates.get(xuid);
    if (!st) {
        st = { active: false, task: "create", targetLandId: null, parentLandId: null, mode: "2d", pos1: null, pos2: null, lastClickMs: 0 };
        selectStates.set(xuid, st);
    }
    return st;
}

function exitWizardMode(player, silent) {
    const st = getSelectState(player.xuid);
    st.active = false;
    st.task = "create";
    st.targetLandId = null;
    st.parentLandId = null;
    st.mode = "2d";
    st.pos1 = null;
    st.pos2 = null;
    stopPreview(player.xuid);
    if (!silent) {
        player.tell(PREFIX + "已退出圈地模式并清除当前选点");
    }
}

function applySideLengthSelection(player, sideLen, mode) {
    const bp = player.blockPos;
    const west = Math.floor((sideLen - 1) / 2);
    const east = (sideLen - 1) - west;
    const down = mode === "3d" ? west : 0;
    const up = mode === "3d" ? east : 0;
    const st = getSelectState(player.xuid);
    st.active = true;
    st.task = "create";
    st.targetLandId = null;
    st.parentLandId = null;
    st.mode = mode;
    st.pos1 = new IntPos(bp.x - west, bp.y - down, bp.z - west, bp.dimid);
    st.pos2 = new IntPos(bp.x + east, bp.y + up, bp.z + east, bp.dimid);
    return st;
}

function getSelectedBounds(st) {
    if (!st.pos1 || !st.pos2 || st.pos1.dimid !== st.pos2.dimid) return null;
    return {
        dimid: st.pos1.dimid,
        mode: st.mode,
        bounds: {
            minX: Math.min(st.pos1.x, st.pos2.x),
            maxX: Math.max(st.pos1.x, st.pos2.x),
            minY: st.mode === "3d" ? Math.min(st.pos1.y, st.pos2.y) : null,
            maxY: st.mode === "3d" ? Math.max(st.pos1.y, st.pos2.y) : null,
            minZ: Math.min(st.pos1.z, st.pos2.z),
            maxZ: Math.max(st.pos1.z, st.pos2.z)
        }
    };
}

function calcWizardBoundsFromPoints(mode, p1, p2) {
    return {
        minX: Math.min(p1.x, p2.x),
        maxX: Math.max(p1.x, p2.x),
        minY: mode === "3d" ? Math.min(p1.y, p2.y) : null,
        maxY: mode === "3d" ? Math.max(p1.y, p2.y) : null,
        minZ: Math.min(p1.z, p2.z),
        maxZ: Math.max(p1.z, p2.z)
    };
}

function evaluateWizardBounds(player, st, dimid, bounds) {
    if (st.task === "create_sub") {
        if (!config.limits.allowSubLands) {
            return { ok: false, error: "当前服务器未开启子领地划区功能" };
        }
        const parentLand = landsById.get(st.parentLandId);
        if (!parentLand) return { ok: false, error: "所属父领地已不存在" };
        if (!hasGuiOwnerAccess(player, parentLand)) {
            return { ok: false, error: "你已失去该父领地的子领地划区权限" };
        }
        if (dimid !== parentLand.dimid) {
            return { ok: false, error: "子领地必须与父领地处于同一维度 (" + getDimName(parentLand.dimid) + ")" };
        }
        if (getSubLandsOf(parentLand.id).length >= config.limits.maxSubLandsPerLand) {
            return { ok: false, error: "该父领地子领地数量已达上限 (" + config.limits.maxSubLandsPerLand + ")" };
        }
        const inside = validateInsideParent(parentLand, st.mode, bounds);
        if (!inside.ok) return inside;
        const subOverlap = findSubLandOverlap(parentLand.id, st.mode, bounds, null);
        if (subOverlap) {
            return { ok: false, error: "与同级子领地 [" + subOverlap.name + "] 存在范围重叠" };
        }
        const isFree = parentLand.isSystem || (opBypassXuids.has(player.xuid) && config.limits.opFreeBuy);
        const fee = isFree ? 0 : Math.max(0, Math.floor(config.limits.subLandCreateFee));
        const curKey = config.economy.defaultCurrency;
        const { cfg } = EconomyAdapter.resolveCurrency(curKey);
        return {
            ok: true,
            task: "create_sub",
            parentLand: parentLand,
            metrics: inside.metrics,
            fee: fee,
            currencyKey: curKey,
            unitName: cfg.unitName,
            feeText: fee > 0 ? (fee + " " + cfg.unitName + " (子领地手续费)") : "0 (免地皮费)"
        };
    }

    if (st.task === "resize") {
        const land = landsById.get(st.targetLandId);
        if (!land) return { ok: false, error: "原领地已不存在" };
        if (isLandRented(land)) {
            return { ok: false, error: "该子领地处于租约期内，无法重新圈地" };
        }
        if (!hasGuiOwnerAccess(player, land)) {
            return { ok: false, error: "你已失去调整该领地范围的权限" };
        }
        if (dimid !== land.dimid) {
            return { ok: false, error: "重新圈地必须与原领地处于同一维度 (" + getDimName(land.dimid) + ")" };
        }
        if (land.parentId !== null) {
            const parentLand = landsById.get(land.parentId);
            if (!parentLand) return { ok: false, error: "所属父领地已不存在" };
            const inside = validateInsideParent(parentLand, land.mode, bounds);
            if (!inside.ok) return inside;
            const subOverlap = findSubLandOverlap(parentLand.id, land.mode, bounds, land.id);
            if (subOverlap) {
                return { ok: false, error: "与同级子领地 [" + subOverlap.name + "] 存在范围重叠" };
            }
            const curKey = land.billing.currency;
            const { cfg } = EconomyAdapter.resolveCurrency(curKey);
            return {
                ok: true,
                task: "resize",
                land: land,
                quote: { ok: true, delta: 0, isRefund: false, currencyKey: curKey, unitName: cfg.unitName, metrics: inside.metrics },
                metrics: inside.metrics,
                feeText: "0 (子领地免差价)"
            };
        }
        const q = PricingEngine.quoteResize(player.xuid, land, bounds);
        if (!q.ok) return q;
        const childCheck = validateChildrenContained(land, bounds);
        if (!childCheck.ok) return childCheck;
        const overlap = findOverlap(dimid, land.mode, bounds, land.id);
        if (overlap) {
            return { ok: false, error: "与领地 [" + overlap.name + "] 存在重叠或缓冲冲突" };
        }
        const isFree = land.isSystem || player.xuid !== land.owner.xuid || (opBypassXuids.has(player.xuid) && config.limits.opFreeBuy);
        const feeText = isFree ? "0 (免结算)" : (q.isRefund ? ("预计退还 " + q.delta + " " + q.unitName) : ("需补差价 " + q.delta + " " + q.unitName));
        return { ok: true, task: "resize", land: land, quote: q, metrics: q.metrics, feeText: feeText };
    }

    const q = PricingEngine.quoteCreate(player.xuid, st.mode, dimid, bounds, false);
    if (!q.ok) return q;
    const overlap = findOverlap(dimid, st.mode, bounds, null);
    if (overlap) {
        return { ok: false, error: "与领地 [" + overlap.name + "] 存在重叠或缓冲冲突" };
    }
    const isFree = opBypassXuids.has(player.xuid) && config.limits.opFreeBuy;
    return {
        ok: true,
        task: "create",
        quote: q,
        metrics: { dx: q.dx, dy: q.dy, dz: q.dz, area: q.area, volume: q.volume },
        feeText: isFree ? "0 (管理员免费)" : (q.cost + " " + q.unitName)
    };
}

function showSelectionSummary(player, st) {
    const sel = getSelectedBounds(st);
    if (!sel) return;
    startPreviewBounds(player, sel.dimid, sel.mode, sel.bounds, st.task === "create_sub" ? config.selection.subParticleType : config.selection.particleType);
    const ev = evaluateWizardBounds(player, st, sel.dimid, sel.bounds);
    if (!ev.ok) {
        player.tell(PREFIX + "§e已预览选区(" + sel.mode.toUpperCase() + ")，当前限制提示：§c" + ev.error);
        playPlayerSound(player, "deny");
        return;
    }
    const m = ev.metrics;
    const sizeText = sel.mode === "3d"
        ? (m.dx + "x" + m.dy + "x" + m.dz + " (体积 " + m.volume + ")")
        : (m.dx + "x" + m.dz + " (面积 " + m.area + ")");
    if (ev.task === "resize") {
        player.tell(PREFIX + "§a重选范围就绪 [" + sel.mode.toUpperCase() + "] 尺寸 " + sizeText + "，费用结算：§e" + ev.feeText + "§a。输入 §b/land §a确认调整！");
    } else if (ev.task === "create_sub") {
        player.tell(PREFIX + "§a子领地选区就绪 [" + sel.mode.toUpperCase() + "] 尺寸 " + sizeText + "，费用：§e" + ev.feeText + "§a。输入 §b/land §a确认创建子领地！");
    } else {
        player.tell(PREFIX + "§a选区就绪 [" + sel.mode.toUpperCase() + "] 尺寸 " + sizeText + "，预计费用：§e" + ev.feeText + "§a。输入 §b/land §a或 §b/land buy [名称] §a确认购买！");
    }
}

function setPosPoint(player, which, blockPos, openMenuOnStep3) {
    const st = getSelectState(player.xuid);
    if (st.task === "resize") {
        const land = landsById.get(st.targetLandId);
        if (!land) {
            exitWizardMode(player, true);
            player.tell(PREFIX + "§c原领地已不存在，已退出重新圈地模式");
            return;
        }
        if (!hasGuiOwnerAccess(player, land)) {
            exitWizardMode(player, true);
            player.tell(PREFIX + "§c你已失去调整该领地范围的权限");
            return;
        }
        if (blockPos.dimid !== land.dimid) {
            player.tell(PREFIX + "§c重新圈地必须在原领地所在维度 (" + getDimName(land.dimid) + ") 内操作！");
            return;
        }
    } else if (st.task === "create_sub") {
        const parentLand = landsById.get(st.parentLandId);
        if (!parentLand) {
            exitWizardMode(player, true);
            player.tell(PREFIX + "§c所属父领地已不存在，已退出子领地圈地模式");
            return;
        }
        if (!hasGuiOwnerAccess(player, parentLand)) {
            exitWizardMode(player, true);
            player.tell(PREFIX + "§c你已失去该父领地的子领地划区权限");
            return;
        }
        if (blockPos.dimid !== parentLand.dimid) {
            player.tell(PREFIX + "§c子领地必须在父领地所在维度 (" + getDimName(parentLand.dimid) + ") 内操作！");
            return;
        }
    }

    if (which === 1) {
        st.pos1 = new IntPos(blockPos.x, blockPos.y, blockPos.z, blockPos.dimid);
        st.pos2 = null;
        playPlayerSound(player, "selectPos");
        player.tell(PREFIX + "已设置起点 §ePos1§f: (" + blockPos.x + ", " + blockPos.y + ", " + blockPos.z + ", " + getDimName(blockPos.dimid) + ")");
        player.tell(PREFIX + "§e【第 2/3 步】§f请前往对角终点位置，输入 §b/land §f设置终点（或手持工具右键点击方块）");
        return;
    }

    if (st.pos1 && st.pos1.dimid !== blockPos.dimid) {
        player.tell(PREFIX + "§c终点与起点 Pos1 不在同一维度，请在同一维度重新设置！");
        return;
    }
    st.pos2 = new IntPos(blockPos.x, blockPos.y, blockPos.z, blockPos.dimid);
    playPlayerSound(player, "selectPos");
    player.tell(PREFIX + "已设置终点 §ePos2§f: (" + blockPos.x + ", " + blockPos.y + ", " + blockPos.z + ", " + getDimName(blockPos.dimid) + ")");
    showSelectionSummary(player, st);
    if (st.active && openMenuOnStep3) {
        openWizardStepMenu(player);
    }
}

mc.listen("onAttackBlock", (player, block, item) => {
    const st = getSelectState(player.xuid);
    const holdingTool = item && !item.isNull() && item.type === config.selection.toolItem;
    if ((st.active && holdingTool) || (config.selection.sneakQuickSelect && player.isSneaking && holdingTool)) {
        setPosPoint(player, 1, block.pos, false);
        return false;
    }
    const bp = block.pos;
    const perm = (block.isCropBlock || CROP_BLOCKS.has(block.type)) ? "crop" : "breakBlock";
    if (!checkPermAndNotify(player, bp.dimid, bp.x, bp.y, bp.z, perm)) return false;
});

mc.listen("onDestroyBlock", (player, block) => {
    const bp = block.pos;
    const perm = (block.isCropBlock || CROP_BLOCKS.has(block.type)) ? "crop" : "breakBlock";
    if (!checkPermAndNotify(player, bp.dimid, bp.x, bp.y, bp.z, perm)) return false;
});

mc.listen("onPlaceBlock", (player, block, face) => {
    const bp = block.pos;
    const perm = (block.isCropBlock || CROP_BLOCKS.has(block.type)) ? "crop" : "placeBlock";
    if (!checkPermAndNotify(player, bp.dimid, bp.x, bp.y, bp.z, perm)) return false;
    if (isIntrusivePlantType(block.type) && !checkEdgePlantIntrusion(player, bp.dimid, bp.x, bp.y, bp.z)) {
        return false;
    }
});

mc.listen("onOpenContainer", (player, block) => {
    const bp = block.pos;
    if (!checkPermAndNotify(player, bp.dimid, bp.x, bp.y, bp.z, getContainerPermKey(block))) return false;
});

mc.listen("onBlockInteracted", (player, block) => {
    const bp = block.pos;
    const perm = classifyBlockInteractPerm(block) || "otherInteract";
    if (!checkPermAndNotify(player, bp.dimid, bp.x, bp.y, bp.z, perm)) return false;
});

mc.listen("onUseItemOn", (player, item, block, side, pos) => {
    const st = getSelectState(player.xuid);
    const holdingTool = item && !item.isNull() && item.type === config.selection.toolItem;
    if ((st.active && holdingTool) || (config.selection.sneakQuickSelect && player.isSneaking && holdingTool)) {
        const now = Date.now();
        if (now - st.lastClickMs < 350) return false;
        st.lastClickMs = now;
        setPosPoint(player, 2, block.pos, !!(st.active && st.pos1));
        return false;
    }

    const bp = block.pos;
    if (item && !item.isNull() && BUCKET_ITEMS.has(item.type)) {
        if (!checkPermAndNotify(player, bp.dimid, bp.x, bp.y, bp.z, "bucket")) return false;
        return;
    }

    if (item && !item.isNull()) {
        if (item.type === "minecraft:bone_meal" && isIntrusivePlantType(block.type)) {
            if (!checkEdgePlantIntrusion(player, bp.dimid, bp.x, bp.y, bp.z)) return false;
        } else if (isIntrusivePlantType(item.type)) {
            const off = SIDE_OFFSETS[side];
            const tx = off ? bp.x + off[0] : bp.x;
            const ty = off ? bp.y + off[1] : bp.y;
            const tz = off ? bp.z + off[2] : bp.z;
            if (!checkEdgePlantIntrusion(player, bp.dimid, tx, ty, tz)) return false;
        }
    }

    const itemBuildPerm = classifyBuildItemPerm(item, block);
    let activeBuildPerm = itemBuildPerm;
    if (!activeBuildPerm && player.isSneaking && item && !item.isNull() && item.isBlock) {
        activeBuildPerm = CROP_BLOCKS.has(item.type) ? "crop" : "placeBlock";
    }
    if (activeBuildPerm !== null) {
        if (!checkPermAndNotify(player, bp.dimid, bp.x, bp.y, bp.z, activeBuildPerm)) return false;
        const off = SIDE_OFFSETS[side];
        if (off && !checkPermAndNotify(player, bp.dimid, bp.x + off[0], bp.y + off[1], bp.z + off[2], activeBuildPerm)) {
            return false;
        }
        return;
    }

    const blockPerm = classifyBlockInteractPerm(block);
    if (blockPerm) {
        if (!checkPermAndNotify(player, bp.dimid, bp.x, bp.y, bp.z, blockPerm)) return false;
        return;
    }

    if (item && !item.isNull() && item.isBlock) {
        const placePerm = CROP_BLOCKS.has(item.type) ? "crop" : "placeBlock";
        if (!checkPermAndNotify(player, bp.dimid, bp.x, bp.y, bp.z, placePerm)) return false;
        const off = SIDE_OFFSETS[side];
        if (off && !checkPermAndNotify(player, bp.dimid, bp.x + off[0], bp.y + off[1], bp.z + off[2], placePerm)) {
            return false;
        }
    }
});

function checkDispenserBucketAllowed(targetOrBlock, side, pos) {
    let tp = null;
    if (targetOrBlock && targetOrBlock.pos) {
        tp = targetOrBlock.pos;
    } else if (pos) {
        tp = { dimid: pos.dimid, x: Math.floor(pos.x), y: Math.floor(pos.y), z: Math.floor(pos.z) };
    }
    if (!tp) return true;
    const off = SIDE_OFFSETS[side];
    if (!off) return true;
    let srcPos = null;
    let dstPos = null;
    if (targetOrBlock && targetOrBlock.type === "minecraft:dispenser") {
        srcPos = tp;
        dstPos = { dimid: tp.dimid, x: tp.x + off[0], y: tp.y + off[1], z: tp.z + off[2] };
    } else {
        dstPos = tp;
        srcPos = { dimid: tp.dimid, x: tp.x - off[0], y: tp.y - off[1], z: tp.z - off[2] };
    }
    const dstLand = getLandAt(dstPos.dimid, dstPos.x, dstPos.y, dstPos.z);
    if (!dstLand || !dstLand.envFlags.antiCrossLiquid) return true;
    const srcLand = getLandAt(srcPos.dimid, srcPos.x, srcPos.y, srcPos.z);
    return !!(srcLand && srcLand.id === dstLand.id);
}

mc.listen("onUseBucketPlace", (player, item, block, side, pos) => {
    if (!player || !player.xuid) {
        if (!checkDispenserBucketAllowed(block, side, pos)) return false;
        return;
    }
    const bp = block.pos;
    if (!checkPermAndNotify(player, bp.dimid, bp.x, bp.y, bp.z, "bucket")) return false;
    const off = SIDE_OFFSETS[side];
    if (off && !checkPermAndNotify(player, bp.dimid, bp.x + off[0], bp.y + off[1], bp.z + off[2], "bucket")) {
        return false;
    }
});

mc.listen("onUseBucketTake", (player, item, target, side, pos) => {
    if (!player || !player.xuid) {
        if (!checkDispenserBucketAllowed(target, side, pos)) return false;
        return;
    }
    const tp = target.pos;
    if (!checkPermAndNotify(player, tp.dimid, tp.x, tp.y, tp.z, "bucket")) return false;
});

mc.listen("onUseFrameBlock", (player, block) => {
    const bp = block.pos;
    if (!checkPermAndNotify(player, bp.dimid, bp.x, bp.y, bp.z, "itemFrame")) return false;
});

mc.listen("onChangeArmorStand", (as, pl, slot) => {
    const ap = as.pos;
    if (!checkPermAndNotify(pl, ap.dimid, ap.x, ap.y, ap.z, "armorStand")) return false;
});

mc.listen("onBedEnter", (player, pos) => {
    if (!checkPermAndNotify(player, pos.dimid, pos.x, pos.y, pos.z, "bed")) return false;
});

mc.listen("onUseRespawnAnchor", (player, pos) => {
    if (!checkPermAndNotify(player, pos.dimid, pos.x, pos.y, pos.z, "bed")) return false;
});

mc.listen("onFarmLandDecay", (pos, entity) => {
    const land = getLandAtPos(pos);
    if (!land || !land.envFlags.antiFarmlandDecay) return;
    if (entity && entity.isPlayer()) {
        const pl = entity.toPlayer();
        if (pl && !hasLandPerm(land, pl.xuid, "breakBlock")) {
            notifyDeny(pl, "breakBlock", land);
            return false;
        }
        return;
    }
    return false;
});

function getCombatPermKey(targetEntity) {
    if (targetEntity.isPlayer()) return "pvp";
    return HOSTILE_MOBS.has(targetEntity.type) ? "attackHostile" : "attackFriendly";
}

mc.listen("onAttackEntity", (player, entity) => {
    const ep = entity.pos;
    const perm = getCombatPermKey(entity);
    if (!checkPermAndNotify(player, ep.dimid, ep.x, ep.y, ep.z, perm)) return false;
});

mc.listen("onMobHurt", (mob, source, damage, cause) => {
    const mp = mob.pos;
    const land = getLandAtPos(mp);
    if (!land) return;

    if ((cause === 10 || cause === 11) && land.envFlags.antiExplode) {
        return false;
    }
    if (source && source.isPlayer()) {
        const attacker = source.toPlayer();
        if (attacker) {
            const perm = getCombatPermKey(mob);
            if (!hasLandPerm(land, attacker.xuid, perm)) {
                notifyDeny(attacker, perm, land);
                return false;
            }
        }
    }
});

mc.listen("onPlayerInteractEntity", (player, entity, pos) => {
    const ep = entity.pos;
    const et = entity.type;
    const hand = player.getHand();
    let perm = "otherEntityInteract";
    if (et === "minecraft:armor_stand") {
        perm = "armorStand";
    } else if (hand && !hand.isNull() && BUCKET_ITEMS.has(hand.type)) {
        perm = "bucket";
    } else if (et === "minecraft:villager" || et === "minecraft:villager_v2" || et === "minecraft:wandering_trader") {
        perm = "tradeVillager";
    } else if (
        et === "minecraft:chest_minecart" || et === "minecraft:hopper_minecart" ||
        et === "minecraft:chest_boat" || et.endsWith("_chest_boat") || et.endsWith("_chest_raft") ||
        (player.isSneaking && CONTAINER_MOUNT_ENTITIES.has(et))
    ) {
        perm = "vehicleContainer";
    } else if (et === "minecraft:minecart" || et === "minecraft:boat" || et.endsWith("_boat") || et.endsWith("_raft")) {
        perm = "ride";
    }
    if (!checkPermAndNotify(player, ep.dimid, ep.x, ep.y, ep.z, perm)) return false;
});

mc.listen("onRide", (entity1, entity2) => {
    if (!entity1.isPlayer()) return;
    const pl = entity1.toPlayer();
    if (!pl) return;
    const ep = entity2.pos;
    if (!checkPermAndNotify(pl, ep.dimid, ep.x, ep.y, ep.z, "ride")) return false;
});

mc.listen("onPlayerPullFishingHook", (player, entity, item) => {
    const ep = entity.pos;
    if (!checkPermAndNotify(player, ep.dimid, ep.x, ep.y, ep.z, "fishingHook")) return false;
});

mc.listen("onTakeItem", (player, entity, item) => {
    const ep = entity.pos;
    if (!checkPermAndNotify(player, ep.dimid, ep.x, ep.y, ep.z, "pickupItem")) return false;
});

mc.listen("onDropItem", (player, item) => {
    const pp = player.blockPos;
    if (!checkPermAndNotify(player, pp.dimid, pp.x, pp.y, pp.z, "dropItem")) return false;
});

mc.listen("onBlockExplode", (source, pos, radius, maxResistance, isDestroy, isFire) => {
    if (hasProtectedLandInRadius(pos.dimid, pos, radius + 2, "antiExplode")) return false;
});

mc.listen("onEntityExplode", (source, pos, radius, maxResistance, isDestroy, isFire) => {
    if (hasProtectedLandInRadius(pos.dimid, pos, radius + 2, "antiExplode")) return false;
});

mc.listen("onRespawnAnchorExplode", (pos, player) => {
    if (hasProtectedLandInRadius(pos.dimid, pos, 6, "antiExplode")) return false;
});

mc.listen("onFireSpread", (pos) => {
    const land = getLandAtPos(pos);
    if (land && land.envFlags.antiFireSpread) return false;
});

mc.listen("onWitherBossDestroy", (witherBoss, AAbb, aaBB) => {
    const minX = Math.min(AAbb.x, aaBB.x);
    const maxX = Math.max(AAbb.x, aaBB.x);
    const minY = Math.min(AAbb.y, aaBB.y);
    const maxY = Math.max(AAbb.y, aaBB.y);
    const minZ = Math.min(AAbb.z, aaBB.z);
    const maxZ = Math.max(AAbb.z, aaBB.z);
    if (hasProtectedLandInAABB(AAbb.dimid, minX, minY, minZ, maxX, maxY, maxZ, "antiWither")) return false;
});

mc.listen("onEndermanTakeBlock", (entity, block, pos) => {
    const land = getLandAtPos(block.pos);
    if (land && land.envFlags.antiEnderman) return false;
});

const registeredGuards = new Set();

function registerEnabledGuards() {
    if ((config.guards.antiCrossPiston || config.guards.pistonPush) && !registeredGuards.has("piston")) {
        registeredGuards.add("piston");
        mc.listen("onPistonTryPush", (pistonPos, block) => {
            if (!config.guards.antiCrossPiston && !config.guards.pistonPush) return;
            const pLand = getLandAtPos(pistonPos);
            const bp = block.pos;
            const bLand = getLandAtPos(bp);
            if (config.guards.pistonPush) {
                if ((pLand && !pLand.envFlags.allowPiston) || (bLand && !bLand.envFlags.allowPiston)) {
                    return false;
                }
            }
            if (config.guards.antiCrossPiston) {
                if (bLand && bLand.envFlags.antiCrossPiston && (!pLand || pLand.id !== bLand.id)) {
                    return false;
                }
                for (let i = 0; i < 6; i++) {
                    const o = SIDE_OFFSETS[i];
                    const nLand = getLandAt(bp.dimid, bp.x + o[0], bp.y + o[1], bp.z + o[2]);
                    if (nLand && nLand.envFlags.antiCrossPiston && (!pLand || nLand.id !== pLand.id)) {
                        return false;
                    }
                }
            }
        });
    }

    if (config.guards.redstoneUpdate && !registeredGuards.has("redstoneUpdate")) {
        registeredGuards.add("redstoneUpdate");
        mc.listen("onRedStoneUpdate", (block, _level, isActive) => {
            if (!config.guards.redstoneUpdate || !isActive) return;
            const land = getLandAtPos(block.pos);
            if (land && !land.envFlags.allowRedstone) return false;
        });
    }

    if (config.guards.antiCrossLiquid && !registeredGuards.has("antiCrossLiquid")) {
        registeredGuards.add("antiCrossLiquid");
        mc.listen("onLiquidFlow", (from, to) => {
            if (!config.guards.antiCrossLiquid) return;
            const toLand = getLandAtPos(to);
            if (!toLand || !toLand.envFlags.antiCrossLiquid) return;
            const fromLand = getLandAtPos(from.pos);
            if (!fromLand || fromLand.id !== toLand.id) return false;
        });
    }

    if (config.guards.antiCrossHopper && !registeredGuards.has("antiCrossHopper")) {
        registeredGuards.add("antiCrossHopper");
        mc.listen("onHopperSearchItem", (pos, isMinecart, item) => {
            if (!config.guards.antiCrossHopper) return;
            const hx = Math.floor(pos.x);
            const hy = Math.floor(pos.y);
            const hz = Math.floor(pos.z);
            const aboveLand = getLandAt(pos.dimid, hx, hy + 1, hz);
            if (!aboveLand || !aboveLand.envFlags.antiCrossHopper) return;
            const hLand = getLandAt(pos.dimid, hx, hy, hz);
            if (!hLand || hLand.id !== aboveLand.id) return false;
        });

        mc.listen("onHopperPushOut", (pos, isMinecart, item) => {
            if (!config.guards.antiCrossHopper) return;
            const hx = Math.floor(pos.x);
            const hy = Math.floor(pos.y);
            const hz = Math.floor(pos.z);
            const hLand = getLandAt(pos.dimid, hx, hy, hz);
            for (let i = 0; i < 6; i++) {
                const o = SIDE_OFFSETS[i];
                const nLand = getLandAt(pos.dimid, hx + o[0], hy + o[1], hz + o[2]);
                if (nLand && nLand.envFlags.antiCrossHopper && (!hLand || nLand.id !== hLand.id)) {
                    return false;
                }
            }
        });
    }

    if (config.guards.stepOnPressurePlate && !registeredGuards.has("stepOnPressurePlate")) {
        registeredGuards.add("stepOnPressurePlate");
        mc.listen("onStepOnPressurePlate", (entity, pressurePlate) => {
            if (!config.guards.stepOnPressurePlate) return;
            if (!entity.isPlayer()) return;
            const pl = entity.toPlayer();
            if (!pl) return;
            const bp = pressurePlate.pos;
            const land = getLandAt(bp.dimid, bp.x, bp.y, bp.z);
            if (land && !hasLandPerm(land, pl.xuid, "buttonPlate")) return false;
        });
    }

    if (config.guards.spawnProjectile && !registeredGuards.has("spawnProjectile")) {
        registeredGuards.add("spawnProjectile");
        mc.listen("onSpawnProjectile", (shooter, type) => {
            if (!config.guards.spawnProjectile) return;
            if (!shooter.isPlayer()) return;
            const pl = shooter.toPlayer();
            if (!pl) return;
            const sp = pl.blockPos;
            if (!checkPermAndNotify(pl, sp.dimid, sp.x, sp.y, sp.z, "projectile")) return false;
        });
    }

    if (config.guards.mobTrySpawn && !registeredGuards.has("mobTrySpawn")) {
        registeredGuards.add("mobTrySpawn");
        mc.listen("onMobTrySpawn", (typeName, pos) => {
            if (!config.guards.mobTrySpawn) return;
            if (!HOSTILE_MOBS.has(typeName)) return;
            const land = getLandAtPos(pos);
            if (land && land.envFlags.antiHostileSpawn) return false;
        });
    }
}

registerEnabledGuards();

const previewTimers = new Map();

function stopPreview(xuid) {
    const rec = previewTimers.get(xuid);
    if (rec) {
        clearInterval(rec.timerId);
        previewTimers.delete(xuid);
    }
}

function buildPreviewPoints(mode, bounds, dimid, playerY) {
    const pts = [];
    const maxPts = Math.max(16, config.selection.maxParticlePoints);
    const x1 = bounds.minX + 0.5;
    const x2 = bounds.maxX + 0.5;
    const z1 = bounds.minZ + 0.5;
    const z2 = bounds.maxZ + 0.5;

    if (mode === "2d") {
        const y = Math.floor(playerY) + 1.2;
        const perimeter = 2 * ((x2 - x1) + (z2 - z1)) + 16;
        const step = Math.max(1, Math.ceil(perimeter / maxPts));
        for (let x = x1; x <= x2; x += step) {
            pts.push([x, y, z1]);
            pts.push([x, y, z2]);
        }
        for (let z = z1; z <= z2; z += step) {
            pts.push([x1, y, z]);
            pts.push([x2, y, z]);
        }

        for (let dy = -1; dy <= 3; dy++) {
            pts.push([x1, y + dy, z1], [x2, y + dy, z1], [x1, y + dy, z2], [x2, y + dy, z2]);
        }
    } else {
        const y1 = bounds.minY + 0.2;
        const y2 = bounds.maxY + 0.8;
        const totalEdge = 4 * ((x2 - x1) + (y2 - y1) + (z2 - z1));
        const step = Math.max(1, Math.ceil(totalEdge / maxPts));
        for (let x = x1; x <= x2; x += step) {
            pts.push([x, y1, z1], [x, y1, z2], [x, y2, z1], [x, y2, z2]);
        }
        for (let z = z1; z <= z2; z += step) {
            pts.push([x1, y1, z], [x2, y1, z], [x1, y2, z], [x2, y2, z]);
        }
        for (let y = y1; y <= y2; y += step) {
            pts.push([x1, y, z1], [x2, y, z1], [x1, y, z2], [x2, y, z2]);
        }
    }
    return pts;
}

function startPreviewBounds(player, dimid, mode, bounds, particleTypeOverride) {
    const xuid = player.xuid;
    stopPreview(xuid);
    const pts = buildPreviewPoints(mode, bounds, dimid, player.feetPos.y);
    const particleType = particleTypeOverride || config.selection.particleType;
    const spawnBatch = () => {
        for (let i = 0; i < pts.length; i++) {
            const p = pts[i];
            mc.spawnParticle(p[0], p[1], p[2], dimid, particleType);
        }
    };
    spawnBatch();
    const endAt = Date.now() + config.selection.previewDurationSeconds * 1000;
    const timerId = setInterval(() => {
        if (Date.now() >= endAt) {
            stopPreview(xuid);
            return;
        }
        spawnBatch();
    }, Math.max(300, config.selection.previewIntervalMs));
    previewTimers.set(xuid, { timerId: timerId, endAt: endAt });
}

const playerMoveCache = new Map();

function calcEjectPos(land, plPos) {
    const b = land.bounds;
    const dMinX = Math.abs(plPos.x - b.minX);
    const dMaxX = Math.abs(b.maxX + 1 - plPos.x);
    const dMinZ = Math.abs(plPos.z - b.minZ);
    const dMaxZ = Math.abs(b.maxZ + 1 - plPos.z);
    const m = Math.min(dMinX, dMaxX, dMinZ, dMaxZ);
    let tx = plPos.x;
    let tz = plPos.z;
    if (m === dMinX) tx = b.minX - 1.5;
    else if (m === dMaxX) tx = b.maxX + 2.5;
    else if (m === dMinZ) tz = b.minZ - 1.5;
    else tz = b.maxZ + 2.5;
    return new FloatPos(tx, plPos.y, tz, land.dimid);
}

function ejectBannedPlayer(pl, land, cache) {
    let targetPos = null;
    if (cache && cache.safePos) {
        const sLand = getLandAt(cache.safePos.dimid, cache.safePos.x, cache.safePos.y, cache.safePos.z);
        if (!sLand || resolveRole(sLand, pl.xuid) !== "banned") {
            targetPos = cache.safePos;
        }
    }
    if (!targetPos) {
        targetPos = calcEjectPos(land, pl.feetPos);
    }
    pl.teleport(targetPos);
    pl.tell("§c[领地] §f你已被领地 §e" + land.name + " §f列入黑名单，禁止进入！", 5);
    if (cache) {
        const prevLand = cache.landId ? (landsById.get(cache.landId) || null) : null;
        cache.safePos = targetPos;
        cache.dimid = targetPos.dimid;
        cache.bx = Math.floor(targetPos.x);
        cache.by = Math.floor(targetPos.y);
        cache.bz = Math.floor(targetPos.z);
        cache.landId = null;
        if (prevLand && moveListenerCount > 0) {
            emitPlayerLandTransition(pl, prevLand, null, { dimid: cache.dimid, x: cache.bx, y: cache.by, z: cache.bz });
        }
    }
}

let moveCheckTimerId = null;

function restartMoveCheckTimer() {
    if (moveCheckTimerId !== null) {
        clearInterval(moveCheckTimerId);
    }
    moveCheckTimerId = setInterval(() => {
        const players = mc.getOnlinePlayers();
        for (let i = 0; i < players.length; i++) {
            const pl = players[i];
            if (pl.isSimulatedPlayer()) continue;
            const xuid = pl.xuid;
            const bp = pl.blockPos;
            let cache = playerMoveCache.get(xuid);
            if (cache && cache.dimid === bp.dimid && cache.bx === bp.x && cache.by === bp.y && cache.bz === bp.z) {
                if (cache.landId && !opBypassXuids.has(xuid)) {
                    const stillLand = landsById.get(cache.landId);
                    if (stillLand && resolveRole(stillLand, xuid) === "banned") {
                        ejectBannedPlayer(pl, stillLand, cache);
                    }
                }
                continue;
            }
            const curLand = getLandAt(bp.dimid, bp.x, bp.y, bp.z);
            if (!cache) {
                cache = { dimid: bp.dimid, bx: bp.x, by: bp.y, bz: bp.z, landId: null, safePos: null };
                playerMoveCache.set(xuid, cache);
            } else {
                cache.dimid = bp.dimid;
                cache.bx = bp.x;
                cache.by = bp.y;
                cache.bz = bp.z;
            }

            if (curLand && !opBypassXuids.has(xuid) && resolveRole(curLand, xuid) === "banned") {
                ejectBannedPlayer(pl, curLand, cache);
                continue;
            }

            if (!curLand) {
                cache.safePos = new FloatPos(pl.feetPos.x, pl.feetPos.y, pl.feetPos.z, bp.dimid);
            }

            const newLandId = curLand ? curLand.id : null;
            if (newLandId !== cache.landId) {
                const oldLand = cache.landId ? landsById.get(cache.landId) : null;
                cache.landId = newLandId;
                emitPlayerLandTransition(pl, oldLand, curLand, bp);
                if (config.movement.showActionBar && !getPlayerPref(xuid).hideMoveTip) {
                    if (curLand) {
                        const ownerTag = curLand.isSystem ? "系统领地" : curLand.owner.name;
                        const welcome = curLand.meta.welcomeMsg ? (" §7- §f" + curLand.meta.welcomeMsg) : "";
                        pl.tell("§a▶ 进入领地 §e" + curLand.name + " §7(" + ownerTag + ")" + welcome, 5);
                    } else if (oldLand) {
                        const bye = oldLand.meta.leaveMsg ? (" §7- §f" + oldLand.meta.leaveMsg) : "";
                        pl.tell("§7◀ 已离开领地 §f" + oldLand.name + bye, 5);
                    }
                }
            }
        }
    }, Math.max(250, config.movement.checkIntervalMs));
}

restartMoveCheckTimer();

let billingTimerId = null;

function restartBillingTimer(wasUpkeepEnabled) {
    if (billingTimerId !== null) {
        clearInterval(billingTimerId);
        billingTimerId = null;
    }
    if (config.economy.billing.upkeepEnabled) {
        const forceResetAll = wasUpkeepEnabled !== undefined && !wasUpkeepEnabled;
        BillingService.syncUpkeepSchedules(forceResetAll);
    }
    if (config.economy.billing.upkeepEnabled || config.economy.billing.inactiveCleanupDays > 0 || config.market.rentEnabled || landsByTenant.size > 0) {
        const intervalMs = Math.max(10, config.economy.billing.checkIntervalSeconds) * 1000;
        billingTimerId = setInterval(() => BillingService.runCycleCheck(), intervalMs);
    }
}

restartBillingTimer();

let backupTimerId = null;

function restartBackupTimer() {
    if (backupTimerId !== null) {
        clearInterval(backupTimerId);
        backupTimerId = null;
    }
    if (!config.backup.enabled || config.backup.autoIntervalHours <= 0) return;
    const intervalMs = Math.max(1, config.backup.autoIntervalHours) * 3600000;
    backupTimerId = setInterval(() => {
        if (config.backup.onlyWhenDirty && !dataDirtySinceLastBackup) return;
        const r = BackupService.createBackup("auto", "SYSTEM", "SYSTEM");
        if (r.ok) {
            logger.info("自动全量备份已完成: " + r.fileName + " (领地 " + r.landCount + " 块)");
        } else {
            logger.warn("自动备份失败: " + r.error);
        }
    }, intervalMs);
}

restartBackupTimer();

mc.listen("onJoin", (player) => {
    if (player.isSimulatedPlayer()) return;
    const xuid = player.xuid;
    const owned = landsByOwner.get(xuid);
    if (owned) {
        const now = Date.now();
        let hasFrozen = false;
        owned.forEach((landId) => {
            const land = landsById.get(landId);
            land.meta.ownerLastSeenAt = now;
            land.owner.name = player.realName;
            land.owner.uuid = player.uuid;
            if (land.billing.frozen) hasFrozen = true;
            saveLand(land);
        });
        if (hasFrozen) {
            player.tell(PREFIX + "§c[欠费提醒] §f你有领地因维护税欠费处于冻结状态，请输入 §b/land §f补缴解冻！");
        }
    }
    const rented = landsByTenant.get(xuid);
    if (rented) {
        let hasParentFrozen = false;
        rented.forEach((landId) => {
            const land = landsById.get(landId);
            land.market.tenant.name = player.realName;
            land.market.tenant.uuid = player.uuid;
            saveLand(land);
            if (isLandFrozen(land)) hasParentFrozen = true;
        });
        if (hasParentFrozen) {
            player.tell(PREFIX + "§c[租约冻结提醒] §f你承租的子领地因所属主领地欠缴维护税被连带冻结，请联系房东补缴！");
        }
    }
    flushOfflineNotices(player);
});

mc.listen("onLeft", (player) => {
    const xuid = player.xuid;
    stopPreview(xuid);
    selectStates.delete(xuid);
    playerMoveCache.delete(xuid);
    opBypassXuids.delete(xuid);
    playerPrefs.delete(xuid);
    denyHintCooldown.delete(xuid);
});

ll.onUnload(() => {
    if (moveCheckTimerId !== null) {
        clearInterval(moveCheckTimerId);
        moveCheckTimerId = null;
    }
    if (billingTimerId !== null) {
        clearInterval(billingTimerId);
        billingTimerId = null;
    }
    if (backupTimerId !== null) {
        clearInterval(backupTimerId);
        backupTimerId = null;
    }
    stopWebHubRegister();
    previewTimers.forEach((rec) => clearInterval(rec.timerId));
    previewTimers.clear();
    kvDb.close();
});

function getPlayerMainLandCount(xuid) {
    const owned = landsByOwner.get(xuid);
    if (!owned) return 0;
    let count = 0;
    owned.forEach((id) => {
        if (landsById.get(id).parentId === null) count++;
    });
    return count;
}

function getPlayerRentCount(xuid) {
    const rented = landsByTenant.get(xuid);
    return rented ? rented.size : 0;
}

function getPlayerTotalArea(xuid) {
    const owned = landsByOwner.get(xuid);
    if (!owned) return 0;
    let total = 0;
    owned.forEach((id) => {
        const l = landsById.get(id);
        if (l.parentId === null) {
            total += (l.bounds.maxX - l.bounds.minX + 1) * (l.bounds.maxZ - l.bounds.minZ + 1);
        }
    });
    return total;
}

function createLandRecord(params) {
    const now = Date.now();
    const id = allocLandId();
    const cx = Math.floor((params.bounds.minX + params.bounds.maxX) / 2) + 0.5;
    const cz = Math.floor((params.bounds.minZ + params.bounds.maxZ) / 2) + 0.5;
    const cy = params.tpY !== undefined ? params.tpY : (params.mode === "3d" ? params.bounds.minY + 1 : 65);
    const isMainLand = !params.parentId;
    const cycleMs = Math.max(1, config.economy.billing.upkeepCycleHours) * 3600000;
    const land = {
        id: id,
        version: 1,
        name: params.name,
        mode: params.mode,
        isSystem: !!params.isSystem,
        parentId: params.parentId || null,
        dimid: params.dimid,
        bounds: deepClone(params.bounds),
        owner: params.isSystem
            ? { xuid: "", uuid: "", name: "SYSTEM" }
            : { xuid: params.owner.xuid, uuid: params.owner.uuid, name: params.owner.name },
        admins: [],
        members: {},
        bans: {},
        visitorPerms: deepClone(config.defaultVisitorPerms),
        envFlags: deepClone(config.defaultEnvFlags),
        meta: {
            tp: { x: cx, y: cy, z: cz, dimid: params.dimid },
            welcomeMsg: "",
            leaveMsg: "",
            isPublic: false,
            createdAt: now,
            ownerLastSeenAt: now
        },
        billing: {
            model: config.economy.billing.defaultModel,
            currency: params.currencyKey || config.economy.defaultCurrency,
            paidAmount: params.paidAmount || 0,
            taxRateOverride: null,
            lastPaidAt: now,
            nextDueAt: (isMainLand && !params.isSystem && config.economy.billing.upkeepEnabled) ? (now + cycleMs) : null,
            graceUntil: null,
            frozen: false
        },
        market: {
            status: "none",
            currency: config.economy.billing.marketCurrency,
            price: 0,
            rentCycleSeconds: 0,
            maxTotalCycles: 4,
            allowRenew: true,
            relistOnExpire: true,
            tenant: null,
            rentExpireAt: null,
            autoRenew: false,
            preRentSnapshot: null
        }
    };
    registerMemoryIndexes(land);
    indexLand(land);
    saveLand(land);
    return land;
}

function checkSubLandsDeletable(parentLand) {
    const subs = getSubLandsOf(parentLand.id);
    for (let i = 0; i < subs.length; i++) {
        const sub = subs[i];
        if (isSpecialSubLand(sub)) {
            return {
                ok: false,
                error: "子领地 [" + sub.name + "] 处于特殊保护状态（租约期内或冻结中），无法删除父领地",
                subs: subs
            };
        }
    }
    return { ok: true, subs: subs };
}

function deleteLandCascade(actorXuid, actorName, land, auditAction, auditDetail) {
    if (land.parentId === null) {
        const subs = getSubLandsOf(land.id);
        for (let i = 0; i < subs.length; i++) {
            const sub = subs[i];
            unindexLand(sub);
            unregisterMemoryIndexes(sub);
            kvDb.delete("land:" + sub.id);
            emitLandLifecycleEvent("land_delete", sub, actorXuid, actorName, { reason: auditAction, cascadeParentId: land.id });
        }
    }
    unindexLand(land);
    unregisterMemoryIndexes(land);
    kvDb.delete("land:" + land.id);
    dataDirtySinceLastBackup = true;
    writeAuditLog(actorXuid, actorName, auditAction, land.id, auditDetail);
    emitLandLifecycleEvent("land_delete", land, actorXuid, actorName, { reason: auditAction, detail: auditDetail || "" });
}

function applyOwnershipChange(land, newOwnerInfo) {
    const wasSystem = land.isSystem;
    const oldOwnerXuid = land.owner.xuid;
    unregisterMemoryIndexes(land);
    land.isSystem = false;
    land.owner = { xuid: newOwnerInfo.xuid, uuid: newOwnerInfo.uuid || "", name: newOwnerInfo.name };
    if (!isLandRented(land)) {
        const admIdx = land.admins.indexOf(newOwnerInfo.xuid);
        if (admIdx !== -1) land.admins.splice(admIdx, 1);
        delete land.members[newOwnerInfo.xuid];
        delete land.bans[newOwnerInfo.xuid];
        if (land.market.status === "for_sale" || land.market.status === "for_rent") {
            land.market.status = "none";
            land.market.price = 0;
            land.market.rentCycleSeconds = 0;
        }
    }
    land.meta.ownerLastSeenAt = Date.now();
    registerMemoryIndexes(land);
    saveLand(land);

    if (land.parentId !== null && isLandRented(land) && land.market.tenant.xuid === newOwnerInfo.xuid) {
        terminateLease("SYSTEM", "SYSTEM", land, "owner_bought_self");
    }

    if (land.parentId === null) {
        const subs = getSubLandsOf(land.id);
        for (let i = 0; i < subs.length; i++) {
            const sub = subs[i];
            if ((wasSystem && sub.isSystem) || (!sub.isSystem && oldOwnerXuid && sub.owner.xuid === oldOwnerXuid)) {
                applyOwnershipChange(sub, newOwnerInfo);
            } else if (isLandRented(sub) && sub.market.tenant.xuid === newOwnerInfo.xuid) {
                terminateLease("SYSTEM", "SYSTEM", sub, "owner_bought_self");
            } else if (sub.market.status === "for_rent") {
                sub.market.status = "none";
                sub.market.price = 0;
                sub.market.rentCycleSeconds = 0;
                saveLand(sub);
            }
        }
    }
    return oldOwnerXuid;
}

function executeBuySelection(player, customName, asSystem) {
    const st = getSelectState(player.xuid);
    const sel = getSelectedBounds(st);
    if (!sel) {
        return { ok: false, error: "请先完成 Pos1 与 Pos2 选点（需在同一维度）" };
    }
    const isAdminFree = (asSystem || (opBypassXuids.has(player.xuid) && config.limits.opFreeBuy));
    const quote = PricingEngine.quoteCreate(player.xuid, sel.mode, sel.dimid, sel.bounds, asSystem);
    if (!quote.ok) return quote;

    if (!isAdminFree) {
        const ownedCount = getPlayerMainLandCount(player.xuid);
        if (ownedCount >= config.limits.maxLandsPerPlayer) {
            return { ok: false, error: "已达个人最大领地数量上限 (" + config.limits.maxLandsPerPlayer + ")" };
        }
        const newArea = quote.area;
        if (getPlayerTotalArea(player.xuid) + newArea > config.limits.maxTotalAreaPerPlayer) {
            return { ok: false, error: "总领地面积超出上限 (" + config.limits.maxTotalAreaPerPlayer + ")" };
        }
    }

    const overlap = findOverlap(sel.dimid, sel.mode, sel.bounds, null);
    if (overlap) {
        return { ok: false, error: "选区与领地 [" + overlap.name + "] 存在重叠或缓冲距离冲突" };
    }

    let rawName = (customName || "").trim();
    if (!rawName) {
        const idx = getPlayerMainLandCount(player.xuid) + 1;
        rawName = asSystem ? ("系统领地#" + (nextLandSeq + 1)) : (player.realName + "的领地#" + idx);
    }
    if (rawName.length > config.limits.maxLandNameLength) {
        rawName = rawName.slice(0, config.limits.maxLandNameLength);
    }

    const cost = isAdminFree ? 0 : quote.cost;
    const curKey = config.economy.defaultCurrency;
    if (cost > 0) {
        if (!EconomyAdapter.charge({ xuid: player.xuid, uuid: player.uuid, name: player.realName, player: player }, cost, curKey, "buy_land:" + rawName)) {
            const { cfg } = EconomyAdapter.resolveCurrency(curKey);
            return { ok: false, error: "余额不足！需要 " + cost + " " + cfg.unitName };
        }
    }

    const land = createLandRecord({
        name: rawName,
        mode: sel.mode,
        isSystem: !!asSystem,
        parentId: null,
        dimid: sel.dimid,
        bounds: sel.bounds,
        owner: { xuid: player.xuid, uuid: player.uuid, name: player.realName },
        tpY: Math.floor(player.feetPos.y),
        currencyKey: curKey,
        paidAmount: cost
    });
    exitWizardMode(player, true);
    startPreviewBounds(player, land.dimid, land.mode, land.bounds);
    playPlayerSound(player, "success");
    writeAuditLog(player.xuid, player.realName, asSystem ? "create_system_land" : "buy_land", land.id, land.name + " cost=" + cost);
    emitLandLifecycleEvent("land_create", land, player.xuid, player.realName, { asSystem: !!asSystem, cost: cost, currencyKey: curKey });
    return { ok: true, land: land, cost: cost, unitName: quote.unitName };
}

function executeCreateSubLand(player, customName) {
    const st = getSelectState(player.xuid);
    const sel = getSelectedBounds(st);
    if (!sel || st.task !== "create_sub") {
        return { ok: false, error: "请先完成子领地选点" };
    }
    const ev = evaluateWizardBounds(player, st, sel.dimid, sel.bounds);
    if (!ev.ok) return ev;

    const parentLand = ev.parentLand;
    let rawName = (customName || "").trim();
    if (!rawName) {
        rawName = parentLand.name + "-子区#" + (getSubLandsOf(parentLand.id).length + 1);
    }
    if (rawName.length > config.limits.maxLandNameLength) {
        rawName = rawName.slice(0, config.limits.maxLandNameLength);
    }

    if (ev.fee > 0) {
        if (!EconomyAdapter.charge({ xuid: player.xuid, uuid: player.uuid, name: player.realName, player: player }, ev.fee, ev.currencyKey, "create_sub_land:" + rawName)) {
            return { ok: false, error: "余额不足！需要手续费 " + ev.fee + " " + ev.unitName };
        }
    }

    const tpY = sel.mode === "3d"
        ? Math.max(sel.bounds.minY, Math.min(sel.bounds.maxY, Math.floor(player.feetPos.y)))
        : Math.floor(player.feetPos.y);

    const sub = createLandRecord({
        name: rawName,
        mode: sel.mode,
        isSystem: parentLand.isSystem,
        parentId: parentLand.id,
        dimid: sel.dimid,
        bounds: sel.bounds,
        owner: parentLand.owner,
        tpY: tpY,
        currencyKey: ev.currencyKey,
        paidAmount: ev.fee
    });
    exitWizardMode(player, true);
    startPreviewBounds(player, sub.dimid, sub.mode, sub.bounds, config.selection.subParticleType);
    playPlayerSound(player, "success");
    writeAuditLog(player.xuid, player.realName, "create_sub_land", sub.id, "parent=" + parentLand.id + " name=" + sub.name);
    emitLandLifecycleEvent("subland_create", sub, player.xuid, player.realName, { parentId: parentLand.id, fee: ev.fee, currencyKey: ev.currencyKey });
    return { ok: true, land: sub, fee: ev.fee, unitName: ev.unitName };
}

function executeAbandonLand(actor, land, forceByAdmin) {
    if (land.parentId === null) {
        const subCheck = checkSubLandsDeletable(land);
        if (!subCheck.ok) return { ok: false, error: subCheck.error };
    } else if (isLandRented(land)) {
        return { ok: false, error: "该子领地处于租约期内，无法删除" };
    }

    const refundAmt = forceByAdmin ? 0 : PricingEngine.quoteAbandonRefund(land);
    const curKey = land.billing.currency;
    if (refundAmt > 0 && !land.isSystem) {
        EconomyAdapter.refund({ xuid: land.owner.xuid, uuid: land.owner.uuid, name: land.owner.name }, refundAmt, curKey, "abandon_land:" + land.id);
    }
    deleteLandCascade(
        actor.xuid,
        actor.realName,
        land,
        forceByAdmin ? "admin_delete_land" : "abandon_land",
        land.name + " refund=" + refundAmt
    );
    return { ok: true, refund: refundAmt, unitName: EconomyAdapter.resolveCurrency(curKey).cfg.unitName };
}

function executeResizeLand(player, land, newBounds) {
    if (isLandRented(land)) {
        return { ok: false, error: "该子领地处于租约期内，无法重新圈地" };
    }
    if (land.parentId !== null) {
        const parentLand = landsById.get(land.parentId);
        if (!parentLand) return { ok: false, error: "所属父领地已不存在" };
        const inside = validateInsideParent(parentLand, land.mode, newBounds);
        if (!inside.ok) return inside;
        const subOverlap = findSubLandOverlap(parentLand.id, land.mode, newBounds, land.id);
        if (subOverlap) {
            return { ok: false, error: "与同级子领地 [" + subOverlap.name + "] 存在范围重叠" };
        }
        const oldSubBounds = deepClone(land.bounds);
        unindexLand(land);
        land.bounds = deepClone(newBounds);
        const tp = land.meta.tp;
        if (!containsPoint(land, Math.floor(tp.x), Math.floor(tp.y), Math.floor(tp.z))) {
            const cx = Math.floor((newBounds.minX + newBounds.maxX) / 2) + 0.5;
            const cz = Math.floor((newBounds.minZ + newBounds.maxZ) / 2) + 0.5;
            const cy = land.mode === "3d" ? Math.max(newBounds.minY, Math.min(newBounds.maxY, Math.floor(player.feetPos.y))) : Math.floor(player.feetPos.y);
            land.meta.tp = { x: cx, y: cy, z: cz, dimid: land.dimid };
            player.tell(PREFIX + "§e原子领地传送点已在新范围外，已自动移至新范围中心");
        }
        indexLand(land);
        saveLand(land);
        startPreviewBounds(player, land.dimid, land.mode, land.bounds, config.selection.subParticleType);
        playPlayerSound(player, "success");
        writeAuditLog(player.xuid, player.realName, "resize_sub_land", land.id, JSON.stringify(newBounds));
        emitLandLifecycleEvent("land_resize", land, player.xuid, player.realName, { oldBounds: oldSubBounds, newBounds: deepClone(land.bounds) });
        const { cfg } = EconomyAdapter.resolveCurrency(land.billing.currency);
        return { ok: true, quote: { delta: 0, isRefund: false, unitName: cfg.unitName, metrics: inside.metrics }, isAdminFree: true };
    }

    const isAdminFree = land.isSystem || player.xuid !== land.owner.xuid || (opBypassXuids.has(player.xuid) && config.limits.opFreeBuy);
    const quote = PricingEngine.quoteResize(player.xuid, land, newBounds);
    if (!quote.ok) return quote;

    const childCheck = validateChildrenContained(land, newBounds);
    if (!childCheck.ok) return childCheck;

    const overlap = findOverlap(land.dimid, land.mode, newBounds, land.id);
    if (overlap) {
        return { ok: false, error: "调整后范围与领地 [" + overlap.name + "] 存在重叠或缓冲冲突" };
    }

    if (!isAdminFree) {
        const oldArea = (land.bounds.maxX - land.bounds.minX + 1) * (land.bounds.maxZ - land.bounds.minZ + 1);
        const newArea = (newBounds.maxX - newBounds.minX + 1) * (newBounds.maxZ - newBounds.minZ + 1);
        if (getPlayerTotalArea(land.owner.xuid) - oldArea + newArea > config.limits.maxTotalAreaPerPlayer) {
            return { ok: false, error: "调整后总面积超出个人上限 (" + config.limits.maxTotalAreaPerPlayer + ")" };
        }
        if (quote.delta > 0) {
            if (quote.isRefund) {
                EconomyAdapter.refund({ xuid: player.xuid, uuid: player.uuid, name: player.realName, player: player }, quote.delta, quote.currencyKey, "resize_refund:" + land.id);
                land.billing.paidAmount = Math.max(0, land.billing.paidAmount - quote.delta);
            } else {
                if (!EconomyAdapter.charge({ xuid: player.xuid, uuid: player.uuid, name: player.realName, player: player }, quote.delta, quote.currencyKey, "resize_charge:" + land.id)) {
                    return { ok: false, error: "余额不足，需要补交 " + quote.delta + " " + quote.unitName };
                }
                land.billing.paidAmount = land.billing.paidAmount + quote.delta;
            }
        }
    }

    const oldMainBounds = deepClone(land.bounds);
    unindexLand(land);
    land.bounds = deepClone(newBounds);
    const tp = land.meta.tp;
    if (!containsPoint(land, Math.floor(tp.x), Math.floor(tp.y), Math.floor(tp.z))) {
        const cx = Math.floor((newBounds.minX + newBounds.maxX) / 2) + 0.5;
        const cz = Math.floor((newBounds.minZ + newBounds.maxZ) / 2) + 0.5;
        const cy = land.mode === "3d" ? Math.max(newBounds.minY, Math.min(newBounds.maxY, Math.floor(player.feetPos.y))) : Math.floor(player.feetPos.y);
        land.meta.tp = { x: cx, y: cy, z: cz, dimid: land.dimid };
        player.tell(PREFIX + "§e原领地传送点已在新范围外，已自动移至新领地中心");
    }
    indexLand(land);
    saveLand(land);
    previewLandBounds(player, land);
    playPlayerSound(player, "success");
    writeAuditLog(player.xuid, player.realName, "resize_land", land.id, JSON.stringify(newBounds));
    emitLandLifecycleEvent("land_resize", land, player.xuid, player.realName, { oldBounds: oldMainBounds, newBounds: deepClone(land.bounds) });
    return { ok: true, quote: quote, isAdminFree: isAdminFree };
}

function executeTransferOwner(actor, land, targetName, byAdmin) {
    if (isLandRented(land)) return { ok: false, error: "该子领地处于租约期内，无法过户" };
    const info = resolveTargetPlayerInfo(targetName);
    if (!info) return { ok: false, error: "未找到玩家 [" + targetName + "] 的档案记录（需至少进过一次服）" };
    if (!land.isSystem && land.owner.xuid === info.xuid) return { ok: false, error: "目标玩家已是该领地领主" };

    if (land.parentId === null && !byAdmin && !opBypassXuids.has(actor.xuid)) {
        if (getPlayerMainLandCount(info.xuid) >= config.limits.maxLandsPerPlayer) {
            return { ok: false, error: "对方领地数量已达上限 (" + config.limits.maxLandsPerPlayer + ")" };
        }
        const m = PricingEngine.calcBoundsMetrics(land.mode, land.bounds);
        if (getPlayerTotalArea(info.xuid) + m.area > config.limits.maxTotalAreaPerPlayer) {
            return { ok: false, error: "对方领地总面积将超出上限 (" + config.limits.maxTotalAreaPerPlayer + ")" };
        }
    }

    const oldOwnerXuid = applyOwnershipChange(land, info);
    writeAuditLog(actor.xuid, actor.realName, byAdmin ? "admin_transfer" : "transfer_owner", land.id, oldOwnerXuid + " -> " + info.xuid);
    emitLandLifecycleEvent("land_transfer", land, actor.xuid, actor.realName, {
        oldOwnerXuid: oldOwnerXuid,
        newOwner: deepClone(land.owner),
        reason: byAdmin ? "admin_transfer" : "transfer_owner"
    });
    return { ok: true, newOwner: info };
}

function executeMarketBuy(buyer, land) {
    if (!config.market.enabled) {
        return { ok: false, error: "当前服务器未开启领地交易市场" };
    }
    if (land.parentId !== null) {
        return { ok: false, error: "子领地不支持交易市场购买，请使用过户或租赁功能" };
    }
    if (land.market.status !== "for_sale") {
        return { ok: false, error: "该领地当前未在售" };
    }
    if (!land.isSystem && land.owner.xuid === buyer.xuid) {
        return { ok: false, error: "不能购买自己的领地" };
    }
    if (isLandFrozen(land)) {
        return { ok: false, error: "该领地当前处于欠费冻结状态，暂无法交易" };
    }

    if (getPlayerMainLandCount(buyer.xuid) >= config.limits.maxLandsPerPlayer) {
        return { ok: false, error: "你拥有的主领地数量已达上限 (" + config.limits.maxLandsPerPlayer + ")" };
    }
    const m = PricingEngine.calcBoundsMetrics(land.mode, land.bounds);
    if (getPlayerTotalArea(buyer.xuid) + m.area > config.limits.maxTotalAreaPerPlayer) {
        return { ok: false, error: "购买后你的领地总面积将超出上限 (" + config.limits.maxTotalAreaPerPlayer + ")" };
    }

    const price = land.market.price;
    const curKey = land.market.currency;
    const { cfg } = EconomyAdapter.resolveCurrency(curKey);
    const tax = Math.max(0, Math.floor(price * config.market.saleTaxRate));
    const sellerGain = Math.max(0, price - tax);
    const oldOwner = deepClone(land.owner);
    const wasSystem = land.isSystem;

    if (price > 0) {
        if (!EconomyAdapter.charge({ xuid: buyer.xuid, uuid: buyer.uuid, name: buyer.realName, player: buyer }, price, curKey, "market_buy:" + land.id)) {
            return { ok: false, error: "余额不足！需要 " + price + " " + cfg.unitName };
        }
    }

    if (!wasSystem && sellerGain > 0) {
        EconomyAdapter.refund(oldOwner, sellerGain, curKey, "market_sell:" + land.id);
    }

    writeEconomyLog("market_sale_tax", curKey, buyer.xuid, wasSystem ? "SYSTEM" : oldOwner.xuid, price, tax, "land:" + land.id);
    land.billing.paidAmount = price;
    const oldOwnerXuid = applyOwnershipChange(land, { xuid: buyer.xuid, uuid: buyer.uuid, name: buyer.realName });
    playPlayerSound(buyer, "success");
    if (!wasSystem && oldOwner.xuid) {
        pushPlayerNotice(oldOwner.xuid, "领地交易成交", "你的主领地 [" + land.name + "] 已被 " + buyer.realName + " 以 " + price + " " + cfg.unitName + " 买下，税后实收 " + sellerGain + " " + cfg.unitName + "。");
    }
    writeAuditLog(buyer.xuid, buyer.realName, "market_buy_land", land.id, oldOwnerXuid + " -> " + buyer.xuid + " price=" + price + " tax=" + tax);
    emitLandLifecycleEvent("land_transfer", land, buyer.xuid, buyer.realName, {
        oldOwnerXuid: oldOwnerXuid,
        newOwner: deepClone(land.owner),
        reason: "market_buy",
        price: price,
        tax: tax
    });
    emitLandLifecycleEvent("land_market_change", land, buyer.xuid, buyer.realName, {
        action: "buy",
        oldOwnerXuid: oldOwnerXuid,
        newOwnerXuid: buyer.xuid,
        price: price,
        tax: tax
    });
    return { ok: true, land: land, price: price, tax: tax, unitName: cfg.unitName };
}

const RENT_TERMINATE_REASON_LABELS = {
    rent_expired: "租期已满",
    auto_renew_failed: "自动续租扣款失败",
    tenant_early_cancel: "租客主动退租",
    admin_force_terminate: "管理员强制解约",
    owner_bought_self: "承租人已购入所属主领地"
};

function getSubLandParent(land) {
    return landsById.get(land.parentId);
}

function isSubLandLandlord(xuid, subLand) {
    if (!xuid || subLand.parentId === null) return false;
    const parent = getSubLandParent(subLand);
    return !!parent && !parent.isSystem && parent.owner.xuid === xuid;
}

function hasSubLandRentAccess(pl, subLand) {
    if (subLand.parentId === null) return false;
    return pl.isOP() || opBypassXuids.has(pl.xuid) || isSubLandLandlord(pl.xuid, subLand);
}

function executeListForRent(actor, land, price, cycleHours, maxTotalCycles, allowRenew, relistOnExpire) {
    if (!config.market.rentEnabled) {
        return { ok: false, error: "当前服务器未开启子领地租赁功能" };
    }
    if (land.parentId === null) {
        return { ok: false, error: "仅子领地支持出租，主领地不支持租赁" };
    }
    if (!hasSubLandRentAccess(actor, land)) {
        return { ok: false, error: "仅所属主领地领主（或 OP）可出租子领地" };
    }
    if (isLandRented(land)) {
        return { ok: false, error: "该子领地当前已在租约期内" };
    }
    if (isLandFrozen(land)) {
        return { ok: false, error: "领地处于欠费冻结状态，无法招租" };
    }
    if (!Number.isInteger(price) || price < 1) {
        return { ok: false, error: "每期租金必须为正整数" };
    }
    if (!Number.isInteger(cycleHours) || cycleHours < config.market.minRentCycleHours || cycleHours > config.market.maxRentCycleHours) {
        return { ok: false, error: "租期小时数需在 " + config.market.minRentCycleHours + "~" + config.market.maxRentCycleHours + " 小时之间" };
    }
    if (!Number.isInteger(maxTotalCycles) || maxTotalCycles < 1 || maxTotalCycles > 30) {
        return { ok: false, error: "最大累计租期数需在 1~30 期之间" };
    }

    land.market.status = "for_rent";
    land.market.currency = config.economy.billing.marketCurrency;
    land.market.price = price;
    land.market.rentCycleSeconds = cycleHours * 3600;
    land.market.maxTotalCycles = maxTotalCycles;
    land.market.allowRenew = !!allowRenew;
    land.market.relistOnExpire = !!relistOnExpire;
    saveLand(land);
    writeAuditLog(actor.xuid, actor.realName, "rent_list", land.id, "price=" + price + " hours=" + cycleHours + " maxCycles=" + maxTotalCycles + " allowRenew=" + land.market.allowRenew + " relist=" + land.market.relistOnExpire);
    emitLandLifecycleEvent("land_market_change", land, actor.xuid, actor.realName, {
        action: "list_rent",
        price: price,
        cycleHours: cycleHours,
        maxTotalCycles: maxTotalCycles
    });
    return { ok: true, land: land };
}

function executeUnlistRent(actor, land) {
    if (land.parentId === null) {
        return { ok: false, error: "仅子领地支持租赁操作" };
    }
    if (!hasSubLandRentAccess(actor, land)) {
        return { ok: false, error: "仅所属主领地领主（或 OP）可下架招租" };
    }
    if (land.market.status !== "for_rent") {
        return { ok: false, error: "该子领地当前未处于招租状态" };
    }
    land.market.status = "none";
    land.market.price = 0;
    land.market.rentCycleSeconds = 0;
    saveLand(land);
    writeAuditLog(actor.xuid, actor.realName, "rent_unlist", land.id, "");
    emitLandLifecycleEvent("land_market_change", land, actor.xuid, actor.realName, { action: "unlist_rent" });
    return { ok: true };
}

function executeStartRent(tenantPlayer, land, cycles, autoRenew) {
    if (!config.market.rentEnabled) {
        return { ok: false, error: "当前服务器未开启子领地租赁功能" };
    }
    if (land.parentId === null) {
        return { ok: false, error: "仅子领地支持租赁" };
    }
    if (land.market.status !== "for_rent") {
        return { ok: false, error: "该子领地当前未在招租" };
    }
    if (isLandFrozen(land)) {
        return { ok: false, error: "所属主领地或该子领地已冻结，暂无法承租" };
    }
    const parentLand = getSubLandParent(land);
    if (!parentLand.isSystem && parentLand.owner.xuid === tenantPlayer.xuid) {
        return { ok: false, error: "不能承租自己主领地名下的子领地" };
    }
    if (getPlayerRentCount(tenantPlayer.xuid) >= config.limits.maxRentsPerPlayer) {
        return { ok: false, error: "你同时承租的子领地数量已达上限 (" + config.limits.maxRentsPerPlayer + ")" };
    }
    const maxCycles = land.market.maxTotalCycles || 4;
    if (!Number.isInteger(cycles) || cycles < 1 || cycles > maxCycles) {
        return { ok: false, error: "承租期数需在 1~" + maxCycles + " 期之间" };
    }

    const curKey = land.market.currency;
    const { cfg } = EconomyAdapter.resolveCurrency(curKey);
    const totalPrice = land.market.price * cycles;
    const tax = Math.max(0, Math.floor(totalPrice * config.market.rentTaxRate));
    const landlordGain = Math.max(0, totalPrice - tax);

    if (!EconomyAdapter.charge({ xuid: tenantPlayer.xuid, uuid: tenantPlayer.uuid, name: tenantPlayer.realName, player: tenantPlayer }, totalPrice, curKey, "rent_start:" + land.id)) {
        return { ok: false, error: "余额不足！需要 " + totalPrice + " " + cfg.unitName };
    }
    if (!parentLand.isSystem && landlordGain > 0) {
        EconomyAdapter.refund({ xuid: parentLand.owner.xuid, uuid: parentLand.owner.uuid, name: parentLand.owner.name }, landlordGain, curKey, "rent_income:" + land.id);
    }
    writeEconomyLog("rent_tax", curKey, tenantPlayer.xuid, parentLand.isSystem ? "SYSTEM" : parentLand.owner.xuid, totalPrice, tax, "land:" + land.id);

    const now = Date.now();
    const expireAt = now + (land.market.rentCycleSeconds * 1000 * cycles);
    land.market.preRentSnapshot = {
        name: land.name,
        tp: deepClone(land.meta.tp),
        visitorPerms: deepClone(land.visitorPerms),
        envFlags: deepClone(land.envFlags),
        welcomeMsg: land.meta.welcomeMsg || "",
        leaveMsg: land.meta.leaveMsg || "",
        isPublic: !!land.meta.isPublic
    };

    unregisterMemoryIndexes(land);
    land.admins = [];
    land.members = {};
    land.bans = {};
    land.market.status = "rented";
    land.market.tenant = { xuid: tenantPlayer.xuid, uuid: tenantPlayer.uuid, name: tenantPlayer.realName };
    land.market.rentExpireAt = expireAt;
    land.market.autoRenew = land.market.allowRenew ? !!autoRenew : false;
    registerMemoryIndexes(land);
    saveLand(land);

    playPlayerSound(tenantPlayer, "success");
    if (!parentLand.isSystem) {
        pushPlayerNotice(parentLand.owner.xuid, "子领地已被承租", "你的子领地 [" + land.name + "] 已被 " + tenantPlayer.realName + " 承租 " + cycles + " 期（实收 " + landlordGain + " " + cfg.unitName + "）。");
    }
    writeAuditLog(tenantPlayer.xuid, tenantPlayer.realName, "rent_start", land.id, "cycles=" + cycles + " price=" + totalPrice + " tax=" + tax);
    emitLandLifecycleEvent("land_market_change", land, tenantPlayer.xuid, tenantPlayer.realName, {
        action: "rent_start",
        tenantXuid: tenantPlayer.xuid,
        tenantName: tenantPlayer.realName,
        cycles: cycles,
        totalPrice: totalPrice,
        expireAt: expireAt
    });
    return { ok: true, land: land, totalPrice: totalPrice, tax: tax, expireAt: expireAt, unitName: cfg.unitName };
}

function executeRenewRent(actorAccount, land, cycles, isAuto, nowTs) {
    if (!config.market.rentEnabled) {
        return { ok: false, error: "当前服务器未开启子领地租赁功能" };
    }
    if (!isLandRented(land)) {
        return { ok: false, error: "该子领地当前未处于租约期" };
    }
    if (!isLandTenant(land, actorAccount.xuid)) {
        return { ok: false, error: "你不是该子领地的当前租客" };
    }
    if (isLandFrozen(land)) {
        return { ok: false, error: "所属主领地已冻结，暂无法续租" };
    }
    if (!land.market.allowRenew) {
        return { ok: false, error: "房东未开放续租（或已设为到期收回），当前租约不可续租" };
    }
    if (!Number.isInteger(cycles) || cycles < 1) {
        return { ok: false, error: "续租期数必须为正整数" };
    }
    const now = nowTs || Date.now();
    const cycleMs = land.market.rentCycleSeconds * 1000;
    const maxCycles = land.market.maxTotalCycles || 4;
    const baseExpire = Math.max(now, land.market.rentExpireAt);
    const newExpire = baseExpire + cycleMs * cycles;
    if (newExpire - now > cycleMs * maxCycles + 60000) {
        return { ok: false, error: "续租后累计剩余租期不能超过上限 (" + maxCycles + " 期)" };
    }

    const parentLand = getSubLandParent(land);
    const curKey = land.market.currency;
    const { cfg } = EconomyAdapter.resolveCurrency(curKey);
    const totalPrice = land.market.price * cycles;
    const tax = Math.max(0, Math.floor(totalPrice * config.market.rentTaxRate));
    const landlordGain = Math.max(0, totalPrice - tax);

    if (!EconomyAdapter.charge(actorAccount, totalPrice, curKey, (isAuto ? "rent_auto_renew:" : "rent_renew:") + land.id)) {
        return { ok: false, error: "余额不足！需要 " + totalPrice + " " + cfg.unitName };
    }
    if (!parentLand.isSystem && landlordGain > 0) {
        EconomyAdapter.refund({ xuid: parentLand.owner.xuid, uuid: parentLand.owner.uuid, name: parentLand.owner.name }, landlordGain, curKey, "rent_renew_income:" + land.id);
    }
    writeEconomyLog("rent_renew_tax", curKey, actorAccount.xuid, parentLand.isSystem ? "SYSTEM" : parentLand.owner.xuid, totalPrice, tax, "land:" + land.id);

    land.market.rentExpireAt = newExpire;
    saveLand(land);
    if (!isAuto && actorAccount.player) playPlayerSound(actorAccount.player, "success");
    writeAuditLog(actorAccount.xuid, actorAccount.name, isAuto ? "rent_auto_renew" : "rent_renew", land.id, "cycles=" + cycles + " price=" + totalPrice);
    emitLandLifecycleEvent("land_market_change", land, actorAccount.xuid, actorAccount.name, {
        action: isAuto ? "rent_auto_renew" : "rent_renew",
        tenantXuid: actorAccount.xuid,
        cycles: cycles,
        totalPrice: totalPrice,
        expireAt: newExpire
    });
    return { ok: true, land: land, totalPrice: totalPrice, tax: tax, expireAt: newExpire, unitName: cfg.unitName };
}

function terminateLease(actorXuid, actorName, land, reason) {
    if (!isLandRented(land)) {
        return { ok: false, error: "该领地未处于出租状态" };
    }
    const oldTenant = deepClone(land.market.tenant);
    const parentLand = getSubLandParent(land);

    unregisterMemoryIndexes(land);
    land.admins = [];
    land.members = {};
    land.bans = {};
    if (land.market.preRentSnapshot) {
        const snap = land.market.preRentSnapshot;
        land.name = snap.name;
        land.meta.tp = deepClone(snap.tp);
        land.visitorPerms = deepClone(snap.visitorPerms);
        land.envFlags = deepClone(snap.envFlags);
        land.meta.welcomeMsg = snap.welcomeMsg;
        land.meta.leaveMsg = snap.leaveMsg;
        land.meta.isPublic = snap.isPublic;
        land.market.preRentSnapshot = null;
    }

    land.market.tenant = null;
    land.market.rentExpireAt = null;
    land.market.autoRenew = false;

    const shouldCloseListing =
        reason === "owner_bought_self" ||
        reason === "admin_force_terminate" ||
        !land.market.relistOnExpire ||
        !config.market.rentEnabled;
    if (shouldCloseListing) {
        land.market.status = "none";
        land.market.price = 0;
        land.market.rentCycleSeconds = 0;
    } else {
        land.market.status = "for_rent";
    }

    registerMemoryIndexes(land);
    saveLand(land);
    writeAuditLog(actorXuid, actorName, "rent_terminate", land.id, "reason=" + reason + " tenant=" + oldTenant.xuid);
    emitLandLifecycleEvent("land_market_change", land, actorXuid, actorName, {
        action: "rent_terminate",
        reason: reason,
        oldTenantXuid: oldTenant.xuid,
        oldTenantName: oldTenant.name
    });

    const reasonText = RENT_TERMINATE_REASON_LABELS[reason] || reason;
    const isSelfPurchase = reason === "owner_bought_self" && !parentLand.isSystem && oldTenant.xuid === parentLand.owner.xuid;

    if (isSelfPurchase) {
        pushPlayerNotice(oldTenant.xuid, "租约自购完结", "你已购入所属主领地，子领地 [" + land.name + "] 的原有租约已自动完结并收回自用。");
        return { ok: true, land: land };
    }

    if (oldTenant.xuid !== actorXuid) {
        pushPlayerNotice(oldTenant.xuid, "子领地租约结束", "你在子领地 [" + land.name + "] 的租约已结束（" + reasonText + "），管理权限已收回。");
    }
    if (!parentLand.isSystem && parentLand.owner.xuid !== actorXuid) {
        pushPlayerNotice(parentLand.owner.xuid, "子领地租约结束", "子领地 [" + land.name + "] 的租约已结束（" + reasonText + "），现状态为：" + (land.market.status === "for_rent" ? "继续招租中" : "已收回自用") + "。");
    }
    return { ok: true, land: land };
}

function executeCancelRent(tenantPlayer, land) {
    if (!isLandTenant(land, tenantPlayer.xuid)) {
        return { ok: false, error: "你不是该子领地的当前租客" };
    }
    return terminateLease(tenantPlayer.xuid, tenantPlayer.realName, land, "tenant_early_cancel");
}

function resolveTargetPlayerInfo(nameOrXuid) {
    const q = (nameOrXuid || "").trim();
    if (!q) return null;
    const online = mc.getPlayer(q);
    if (online && !online.isSimulatedPlayer()) {
        return { xuid: online.xuid, uuid: online.uuid, name: online.realName };
    }
    const byName = data.fromName(q);
    if (byName && byName.xuid) return byName;
    const byXuid = data.fromXuid(q);
    if (byXuid && byXuid.xuid) return byXuid;
    return null;
}

mc.listen("onServerStarted", () => {
    const cmd = mc.newCommand("land", "ULand 领地管理主命令（无参数打开图形界面）", PermType.Any);
    cmd.setAlias("ld");

    cmd.setEnum("NoArgAction", ["pos1", "pos2", "cancel", "info", "border", "settp", "admin", "reload", "list", "backup", "import", "help"]);
    cmd.setEnum("ModeAction", ["mode"]);
    cmd.setEnum("ModeType", ["2d", "3d"]);
    cmd.setEnum("BuyAction", ["buy"]);
    cmd.setEnum("ClaimAction", ["claim"]);
    cmd.setEnum("TpAction", ["tp"]);
    cmd.setEnum("TargetAction", ["trust", "untrust", "importfile", "restore"]);

    cmd.mandatory("noArgAct", ParamType.Enum, "NoArgAction", "NoArgAction", 1);
    cmd.mandatory("modeAct", ParamType.Enum, "ModeAction", "ModeAction", 1);
    cmd.optional("modeVal", ParamType.Enum, "ModeType", "ModeType", 1);
    cmd.mandatory("buyAct", ParamType.Enum, "BuyAction", "BuyAction", 1);
    cmd.optional("landName", ParamType.RawText);
    cmd.mandatory("claimAct", ParamType.Enum, "ClaimAction", "ClaimAction", 1);
    cmd.mandatory("sideLen", ParamType.Int);
    cmd.mandatory("tpAct", ParamType.Enum, "TpAction", "TpAction", 1);
    cmd.optional("tpTarget", ParamType.RawText);
    cmd.mandatory("targetAct", ParamType.Enum, "TargetAction", "TargetAction", 1);
    cmd.mandatory("targetText", ParamType.RawText);

    cmd.overload([]);
    cmd.overload(["NoArgAction"]);
    cmd.overload(["ModeAction", "ModeType"]);
    cmd.overload(["BuyAction", "landName"]);
    cmd.overload(["ClaimAction", "sideLen", "ModeType"]);
    cmd.overload(["TpAction", "tpTarget"]);
    cmd.overload(["TpAction"]);
    cmd.overload(["TargetAction", "targetText"]);

    cmd.setCallback((_cmd, ori, out, res) => {
        const pl = ori.player;
        const isConsole = !pl;

        if (res.noArgAct === "reload") {
            if (pl && !pl.isOP()) return out.error("仅管理员可执行配置重载");
            if (loadConfig(true)) return out.success(PREFIX + "配置重载成功！");
            return out.error("配置重载失败，请检查控制台日志与 config.json 语法");
        }
        if (res.noArgAct === "backup") {
            if (pl && !pl.isOP()) return out.error("仅管理员可执行全量备份");
            const r = BackupService.createBackup("manual", pl ? pl.xuid : "CONSOLE", pl ? pl.realName : "CONSOLE");
            if (!r.ok) return out.error(r.error);
            return out.success(PREFIX + "全量备份成功: " + r.fileName + " (领地 " + r.landCount + " 块, 偏好 " + r.prefCount + ", 通知 " + r.noticeCount + ")");
        }
        if (res.noArgAct === "import") {
            if (pl && !pl.isOP()) return out.error("仅管理员可执行迁移导入");
            if (!isConsole && !pl.isSimulatedPlayer()) {
                openAdminImportMenu(pl);
                return;
            }
            const files = MigrationService.listImportFiles();
            if (files.length === 0) return out.success(PREFIX + "plugins/ULand/import/ 目录下暂无 .json 导入文件");
            return out.success(PREFIX + "检测到待导入文件 (" + files.length + "): " + files.map((f) => f.fileName).join(", "));
        }
        if (res.noArgAct === "list") {
            if (isConsole || pl.isOP()) {
                return out.success(PREFIX + "当前全服共有 " + landsById.size + " 块领地");
            }
            const owned = landsByOwner.get(pl.xuid);
            if (!owned || owned.size === 0) return out.success(PREFIX + "你当前没有任何领地");
            const names = [];
            owned.forEach((id) => {
                const l = landsById.get(id);
                names.push(l.name + "(" + l.id + ")");
            });
            return out.success(PREFIX + "我的领地: " + names.join(", "));
        }

        if (res.targetAct === "importfile" || res.targetAct === "restore") {
            if (pl && !pl.isOP()) return out.error("仅管理员可执行迁移导入或热恢复");
            const fileArg = (res.targetText || "").trim();
            const xuid = pl ? pl.xuid : "CONSOLE";
            const name = pl ? pl.realName : "CONSOLE";
            if (res.targetAct === "importfile") {
                const r = MigrationService.executeImport(fileArg, "merge", true, xuid, name);
                if (!r.ok) return out.error(r.error);
                return out.success(PREFIX + `导入完成：主领地 ${r.importedMain} 块，子领地 ${r.importedSub} 块，跳过冲突 ${r.skippedConflict}（已预存 ${r.preBackupFile}）`);
            }
            const r = BackupService.restoreBackup(fileArg, false, xuid, name);
            if (!r.ok) return out.error(r.error);
            return out.success(PREFIX + `热恢复完成：领地 ${r.restoredLands} 块，偏好 ${r.restoredPrefs}，通知 ${r.restoredNotices}（已预存 ${r.preBackupFile}）`);
        }

        if (isConsole || pl.isSimulatedPlayer()) {
            return out.error("控制台仅支持 /land reload、/land list、/land backup、/land import、/land importfile <文件名> 与 /land restore <备份文件名>");
        }

        if (!res.noArgAct && !res.modeAct && !res.buyAct && !res.claimAct && !res.targetAct && !res.tpAct) {
            const st = getSelectState(pl.xuid);
            if (st.active) openWizardStepMenu(pl);
            else openMainMenu(pl);
            return;
        }

        if (res.noArgAct) {
            switch (res.noArgAct) {
                case "pos1":
                    setPosPoint(pl, 1, pl.blockPos, false);
                    return;
                case "pos2":
                    setPosPoint(pl, 2, pl.blockPos, false);
                    return;
                case "cancel":
                    exitWizardMode(pl, false);
                    return;
                case "info": {
                    const land = getLandAtPos(pl.blockPos);
                    if (!land) return out.success(PREFIX + "当前位置属于荒野，未被领地保护");
                    pl.tell(formatLandSummary(land));
                    return;
                }
                case "border": {
                    const land = getLandAtPos(pl.blockPos);
                    if (!land) return out.error("当前位置不在任何领地内");
                    previewLandBounds(pl, land);
                    return out.success(PREFIX + "已为你展示领地 [" + land.name + "] 的边界粒子");
                }
                case "settp": {
                    const land = getLandAtPos(pl.blockPos);
                    if (!land) return out.error("你必须站在目标领地内");
                    if (!opBypassXuids.has(pl.xuid) && !isManagerRole(resolveRole(land, pl.xuid))) {
                        return out.error("仅领主或领地管理员可设置传送点");
                    }
                    land.meta.tp = { x: pl.feetPos.x, y: pl.feetPos.y, z: pl.feetPos.z, dimid: pl.blockPos.dimid };
                    saveLand(land);
                    emitLandLifecycleEvent("land_update", land, pl.xuid, pl.realName, { action: "set_tp" });
                    return out.success(PREFIX + "已将领地 [" + land.name + "] 传送点设为当前位置");
                }
                case "admin": {
                    if (!pl.isOP()) return out.error("仅 OP 可切换管理员绕过模式");
                    if (opBypassXuids.has(pl.xuid)) {
                        opBypassXuids.delete(pl.xuid);
                        return out.success(PREFIX + "§e已关闭管理员绕过模式，现在受常规领地保护约束");
                    }
                    opBypassXuids.add(pl.xuid);
                    return out.success(PREFIX + "§a已开启管理员绕过模式（可无视保护与免费建地）");
                }
                case "help": {
                    pl.tell(
                        PREFIX + "常用指令：\n" +
                        "§e/land §7- 打开菜单（圈地模式下直达当前步骤）\n" +
                        "§e/land mode [2d|3d] §7- 开启/切换选点模式\n" +
                        "§e/land pos1 / pos2 §7- 以脚下坐标设点\n" +
                        "§e/land claim <边长> [2d|3d] §7- 按边长脚下正方圈地\n" +
                        "§e/land buy [名称] §7- 直接购买当前选区\n" +
                        "§e/land info / border / cancel §7- 查脚下/看边界/退出圈地\n" +
                        "§e/land trust|untrust <玩家> §7- 快捷授权当前领地\n" +
                        "§e/land tp [领地名或ID] §7- 打开快捷传送菜单或直接传送至指定领地"
                    );
                    return;
                }
            }
        }

        if (res.modeAct) {
            const st = getSelectState(pl.xuid);
            if (res.modeVal) {
                st.mode = res.modeVal;
                st.active = true;
                return out.success(PREFIX + "已开启 §e" + st.mode.toUpperCase() + " §f圈地模式，走到起点输入 §b/land §f或手持 §b" + config.selection.toolItem + " §f左键点 Pos1");
            }
            if (st.active) {
                exitWizardMode(pl, false);
                return;
            }
            st.active = true;
            st.task = "create";
            st.targetLandId = null;
            return out.success(PREFIX + "已开启选点模式 (" + st.mode.toUpperCase() + ")，输入 §b/land §f打开向导");
        }

        if (res.buyAct) {
            const stBuy = getSelectState(pl.xuid);
            if (stBuy.task === "create_sub") {
                const sr = executeCreateSubLand(pl, res.landName || "");
                if (!sr.ok) return out.error(sr.error);
                return out.success(PREFIX + "§a成功创建子领地 §e" + sr.land.name + " §7(" + sr.land.id + ")" + (sr.fee > 0 ? ("§a，手续费 " + sr.fee + " " + sr.unitName) : ""));
            }
            const r = executeBuySelection(pl, res.landName || "", false);
            if (!r.ok) return out.error(r.error);
            return out.success(PREFIX + "§a成功购买领地 §e" + r.land.name + " §7(" + r.land.id + ")§a，花费 " + r.cost + " " + r.unitName);
        }

        if (res.claimAct) {
            const sideLen = res.sideLen;
            const mode = res.modeVal || "2d";
            if (sideLen < 4 || sideLen > 256) return out.error("边长需在 4~256 之间");
            const st = applySideLengthSelection(pl, sideLen, mode);
            showSelectionSummary(pl, st);
            openWizardStepMenu(pl);
            return;
        }

        if (res.tpAct) {
            const kw = (res.tpTarget || "").trim();
            if (!kw) {
                openTeleportMenu(pl);
                return;
            }
            const found = findTeleportTargetLand(pl, kw);
            if (found) {
                teleportToLand(pl, found);
                return;
            }
            const matched = collectTeleportCandidates(pl, { keyword: kw, dimFilter: -1, sortMode: 0 });
            if (matched.total > 0) {
                openTeleportMenu(pl, { keyword: kw, dimFilter: -1, sortMode: 0 });
                return;
            }
            return out.error("未找到你有权传送的领地: " + kw);
        }

        if (res.targetAct) {
            const targetText = (res.targetText || "").trim();
            const land = getLandAtPos(pl.blockPos);
            if (!land) return out.error("请先站入要管理的领地内");
            if (!opBypassXuids.has(pl.xuid) && !isManagerRole(resolveRole(land, pl.xuid))) {
                return out.error("仅领主或领地管理员可操作成员");
            }
            const info = resolveTargetPlayerInfo(targetText);
            if (!info) return out.error("未找到玩家记录: " + targetText);
            if (res.targetAct === "trust") {
                if (isLandTenant(land, info.xuid)) return out.error("对方是当前租客，无需信任");
                if (!land.isSystem && land.owner.xuid === info.xuid) return out.error("对方是领主，无需信任");
                if (land.admins.indexOf(info.xuid) !== -1) return out.error("对方已是领地管理员，无需重复添加");
                delete land.bans[info.xuid];
                land.members[info.xuid] = { name: info.name, uuid: info.uuid || "", perms: {} };
                addSetEntry(landsByMember, info.xuid, land.id);
                saveLand(land);
                emitLandLifecycleEvent("land_member_change", land, pl.xuid, pl.realName, { action: "trust", targetXuid: info.xuid, targetName: info.name });
                return out.success(PREFIX + "已将 §e" + info.name + " §a加入领地 [" + land.name + "] 信任成员");
            }
            if (res.targetAct === "untrust") {
                if (isLandTenant(land, info.xuid)) return out.error("无法直接移除当前租客权限");
                if (land.admins.indexOf(info.xuid) !== -1) {
                    if (isLandRented(land)) {
                        if (!isLandTenant(land, pl.xuid) && !opBypassXuids.has(pl.xuid)) {
                            return out.error("仅租客或 OP 可移除该租地管理员");
                        }
                    } else if ((land.isSystem || land.owner.xuid !== pl.xuid) && !opBypassXuids.has(pl.xuid)) {
                        return out.error("仅领主可移除领地管理员");
                    }
                    land.admins.splice(land.admins.indexOf(info.xuid), 1);
                }
                delete land.members[info.xuid];
                removeSetEntry(landsByMember, info.xuid, land.id);
                saveLand(land);
                emitLandLifecycleEvent("land_member_change", land, pl.xuid, pl.realName, { action: "untrust", targetXuid: info.xuid, targetName: info.name });
                return out.success(PREFIX + "已移除 §e" + info.name + " §f在 [" + land.name + "] 的成员资格");
            }
        }
    });

    cmd.setup();
});

function findTeleportTargetLand(pl, keyword) {
    const lower = keyword.toLowerCase();
    let found = null;
    landsById.forEach((land) => {
        if (land.name.toLowerCase() !== lower && land.id.toLowerCase() !== lower) return;
        if (hasLandPerm(land, pl.xuid, "teleport") && (land.meta.isPublic || resolveRole(land, pl.xuid) !== "visitor" || opBypassXuids.has(pl.xuid))) {
            found = land;
        }
    });
    return found;
}

function teleportToLand(pl, land) {
    if (!hasLandPerm(land, pl.xuid, "teleport")) {
        pl.tell(PREFIX + "§c你无权传送至领地 [" + land.name + "]");
        return;
    }
    const tp = land.meta.tp;
    pl.teleport(tp.x, tp.y, tp.z, tp.dimid);
    pl.tell(PREFIX + "§a已传送至领地 §e" + land.name);
}

function formatLandSummary(land) {
    const b = land.bounds;
    const ownerName = land.isSystem ? "系统领地" : land.owner.name;
    const rangeStr = land.mode === "3d"
        ? `(${b.minX},${b.minY},${b.minZ}) ~ (${b.maxX},${b.maxY},${b.maxZ})`
        : `(${b.minX},${b.minZ}) ~ (${b.maxX},${b.maxZ}) [通天彻地]`;
    const parentTag = land.parentId !== null
        ? ("\n§7所属父领地: §d" + ((landsById.get(land.parentId) && landsById.get(land.parentId).name) || land.parentId))
        : "";
    const statusTags = [];
    if (isLandFrozen(land)) statusTags.push("§c[欠费冻结]");
    if (land.market.status === "for_sale") statusTags.push("§6[出售中: " + land.market.price + "]");
    if (land.market.status === "for_rent") statusTags.push("§a[招租中: " + land.market.price + "/期]");
    if (isLandRented(land)) statusTags.push("§b[已租: " + land.market.tenant.name + " | 余 " + formatRemainTime(land.market.rentExpireAt) + "]");
    const statusLine = statusTags.length > 0 ? ("\n§7状态: " + statusTags.join(" ")) : "";
    return PREFIX + `§e${land.name} §7[${land.id}]` + (land.parentId !== null ? " §d[子领地]" : "") + "\n" +
        `§7模式: §b${land.mode.toUpperCase()} §7| 维度: §b${getDimName(land.dimid)} §7| 领主: §a${ownerName}\n` +
        `§7范围: §f${rangeStr} §7| 管理员: §f${land.admins.length} §7| 成员: §f${Object.keys(land.members).length}` +
        parentTag + statusLine;
}

const UI_ICONS = {
    create: "textures/items/gold_hoe",
    myLands: "textures/items/map_filled",
    myRents: "textures/items/paper",
    foot: "textures/items/compass_item",
    trusted: "textures/items/totem",
    public: "textures/items/spyglass",
    market: "textures/items/emerald",
    pref: "textures/items/repeater",
    admin: "textures/items/minecart_command_block",
    back: "textures/ui/arrow_left",
    tp: "textures/items/ender_pearl",
    border: "textures/items/glowstone_dust",
    members: "textures/items/book_writable",
    bans: "textures/ui/cancel",
    perms: "textures/items/book_enchanted",
    env: "textures/items/diamond_chestplate",
    settings: "textures/items/name_tag",
    subland: "textures/items/map_empty",
    upkeep: "textures/items/gold_ingot",
    resize: "textures/items/shears",
    transfer: "textures/items/lead",
    delete: "textures/ui/cancel",
    search: "textures/ui/magnifyingGlass",
    preset: "textures/items/book_normal",
    lease: "textures/items/gold_nugget",
    reload: "textures/ui/refresh_light",
    inspect: "textures/items/clock_item"
};

function previewLandBounds(pl, land) {
    startPreviewBounds(pl, land.dimid, land.mode, land.bounds, land.parentId !== null ? config.selection.subParticleType : undefined);
}

function applyListQuerySort(list, filterState, getNameFn, getDimFn, getPriceFn) {
    const f = filterState;
    const kw = (f.keyword || "").trim().toLowerCase();
    const out = list.filter((item) => {
        if (f.dimFilter >= 0 && getDimFn(item) !== f.dimFilter) return false;
        if (kw) {
            const hay = (getNameFn(item) || "").toLowerCase();
            if (hay.indexOf(kw) === -1) return false;
        }
        return true;
    });
    if (getPriceFn && f.sortMode === 1) {
        out.sort((a, b) => getPriceFn(a) - getPriceFn(b));
    } else if (getPriceFn && f.sortMode === 2) {
        out.sort((a, b) => getPriceFn(b) - getPriceFn(a));
    }
    return out;
}

function openListFilterForm(pl, title, curFilter, withPriceSort, onApply) {
    const f = curFilter;
    const fm = mc.newCustomForm().setTitle(title + " - 搜索与筛选");
    fm.addInput("关键词搜索（领地名 / 领主名 / ID，留空不限）", "例如: 商业街", f.keyword || "");
    fm.addDropdown("维度筛选", ["全部维度", "主世界", "下界", "末地"], f.dimFilter >= 0 ? f.dimFilter + 1 : 0);
    if (withPriceSort) {
        fm.addDropdown("价格排序", ["默认顺序", "价格从低到高", "价格从高到低"], f.sortMode || 0);
    }
    pl.sendForm(fm, (p, data) => {
        if (!data) { onApply(f); return; }
        const nextFilter = {
            keyword: String(data[0] || "").trim(),
            dimFilter: Number(data[1]) > 0 ? Number(data[1]) - 1 : -1,
            sortMode: withPriceSort ? Number(data[2] || 0) : 0
        };
        onApply(nextFilter);
    });
}

function openMainMenu(pl) {
    const mainOwnedCount = getPlayerMainLandCount(pl.xuid);
    const owned = landsByOwner.get(pl.xuid);
    const allOwnedCount = owned ? owned.size : 0;
    const rentedCount = getPlayerRentCount(pl.xuid);
    const trusted = landsByMember.get(pl.xuid);
    const trustedCount = trusted ? trusted.size : 0;
    const bypass = opBypassXuids.has(pl.xuid);

    const fm = mc.newSimpleForm()
        .setTitle("ULand 领地中心")
        .setContent(
            "§7当前维度: §b" + getDimName(pl.blockPos.dimid) +
            "\n§7我的主领地: §a" + mainOwnedCount + " §7/ " + config.limits.maxLandsPerPlayer +
            "  |  在租子领地: §b" + rentedCount + " §7/ " + config.limits.maxRentsPerPlayer +
            "  |  受信任: §e" + trustedCount +
            (pl.isOP() ? ("\n§7管理员绕过: " + (bypass ? "§a已开启" : "§7未开启")) : "")
        );

    const actions = [];
    fm.addHeader("核心领地服务");
    fm.addButton("开始圈地", UI_ICONS.create);
    actions.push((p) => openStartCreateMenu(p));

    fm.addButton("我的领地 (" + allOwnedCount + ")", UI_ICONS.myLands);
    actions.push((p) => openMyLandsMenu(p));

    fm.addButton("我的租约 (" + rentedCount + ")", UI_ICONS.myRents);
    actions.push((p) => openMyRentsMenu(p));

    fm.addButton("脚下领地查询与边界", UI_ICONS.foot);
    actions.push((p) => openFootLandMenu(p));

    fm.addDivider();
    fm.addHeader("社交与交易市场");
    fm.addButton("我被信任的领地 (" + trustedCount + ")", UI_ICONS.trusted);
    actions.push((p) => openTrustedLandsMenu(p));

    fm.addButton("公开参观领地", UI_ICONS.public);
    actions.push((p) => openPublicLandsMenu(p));

    fm.addButton("领地交易与租赁市场", UI_ICONS.market);
    actions.push((p) => openMarketHubMenu(p));

    fm.addButton("快捷传送", UI_ICONS.tp);
    actions.push((p) => openTeleportMenu(p));

    fm.addDivider();
    fm.addButton("个人偏好设置", UI_ICONS.pref);
    actions.push((p) => openPrefMenu(p));

    if (pl.isOP()) {
        fm.addButton("§4管理员面板", UI_ICONS.admin);
        actions.push((p) => openAdminMenu(p));
    }

    pl.sendForm(fm, (p, id) => {
        if (id === null || id === undefined) return;
        actions[id](p);
    });
}

function beginCreateWizard(pl, mode) {
    const st = getSelectState(pl.xuid);
    st.active = true;
    st.task = "create";
    st.targetLandId = null;
    st.parentLandId = null;
    st.mode = mode;
    st.pos1 = null;
    st.pos2 = null;
    stopPreview(pl.xuid);
    pl.tell(PREFIX + "§a已进入 §e" + mode.toUpperCase() + " §a圈地模式！");
    pl.tell(PREFIX + "§e【第 1/3 步】§f请走到起点位置后输入 §b/land §f设置起点（或手持 §b" + config.selection.toolItem + " §f左键点击方块）");
}

function beginCreateSubLandWizard(pl, parentLand, mode) {
    if (!config.limits.allowSubLands) {
        pl.tell(PREFIX + "§c当前服务器未开启子领地划区功能");
        return;
    }
    if (!hasGuiOwnerAccess(pl, parentLand)) {
        pl.tell(PREFIX + "§c仅父领地领主（或 OP）可划分子领地");
        return;
    }
    if (parentLand.parentId !== null) {
        pl.tell(PREFIX + "§c子领地内部不能再划分子领地");
        return;
    }
    if (parentLand.mode === "3d" && mode === "2d") {
        pl.tell(PREFIX + "§c3D 父领地内部只能划分 3D 子领地");
        return;
    }
    if (getSubLandsOf(parentLand.id).length >= config.limits.maxSubLandsPerLand) {
        pl.tell(PREFIX + "§c该父领地子领地数量已达上限 (" + config.limits.maxSubLandsPerLand + ")");
        return;
    }
    const st = getSelectState(pl.xuid);
    st.active = true;
    st.task = "create_sub";
    st.parentLandId = parentLand.id;
    st.targetLandId = null;
    st.mode = mode;
    st.pos1 = null;
    st.pos2 = null;
    startPreviewBounds(pl, parentLand.dimid, parentLand.mode, parentLand.bounds);
    pl.tell(PREFIX + "§a已进入父领地 §e[" + parentLand.name + "] §a的 §e" + mode.toUpperCase() + " 子领地§a划区模式（父边界已点亮）！");
    pl.tell(PREFIX + "§e【第 1/3 步】§f请走到子领地起点后输入 §b/land §f设置起点（或手持 §b" + config.selection.toolItem + " §f左键点击方块）");
}

function startResizeWizard(pl, landId) {
    const land = landsById.get(landId);
    if (!land) return;
    if (isLandRented(land)) {
        pl.tell(PREFIX + "§c该子领地处于租约期内，无法重新圈地");
        return;
    }
    const st = getSelectState(pl.xuid);
    st.active = true;
    st.task = "resize";
    st.targetLandId = land.id;
    st.parentLandId = land.parentId;
    st.mode = land.mode;
    st.pos1 = null;
    st.pos2 = null;
    startPreviewBounds(pl, land.dimid, land.mode, land.bounds);
    pl.tell(PREFIX + "§a已进入领地 §e[" + land.name + "] §a的重新圈地模式（原边界粒子已点亮）！");
    pl.tell(PREFIX + "§e【第 1/3 步】§f请走到新的起点位置后输入 §b/land §f设置起点（或手持 §b" + config.selection.toolItem + " §f左键点击方块）");
}

function openStartCreateMenu(pl) {
    const fm = mc.newSimpleForm()
        .setTitle("选择圈地方式")
        .setContent("§7请选择领地形态：\n§f• 2D 通天彻地：锁定水平区域，全高度保护\n§f• 3D 立体空间：锁定长宽高，支持上下多层叠加\n§f• 一键正方形/正方体：按边长立即在脚下圈地");

    const actions = [];
    fm.addButton("2D 通天彻地圈地（对角选点）", UI_ICONS.myLands);
    actions.push((p) => beginCreateWizard(p, "2d"));

    fm.addButton("3D 立体空间圈地（对角选点）", UI_ICONS.subland);
    actions.push((p) => beginCreateWizard(p, "3d"));

    fm.addButton("脚下正方形/正方体一键圈地（按边长）", UI_ICONS.create);
    actions.push((p) => openQuickClaimForm(p));

    fm.addDivider();
    fm.addButton("返回主菜单", UI_ICONS.back);
    actions.push((p) => openMainMenu(p));

    pl.sendForm(fm, (p, id) => {
        if (id === null || id === undefined) return;
        actions[id](p);
    });
}

function openQuickClaimForm(pl) {
    const fm = mc.newCustomForm().setTitle("一键脚下圈地（按边长）");
    fm.addLabel("以当前脚下位置为中心，创建一个指定边长的正方形（2D）或正方体（3D）选区。");
    fm.addDropdown("领地形态", ["2D 通天彻地", "3D 立体空间"], 0);
    fm.addSlider("正方形/正方体边长（格）", 4, 128, 1, 11);

    pl.sendForm(fm, (p, data) => {
        if (!data) { openStartCreateMenu(p); return; }
        const mode = data[1] === 1 ? "3d" : "2d";
        const sideLen = Math.floor(data[2]);
        const st = applySideLengthSelection(p, sideLen, mode);
        showSelectionSummary(p, st);
        openWizardStepMenu(p);
    });
}

function openWizardStepMenu(pl) {
    const st = getSelectState(pl.xuid);
    if (!st.active) {
        openMainMenu(pl);
        return;
    }

    let targetLand = null;
    let parentContextLand = null;
    if (st.task === "resize") {
        targetLand = landsById.get(st.targetLandId);
        if (!targetLand) {
            exitWizardMode(pl, true);
            pl.tell(PREFIX + "§c原领地已不存在，已退出重新圈地模式");
            openMainMenu(pl);
            return;
        }
        if (!hasGuiOwnerAccess(pl, targetLand)) {
            exitWizardMode(pl, true);
            pl.tell(PREFIX + "§c你已失去调整该领地范围的权限");
            openMainMenu(pl);
            return;
        }
    } else if (st.task === "create_sub") {
        parentContextLand = landsById.get(st.parentLandId);
        if (!parentContextLand) {
            exitWizardMode(pl, true);
            pl.tell(PREFIX + "§c所属父领地已不存在，已退出子领地划区模式");
            openMainMenu(pl);
            return;
        }
        if (!hasGuiOwnerAccess(pl, parentContextLand)) {
            exitWizardMode(pl, true);
            pl.tell(PREFIX + "§c你已失去该父领地的子领地划区权限");
            openMainMenu(pl);
            return;
        }
    }

    const titlePrefix = st.task === "resize" ? "重新圈地" : (st.task === "create_sub" ? "划分子领地" : "圈地模式");
    const bp = pl.blockPos;
    let origInfo = "";
    if (targetLand) {
        origInfo = "\n§7调整领地: §e" + targetLand.name + " §7原范围: (" + targetLand.bounds.minX + "," + targetLand.bounds.minZ + ")~(" + targetLand.bounds.maxX + "," + targetLand.bounds.maxZ + ")";
    } else if (parentContextLand) {
        origInfo = "\n§7所属父领地: §d" + parentContextLand.name + " §7(" + parentContextLand.bounds.minX + "," + parentContextLand.bounds.minZ + ")~(" + parentContextLand.bounds.maxX + "," + parentContextLand.bounds.maxZ + ")";
    }

    if (!st.pos1) {
        const fm = mc.newSimpleForm()
            .setTitle(`${titlePrefix} [${st.mode.toUpperCase()}] - 第 1/3 步`)
            .setContent(
                "§e当前步骤：第 1/3 步 - 设置起点 (Pos1)" + origInfo +
                `\n§7当前脚下坐标: §b(${bp.x}, ${bp.y}, ${bp.z}) §7[${getDimName(bp.dimid)}]` +
                "\n\n§7点击「以当前坐标设置起点」后菜单会自动关闭，方便你直接走向终点。"
            );
        const actions = [];
        fm.addButton("以当前坐标设置起点 (Pos1)");
        actions.push((p) => setPosPoint(p, 1, p.blockPos, false));
        fm.addButton("退出圈地模式");
        actions.push((p) => exitWizardMode(p, false));
        fm.addButton("关闭菜单");
        actions.push(() => {});

        pl.sendForm(fm, (p, id) => {
            if (id === null || id === undefined) return;
            actions[id](p);
        });
        return;
    }

    if (!st.pos2) {
        let previewText = "";
        if (bp.dimid !== st.pos1.dimid) {
            previewText = "\n§c提示：当前所在维度与起点 Pos1 不同，请回到 " + getDimName(st.pos1.dimid);
        } else {
            const pBounds = calcWizardBoundsFromPoints(st.mode, st.pos1, bp);
            const ev = evaluateWizardBounds(pl, st, bp.dimid, pBounds);
            if (!ev.ok) {
                previewText = "\n§e若以当前脚下为终点：§c" + ev.error;
            } else {
                const m = ev.metrics;
                const sizeText = st.mode === "3d"
                    ? `${m.dx}x${m.dy}x${m.dz} (体积 ${m.volume})`
                    : `${m.dx}x${m.dz} (面积 ${m.area})`;
                previewText = `\n§a若以当前脚下为终点：\n§7• 尺寸: §f${sizeText}\n§7• 费用结算: §e${ev.feeText}`;
            }
        }

        const fm = mc.newSimpleForm()
            .setTitle(`${titlePrefix} [${st.mode.toUpperCase()}] - 第 2/3 步`)
            .setContent(
                "§e当前步骤：第 2/3 步 - 设置终点 (Pos2)" + origInfo +
                `\n§7已设起点 Pos1: §a(${st.pos1.x}, ${st.pos1.y}, ${st.pos1.z}, ${getDimName(st.pos1.dimid)})` +
                `\n§7当前脚下坐标: §b(${bp.x}, ${bp.y}, ${bp.z}, ${getDimName(bp.dimid)})` +
                previewText
            );
        const actions = [];
        fm.addButton("以当前坐标设置终点 (Pos2)");
        actions.push((p) => setPosPoint(p, 2, p.blockPos, true));
        fm.addButton("退出圈地模式");
        actions.push((p) => exitWizardMode(p, false));
        fm.addButton("关闭菜单");
        actions.push(() => {});

        pl.sendForm(fm, (p, id) => {
            if (id === null || id === undefined) return;
            actions[id](p);
        });
        return;
    }

    const sel = getSelectedBounds(st);
    if (!sel) {
        st.pos2 = null;
        openWizardStepMenu(pl);
        return;
    }
    const ev = evaluateWizardBounds(pl, st, sel.dimid, sel.bounds);
    const m = ev.ok ? ev.metrics : PricingEngine.calcBoundsMetrics(sel.mode, sel.bounds);
    const sizeText = sel.mode === "3d"
        ? `${m.dx}x${m.dy}x${m.dz} (体积 ${m.volume})`
        : `${m.dx}x${m.dz} (面积 ${m.area})`;
    const rangeText = sel.mode === "3d"
        ? `(${sel.bounds.minX},${sel.bounds.minY},${sel.bounds.minZ}) ~ (${sel.bounds.maxX},${sel.bounds.maxY},${sel.bounds.maxZ})`
        : `(${sel.bounds.minX},${sel.bounds.minZ}) ~ (${sel.bounds.maxX},${sel.bounds.maxZ})`;

    const fm = mc.newSimpleForm()
        .setTitle(`${titlePrefix} [${st.mode.toUpperCase()}] - 第 3/3 步`)
        .setContent(
            "§e当前步骤：第 3/3 步 - 确认提交" + origInfo +
            `\n§7选定范围: §f${rangeText} §7[${getDimName(sel.dimid)}]` +
            `\n§7领地尺寸: §f${sizeText}` +
            (ev.ok ? `\n§7费用结算: §e${ev.feeText}` : `\n§c校验未通过: ${ev.error}`) +
            (ev.ok
                ? "\n\n§7提示：点击「关闭菜单」可先围绕查看边界粒子，再输入 /land 回到本页确认。"
                : "\n\n§7提示：当前选区未通过校验，请点击「重新选点」回到第 1 步。")
        );

    const actions = [];
    if (!ev.ok) {
        fm.addButton("重新选点（返回第 1/3 步）");
        actions.push((p) => {
            const curSt = getSelectState(p.xuid);
            curSt.pos1 = null;
            curSt.pos2 = null;
            p.tell(PREFIX + "已重置选点，§e【第 1/3 步】§f请走到起点位置输入 §b/land §f设置起点（或手持工具左键点方块）");
        });
    } else {
        const confirmBtnText = st.task === "resize"
            ? "§a确认调整领地范围"
            : (st.task === "create_sub" ? "§a确认创建子领地" : "§a确认购买并创建领地");
        fm.addButton(confirmBtnText);
        actions.push((p) => {
            const curSt = getSelectState(p.xuid);
            const curSel = getSelectedBounds(curSt);
            if (!curSel) {
                p.tell(PREFIX + "§c选点状态已失效，请重新选点");
                return;
            }
            if (curSt.task === "resize") {
                const latestLand = landsById.get(curSt.targetLandId);
                if (!latestLand) {
                    exitWizardMode(p, true);
                    p.tell(PREFIX + "§c原领地已不存在");
                    return;
                }
                if (!hasGuiOwnerAccess(p, latestLand)) {
                    exitWizardMode(p, true);
                    p.tell(PREFIX + "§c你已失去调整该领地范围的权限");
                    return;
                }
                const res = executeResizeLand(p, latestLand, curSel.bounds);
                if (!res.ok) {
                    p.tell(PREFIX + "§c调整失败：" + res.error);
                    openWizardStepMenu(p);
                    return;
                }
                exitWizardMode(p, true);
                startPreviewBounds(p, latestLand.dimid, latestLand.mode, latestLand.bounds);
                const q = res.quote;
                const settleMsg = res.isAdminFree || q.delta === 0
                    ? ""
                    : (q.isRefund ? `，退还 ${q.delta} ${q.unitName}` : `，补交 ${q.delta} ${q.unitName}`);
                p.tell(PREFIX + "§a领地 [" + latestLand.name + "] 范围已更新" + settleMsg + "！");
                openLandManageMenu(p, latestLand.id);
            } else if (curSt.task === "create_sub") {
                openCreateSubLandConfirmForm(p);
            } else {
                openBuyConfirmForm(p, false);
            }
        });
    }

    fm.addButton("退出圈地模式");
    actions.push((p) => exitWizardMode(p, false));

    fm.addButton("关闭菜单");
    actions.push(() => {});

    pl.sendForm(fm, (p, id) => {
        if (id === null || id === undefined) return;
        actions[id](p);
    });
}

function openBuyConfirmForm(pl, asSystem, defaultName) {
    const st = getSelectState(pl.xuid);
    const sel = getSelectedBounds(st);
    if (!sel) {
        pl.tell(PREFIX + "§c请先设置同一维度的 Pos1 与 Pos2");
        if (asSystem) openAdminMenu(pl);
        else openStartCreateMenu(pl);
        return;
    }
    const q = PricingEngine.quoteCreate(pl.xuid, sel.mode, sel.dimid, sel.bounds, asSystem);
    if (!q.ok) {
        pl.tell(PREFIX + "§c" + q.error);
        if (asSystem) openAdminMenu(pl);
        else if (st.active) openWizardStepMenu(pl);
        return;
    }
    const overlap = findOverlap(sel.dimid, sel.mode, sel.bounds, null);
    if (overlap) {
        pl.tell(PREFIX + "§c选区与领地 [" + overlap.name + "] 冲突，无法购买");
        if (asSystem) openAdminMenu(pl);
        else if (st.active) openWizardStepMenu(pl);
        return;
    }

    const isFree = asSystem || (opBypassXuids.has(pl.xuid) && config.limits.opFreeBuy);
    const costText = isFree ? "0 (免扣费)" : (q.cost + " " + q.unitName);

    const fm = mc.newCustomForm().setTitle(asSystem ? "创建系统领地" : "确认购买领地");
    fm.addLabel(
        "维度: " + getDimName(sel.dimid) + " | 模式: " + sel.mode.toUpperCase() +
        "\n尺寸: " + q.dx + "x" + (sel.mode === "3d" ? (q.dy + "x") : "") + q.dz +
        "\n应付费用: §e" + costText
    );
    fm.addInput("输入领地名称（可留空）", "例如：我的庄园", defaultName || "");

    pl.sendForm(fm, (p, data) => {
        if (!data) {
            if (asSystem) openAdminMenu(p);
            else if (getSelectState(p.xuid).active) openWizardStepMenu(p);
            return;
        }
        const res = executeBuySelection(p, data[1], asSystem);
        if (!res.ok) {
            p.tell(PREFIX + "§c创建失败：" + res.error);
            return;
        }
        p.tell(PREFIX + "§a领地创建成功：" + res.land.name + " [" + res.land.id + "]");
        openLandManageMenu(p, res.land.id);
    });
}

function openCreateSubLandConfirmForm(pl) {
    const st = getSelectState(pl.xuid);
    const sel = getSelectedBounds(st);
    if (!sel || st.task !== "create_sub") {
        pl.tell(PREFIX + "§c请先完成子领地 Pos1 与 Pos2 选点");
        openMainMenu(pl);
        return;
    }
    const ev = evaluateWizardBounds(pl, st, sel.dimid, sel.bounds);
    if (!ev.ok) {
        pl.tell(PREFIX + "§c" + ev.error);
        if (st.active) openWizardStepMenu(pl);
        return;
    }

    const m = ev.metrics;
    const fm = mc.newCustomForm().setTitle("确认创建子领地");
    fm.addLabel(
        "所属父领地: " + ev.parentLand.name + " | 模式: " + sel.mode.toUpperCase() +
        "\n尺寸: " + m.dx + "x" + (sel.mode === "3d" ? (m.dy + "x") : "") + m.dz +
        "\n创建费用: §e" + ev.feeText
    );
    fm.addInput("输入子领地名称（可留空）", "例如：1号商铺", "");

    pl.sendForm(fm, (p, data) => {
        if (!data) {
            if (getSelectState(p.xuid).active) openWizardStepMenu(p);
            return;
        }
        const res = executeCreateSubLand(p, data[1]);
        if (!res.ok) {
            p.tell(PREFIX + "§c创建子领地失败：" + res.error);
            return;
        }
        p.tell(PREFIX + "§a子领地创建成功：" + res.land.name + " [" + res.land.id + "]");
        openLandManageMenu(p, res.land.id);
    });
}

function openMyLandsMenu(pl) {
    const owned = landsByOwner.get(pl.xuid);
    const list = [];
    if (owned) {
        owned.forEach((id) => list.push(landsById.get(id)));
    }
    const fm = mc.newSimpleForm().setTitle("我的领地")
        .setContent(list.length === 0 ? "§7你还没有任何领地，快去创建一块吧！" : "§7点击领地进入管理面板：");
    for (let i = 0; i < list.length; i++) {
        const l = list[i];
        const kindTag = l.parentId !== null ? "子" : l.mode.toUpperCase();
        fm.addButton(`${l.name} [${kindTag}]\n${getDimName(l.dimid)} (${l.bounds.minX}, ${l.bounds.minZ})`, l.parentId !== null ? UI_ICONS.subland : UI_ICONS.myLands);
    }
    fm.addDivider();
    fm.addButton("返回主菜单", UI_ICONS.back);

    pl.sendForm(fm, (p, id) => {
        if (id === null || id === undefined) return;
        if (id >= list.length) { openMainMenu(p); return; }
        openLandManageMenu(p, list[id].id);
    });
}

function openFootLandMenu(pl) {
    const land = getLandAtPos(pl.blockPos);
    if (!land) {
        pl.tell(PREFIX + "当前脚下为荒野，未被任何领地保护");
        openMainMenu(pl);
        return;
    }
    const role = resolveRole(land, pl.xuid);
    const fm = mc.newSimpleForm().setTitle("脚下领地: " + land.name).setContent(formatLandSummary(land));
    const actions = [];
    fm.addButton("显示边界粒子", UI_ICONS.border);
    actions.push((p) => {
        previewLandBounds(p, land);
        p.tell(PREFIX + "已点亮领地边界");
    });
    if (isManagerRole(role) || pl.isOP() || opBypassXuids.has(pl.xuid)) {
        fm.addButton("进入领地管理面板", UI_ICONS.settings);
        actions.push((p) => openLandManageMenu(p, land.id));
    }
    fm.addDivider();
    fm.addButton("返回主菜单", UI_ICONS.back);
    actions.push((p) => openMainMenu(p));

    pl.sendForm(fm, (p, id) => {
        if (id === null || id === undefined) return;
        actions[id](p);
    });
}

function openTrustedLandsMenu(pl) {
    const set = landsByMember.get(pl.xuid);
    const list = [];
    if (set) {
        set.forEach((id) => list.push(landsById.get(id)));
    }
    const fm = mc.newSimpleForm().setTitle("我被信任的领地")
        .setContent(list.length === 0 ? "§7暂无其他玩家对你授予领地信任" : "§7点击可快速传送至对应领地：");
    for (let i = 0; i < list.length; i++) {
        const l = list[i];
        const tag = l.admins.indexOf(pl.xuid) !== -1 ? "管理员" : "成员";
        fm.addButton(`${l.name} [${tag}]\n领主: ${l.owner.name} | ${getDimName(l.dimid)}`, UI_ICONS.trusted);
    }
    fm.addDivider();
    fm.addButton("返回主菜单", UI_ICONS.back);
    pl.sendForm(fm, (p, id) => {
        if (id === null || id === undefined) return;
        if (id >= list.length) { openMainMenu(p); return; }
        teleportToLand(p, list[id]);
    });
}

function openPublicLandsMenu(pl, filterState) {
    const f = filterState || { keyword: "", dimFilter: -1, sortMode: 0 };
    const allList = [];
    landsById.forEach((l) => {
        if (l.meta.isPublic) allList.push(l);
    });
    const list = applyListQuerySort(
        allList,
        f,
        (l) => `${l.name} ${l.id} ${l.isSystem ? "系统" : l.owner.name}`,
        (l) => l.dimid,
        null
    );
    const filterTip = f.keyword || f.dimFilter >= 0
        ? `\n§7当前筛选: 关键词="${f.keyword || "无"}" | 维度=${f.dimFilter >= 0 ? getDimName(f.dimFilter) : "全部"}`
        : "";
    const fm = mc.newSimpleForm().setTitle("公开参观领地 (" + list.length + "/" + allList.length + ")")
        .setContent((list.length === 0 ? "§7暂无符合条件的公开参观领地" : "§7点击可传送参观：") + filterTip);
    const actions = [];
    fm.addButton("§b搜索 / 按维度筛选", UI_ICONS.search);
    actions.push((p) => openListFilterForm(p, "公开参观领地", f, false, (nf) => openPublicLandsMenu(p, nf)));
    for (let i = 0; i < list.length; i++) {
        const l = list[i];
        const ownerTag = l.isSystem ? "系统" : l.owner.name;
        fm.addButton(`${l.name}\n领主: ${ownerTag} | ${getDimName(l.dimid)}`, UI_ICONS.public);
        actions.push((p) => teleportToLand(p, l));
    }
    fm.addDivider();
    fm.addButton("返回主菜单", UI_ICONS.back);
    actions.push((p) => openMainMenu(p));
    pl.sendForm(fm, (p, id) => {
        if (id === null || id === undefined) return;
        actions[id](p);
    });
}

function collectTeleportCandidates(pl, f) {
    const seen = new Set();
    const matchText = (l) => `${l.name} ${l.id} ${l.isSystem ? "系统" : l.owner.name}`;
    const pick = (rawList) => {
        const permitted = [];
        for (let i = 0; i < rawList.length; i++) {
            const l = rawList[i];
            if (!l || seen.has(l.id)) continue;
            if (!hasLandPerm(l, pl.xuid, "teleport")) continue;
            seen.add(l.id);
            permitted.push(l);
        }
        return applyListQuerySort(permitted, f, matchText, (l) => l.dimid, null);
    };

    const ownedRaw = [];
    const ownedSet = landsByOwner.get(pl.xuid);
    if (ownedSet) ownedSet.forEach((id) => ownedRaw.push(landsById.get(id)));
    const owned = pick(ownedRaw);

    const rentedRaw = [];
    const rentedSet = landsByTenant.get(pl.xuid);
    if (rentedSet) rentedSet.forEach((id) => rentedRaw.push(landsById.get(id)));
    const rented = pick(rentedRaw);

    const trustedRaw = [];
    const trustedSet = landsByMember.get(pl.xuid);
    if (trustedSet) trustedSet.forEach((id) => trustedRaw.push(landsById.get(id)));
    const trusted = pick(trustedRaw);

    const publicRaw = [];
    landsById.forEach((l) => {
        if (l.meta.isPublic) publicRaw.push(l);
    });
    const publicLands = pick(publicRaw);

    let adminOther = [];
    if (opBypassXuids.has(pl.xuid) && (f.keyword || "").trim().length > 0) {
        const restRaw = [];
        landsById.forEach((l) => {
            if (!seen.has(l.id)) restRaw.push(l);
        });
        adminOther = pick(restRaw);
    }

    return {
        owned: owned,
        rented: rented,
        trusted: trusted,
        publicLands: publicLands,
        adminOther: adminOther,
        total: owned.length + rented.length + trusted.length + publicLands.length + adminOther.length
    };
}

function openTeleportMenu(pl, filterState) {
    const f = filterState || { keyword: "", dimFilter: -1, sortMode: 0 };
    const res = collectTeleportCandidates(pl, f);
    const hasFilter = !!(f.keyword || f.dimFilter >= 0);
    const filterTip = hasFilter
        ? `\n§7当前筛选: 关键词="${f.keyword || "无"}" | 维度=${f.dimFilter >= 0 ? getDimName(f.dimFilter) : "全部"}`
        : "";
    const fm = mc.newSimpleForm()
        .setTitle("领地快捷传送 (" + res.total + ")")
        .setContent((res.total === 0 ? "§7当前没有可传送的目标领地" : "§7点击下方任意领地即可直接传送：") + filterTip);
    const actions = [];

    fm.addButton("§b搜索 / 按维度筛选", UI_ICONS.search);
    actions.push((p) => openListFilterForm(p, "领地快捷传送", f, false, (nf) => openTeleportMenu(p, nf)));

    if (hasFilter) {
        fm.addButton("清除筛选条件", UI_ICONS.reload);
        actions.push((p) => openTeleportMenu(p));
    }

    const groups = [
        { header: "我的领地", list: res.owned, getIcon: (l) => (l.parentId !== null ? UI_ICONS.subland : UI_ICONS.myLands), getSub: (l) => `${l.parentId !== null ? "子" : l.mode.toUpperCase()} | ${getDimName(l.dimid)}` },
        { header: "我承租的子领地", list: res.rented, getIcon: () => UI_ICONS.myRents, getSub: (l) => `租约 | ${getDimName(l.dimid)}` },
        { header: "我被信任的领地", list: res.trusted, getIcon: () => UI_ICONS.trusted, getSub: (l) => `领主: ${l.isSystem ? "系统" : l.owner.name} | ${getDimName(l.dimid)}` },
        { header: "公开参观领地", list: res.publicLands, getIcon: () => UI_ICONS.public, getSub: (l) => `领主: ${l.isSystem ? "系统" : l.owner.name} | ${getDimName(l.dimid)}` },
        { header: "管理员检索结果", list: res.adminOther, getIcon: () => UI_ICONS.tp, getSub: (l) => `${l.isSystem ? "系统" : l.owner.name} | ${getDimName(l.dimid)}` }
    ];

    for (let g = 0; g < groups.length; g++) {
        const grp = groups[g];
        if (grp.list.length === 0) continue;
        fm.addDivider();
        fm.addHeader(grp.header + " (" + grp.list.length + ")");
        for (let i = 0; i < grp.list.length; i++) {
            const l = grp.list[i];
            fm.addButton(`${l.name}\n§7${grp.getSub(l)}`, grp.getIcon(l));
            actions.push((p) => teleportToLand(p, l));
        }
    }

    fm.addDivider();
    fm.addButton("返回主菜单", UI_ICONS.back);
    actions.push((p) => openMainMenu(p));

    pl.sendForm(fm, (p, id) => {
        if (id === null || id === undefined) return;
        actions[id](p);
    });
}

function openPrefMenu(pl) {
    const pref = getPlayerPref(pl.xuid);
    const fm = mc.newCustomForm().setTitle("个人偏好设置");
    fm.addSwitch("显示进入/离开领地提示（物品栏上方）", !pref.hideMoveTip);
    fm.addSwitch("关闭领地操作与提示音效", !!pref.muteSound);
    pl.sendForm(fm, (p, data) => {
        if (!data) { openMainMenu(p); return; }
        pref.hideMoveTip = !data[0];
        pref.muteSound = !!data[1];
        savePlayerPref(p.xuid, pref);
        playPlayerSound(p, "success");
        p.tell(PREFIX + "偏好设置已保存");
        openMainMenu(p);
    });
}

function hasGuiAdminAccess(pl, land) {
    return pl.isOP() || opBypassXuids.has(pl.xuid) || isManagerRole(resolveRole(land, pl.xuid));
}

function hasGuiOwnerAccess(pl, land) {
    if (pl.isOP() || opBypassXuids.has(pl.xuid)) return true;
    if (!land.isSystem && land.owner.xuid === pl.xuid) return true;
    if (land.parentId !== null && !isSpecialSubLand(land)) {
        const parent = landsById.get(land.parentId);
        if (parent && !parent.isSystem && parent.owner.xuid === pl.xuid) return true;
    }
    return false;
}

function isLandlordViewer(pl, land) {
    return land.parentId !== null && isSubLandLandlord(pl.xuid, land);
}

function openMyRentsMenu(pl) {
    const rented = landsByTenant.get(pl.xuid);
    const list = [];
    if (rented) {
        rented.forEach((id) => list.push(landsById.get(id)));
    }
    const fm = mc.newSimpleForm().setTitle("我的租约 (" + list.length + ")")
        .setContent(list.length === 0 ? "§7你当前尚未承租任何子领地，可前往「领地交易与租赁市场」挑选！" : "§7点击租约进入管理与续租面板：");
    for (let i = 0; i < list.length; i++) {
        const l = list[i];
        const frozenTag = isLandFrozen(l) ? " §c[冻结]" : "";
        fm.addButton(`${l.name} [${l.mode.toUpperCase()}]${frozenTag}\n余 ${formatRemainTime(l.market.rentExpireAt)} | ${getDimName(l.dimid)}`, UI_ICONS.myRents);
    }
    fm.addDivider();
    fm.addButton("前往子领地租赁市场", UI_ICONS.market);
    fm.addButton("返回主菜单", UI_ICONS.back);

    pl.sendForm(fm, (p, id) => {
        if (id === null || id === undefined) return;
        if (id === list.length) { openRentMarketListMenu(p); return; }
        if (id > list.length) { openMainMenu(p); return; }
        openLandManageMenu(p, list[id].id);
    });
}

function openLandManageMenu(pl, landId) {
    const land = landsById.get(landId);
    if (!land) {
        pl.tell(PREFIX + "§c该领地已不存在");
        return;
    }
    if (!hasGuiAdminAccess(pl, land)) {
        if (isLandRented(land) && isLandlordViewer(pl, land)) {
            openLandlordLeaseViewMenu(pl, landId);
            return;
        }
        pl.tell(PREFIX + "§c你没有管理此领地的权限");
        return;
    }
    const isOwnerOrAdmin = hasGuiOwnerAccess(pl, land);
    const rented = isLandRented(land);

    const fm = mc.newSimpleForm().setTitle("管理领地: " + land.name).setContent(formatLandSummary(land));
    const actions = [];

    fm.addHeader("传送与范围");
    fm.addButton("传送至领地", UI_ICONS.tp);
    actions.push((p) => teleportToLand(p, land));

    fm.addButton("显示边界粒子", UI_ICONS.border);
    actions.push((p) => { previewLandBounds(p, land); p.tell(PREFIX + "已展示领地边界"); });

    fm.addDivider();
    fm.addHeader("权限与规则");
    fm.addButton("成员与管理员管理", UI_ICONS.members);
    actions.push((p) => openMembersMenu(p, land.id));

    fm.addButton("黑名单管理", UI_ICONS.bans);
    actions.push((p) => openBansMenu(p, land.id));

    fm.addButton("访客权限设置", UI_ICONS.perms);
    actions.push((p) => openVisitorPermsMenu(p, land.id));

    fm.addButton("环境防熊规则", UI_ICONS.env);
    actions.push((p) => openEnvFlagsForm(p, land.id));

    fm.addButton("基础信息与传送点设置", UI_ICONS.settings);
    actions.push((p) => openBasicSettingsForm(p, land.id));

    if (rented && (isLandTenant(land, pl.xuid) || pl.isOP() || opBypassXuids.has(pl.xuid))) {
        fm.addButton("§b租约管理（查看租期 / 续租 / 退租）", UI_ICONS.lease);
        actions.push((p) => openTenantLeaseMenu(p, land.id));
    }

    if (land.parentId === null) {
        fm.addDivider();
        fm.addHeader("子区、经济与高危操作");
        fm.addButton("子领地管理 (" + getSubLandsOf(land.id).length + ")", UI_ICONS.subland);
        actions.push((p) => openSubLandsMenu(p, land.id));
    } else {
        const parentLand = getSubLandParent(land);
        if (!rented && hasGuiAdminAccess(pl, parentLand)) {
            fm.addButton("返回父领地管理面板", UI_ICONS.subland);
            actions.push((p) => openLandManageMenu(p, parentLand.id));
        }
    }

    if (isOwnerOrAdmin) {
        if (land.parentId === null && config.market.enabled) {
            const mLabel = land.market.status === "for_sale"
                ? ("§6交易市场: 出售中 (" + land.market.price + ") - 点击管理")
                : "挂牌出售此领地";
            fm.addButton(mLabel, UI_ICONS.market);
            actions.push((p) => openLandMarketManageForm(p, land.id));
        }

        if (land.parentId === null && !land.isSystem && (land.billing.frozen || config.economy.billing.upkeepEnabled)) {
            fm.addButton(land.billing.frozen ? "§c§l补缴维护税并解冻领地" : "维护税状态与预缴", UI_ICONS.upkeep);
            actions.push((p) => openUpkeepManageMenu(p, land.id));
        }

        if (!rented) {
            fm.addButton("重新圈地（扩建 / 缩减范围）", UI_ICONS.resize);
            actions.push((p) => startResizeWizard(p, land.id));

            fm.addButton("转让领地所有权", UI_ICONS.transfer);
            actions.push((p) => openTransferForm(p, land.id, false));

            fm.addButton("§c放弃并删除领地", UI_ICONS.delete);
            actions.push((p) => {
                const pLand = land.parentId !== null ? landsById.get(land.parentId) : null;
                const isSelfOwner = !land.isSystem && (p.xuid === land.owner.xuid || (!isSpecialSubLand(land) && pLand && !pLand.isSystem && pLand.owner.xuid === p.xuid));
                confirmAbandonLand(p, land.id, land.isSystem || (p.isOP() && !isSelfOwner));
            });
        }
    }

    if (land.parentId !== null && !rented && config.market.rentEnabled && hasSubLandRentAccess(pl, land)) {
        const rLabel = land.market.status === "for_rent"
            ? ("§a招租中 (" + land.market.price + "/期) - 点击管理")
            : "挂牌出租此子领地";
        fm.addButton(rLabel, UI_ICONS.lease);
        actions.push((p) => openSubLandRentSetupMenu(p, land.id));
    }

    fm.addDivider();
    fm.addButton("返回", UI_ICONS.back);
    actions.push((p) => (isLandTenant(land, p.xuid) ? openMyRentsMenu(p) : openMyLandsMenu(p)));

    pl.sendForm(fm, (p, id) => {
        if (id === null || id === undefined) return;
        actions[id](p);
    });
}

function openSubLandsMenu(pl, parentLandId) {
    const parentLand = landsById.get(parentLandId);
    if (!parentLand) return;
    const subs = getSubLandsOf(parentLandId);
    const fm = mc.newSimpleForm()
        .setTitle("子领地管理: " + parentLand.name)
        .setContent(
            `§7父领地模式: §b${parentLand.mode.toUpperCase()} §7| 当前子领地: §e${subs.length} §7/ ${config.limits.maxSubLandsPerLand}` +
            "\n§7子领地免地皮费，支持独立访客权限、独立成员、独立防熊、过户及招租出租。"
        );
    const actions = [];

    if (hasGuiOwnerAccess(pl, parentLand)) {
        if (parentLand.mode === "2d") {
            fm.addButton("§a+ 划分 2D 子领地（3 步向导）", UI_ICONS.create);
            actions.push((p) => beginCreateSubLandWizard(p, parentLand, "2d"));
        }
        fm.addButton("§a+ 划分 3D 子领地（3 步向导）", UI_ICONS.subland);
        actions.push((p) => beginCreateSubLandWizard(p, parentLand, "3d"));
    }

    for (let i = 0; i < subs.length; i++) {
        const s = subs[i];
        const b = s.bounds;
        const rentTag = isLandRented(s)
            ? (" | §b已租:" + s.market.tenant.name)
            : (s.market.status === "for_rent" ? (" | §a招租:" + s.market.price + "/期") : "");
        fm.addButton(`${s.name} [${s.mode.toUpperCase()}]\n领主: ${s.isSystem ? "系统" : s.owner.name} (${b.minX},${b.minZ})${rentTag}`, UI_ICONS.subland);
        actions.push((p) => openLandManageMenu(p, s.id));
    }

    fm.addDivider();
    fm.addButton("返回父领地管理面板", UI_ICONS.back);
    actions.push((p) => openLandManageMenu(p, parentLandId));

    pl.sendForm(fm, (p, id) => {
        if (id === null || id === undefined) return;
        actions[id](p);
    });
}

function openLandMarketManageForm(pl, landId) {
    const land = landsById.get(landId);
    if (!land) return;
    if (land.parentId !== null) {
        pl.tell(PREFIX + "§c子领地不支持挂牌出售，请使用转让过户功能");
        openLandManageMenu(pl, landId);
        return;
    }
    if (!config.market.enabled) {
        pl.tell(PREFIX + "§c当前服务器未开启领地交易市场");
        openLandManageMenu(pl, landId);
        return;
    }
    const { cfg } = EconomyAdapter.resolveCurrency(config.economy.billing.marketCurrency);
    if (land.market.status === "for_sale") {
        const fm = mc.newSimpleForm()
            .setTitle("管理在售领地: " + land.name)
            .setContent(
                `§7当前状态: §6出售中\n§7标价: §e${land.market.price} ${cfg.unitName}` +
                `\n§7交易税率: §f${Math.round(config.market.saleTaxRate * 1000) / 10}%`
            );
        fm.addButton("修改出售价格");
        fm.addButton("§e下架停售");
        fm.addButton("返回");
        pl.sendForm(fm, (p, id) => {
            if (id === null || id === undefined) return;
            const latestLand = landsById.get(landId);
            if (!latestLand) return;
            if (id === 0) {
                openLandMarketPriceForm(p, landId);
            } else if (id === 1) {
                latestLand.market.status = "none";
                latestLand.market.price = 0;
                saveLand(latestLand);
                writeAuditLog(p.xuid, p.realName, "market_unlist", latestLand.id, "");
                emitLandLifecycleEvent("land_market_change", latestLand, p.xuid, p.realName, { action: "unlist_sale" });
                p.tell(PREFIX + "§e已将领地 [" + latestLand.name + "] 从交易市场下架");
                openLandManageMenu(p, landId);
            } else {
                openLandManageMenu(p, landId);
            }
        });
        return;
    }
    openLandMarketPriceForm(pl, landId);
}

function openLandMarketPriceForm(pl, landId) {
    const land = landsById.get(landId);
    if (!land) return;
    if (land.parentId !== null) {
        pl.tell(PREFIX + "§c子领地不支持挂牌出售，请使用转让过户功能");
        openLandManageMenu(pl, landId);
        return;
    }
    const { cfg } = EconomyAdapter.resolveCurrency(config.economy.billing.marketCurrency);
    const curPrice = land.market.price > 0 ? String(land.market.price) : "1000";
    const fm = mc.newCustomForm().setTitle("挂牌出售: " + land.name);
    fm.addLabel("成交后将扣除 " + (Math.round(config.market.saleTaxRate * 1000) / 10) + "% 交易税，其余自动打入你的账户 (" + cfg.unitName + ")。");
    fm.addInput("输入一口价出售价格（正整数）", "1000", curPrice);
    pl.sendForm(fm, (p, data) => {
        if (!data) { openLandManageMenu(p, landId); return; }
        const latestLand = landsById.get(landId);
        if (!latestLand || !hasGuiOwnerAccess(p, latestLand)) return;
        const raw = String(data[1] === undefined || data[1] === null ? "" : data[1]).trim();
        const price = Number(raw);
        if (!raw || !Number.isInteger(price) || price < 1) {
            p.tell(PREFIX + "§c出售价格必须为正整数");
            openLandManageMenu(p, landId);
            return;
        }
        latestLand.market.status = "for_sale";
        latestLand.market.price = price;
        latestLand.market.currency = config.economy.billing.marketCurrency;
        saveLand(latestLand);
        writeAuditLog(p.xuid, p.realName, "market_list_sale", latestLand.id, "price=" + price);
        emitLandLifecycleEvent("land_market_change", latestLand, p.xuid, p.realName, { action: "list_sale", price: price });
        p.tell(PREFIX + "§a已将领地 [" + latestLand.name + "] 挂牌出售，标价 §e" + price + " " + cfg.unitName);
        openLandManageMenu(p, landId);
    });
}

function openMarketHubMenu(pl) {
    let saleCount = 0;
    let rentCount = 0;
    landsById.forEach((l) => {
        if (l.parentId === null && l.market.status === "for_sale") saleCount++;
        else if (l.parentId !== null && l.market.status === "for_rent") rentCount++;
    });
    const fm = mc.newSimpleForm()
        .setTitle("领地交易与租赁市场")
        .setContent("§7请选择要浏览的市场频道（均支持传送实地看房与边界预览）：");
    const actions = [];

    if (config.market.enabled) {
        fm.addButton("主领地买卖市场 (" + saleCount + ")", UI_ICONS.market);
        actions.push((p) => openMarketListMenu(p));
    }
    if (config.market.rentEnabled) {
        fm.addButton("子领地租赁市场 (" + rentCount + ")", UI_ICONS.lease);
        actions.push((p) => openRentMarketListMenu(p));
    }
    fm.addDivider();
    fm.addButton("返回主菜单", UI_ICONS.back);
    actions.push((p) => openMainMenu(p));

    pl.sendForm(fm, (p, id) => {
        if (id === null || id === undefined) return;
        actions[id](p);
    });
}

function openMarketListMenu(pl, filterState) {
    if (!config.market.enabled) {
        pl.tell(PREFIX + "§c当前服务器未开启领地交易市场");
        openMainMenu(pl);
        return;
    }
    const f = filterState || { keyword: "", dimFilter: -1, sortMode: 0 };
    const allList = [];
    landsById.forEach((l) => {
        if (l.parentId === null && l.market.status === "for_sale") allList.push(l);
    });
    const list = applyListQuerySort(
        allList,
        f,
        (l) => `${l.name} ${l.id} ${l.isSystem ? "系统" : l.owner.name}`,
        (l) => l.dimid,
        (l) => l.market.price || 0
    );
    const sortText = f.sortMode === 1 ? "价格升序" : (f.sortMode === 2 ? "价格降序" : "默认");
    const filterTip = f.keyword || f.dimFilter >= 0 || f.sortMode > 0
        ? `\n§7当前筛选: 关键词="${f.keyword || "无"}" | 维度=${f.dimFilter >= 0 ? getDimName(f.dimFilter) : "全部"} | 排序=${sortText}`
        : "";
    const fm = mc.newSimpleForm().setTitle("主领地买卖市场 (" + list.length + "/" + allList.length + ")")
        .setContent((list.length === 0 ? "§7暂无符合条件的挂牌出售领地" : "§7点击可实地看房或购买过户：") + filterTip);
    const actions = [];
    fm.addButton("§b搜索 / 维度筛选 / 价格排序", UI_ICONS.search);
    actions.push((p) => openListFilterForm(p, "主领地买卖市场", f, true, (nf) => openMarketListMenu(p, nf)));
    for (let i = 0; i < list.length; i++) {
        const l = list[i];
        const { cfg } = EconomyAdapter.resolveCurrency(l.market.currency);
        const sellerName = l.isSystem ? "系统" : l.owner.name;
        fm.addButton(`${l.name} [${l.mode.toUpperCase()}]\n售价: §e${l.market.price} ${cfg.unitName} §7| 卖家: ${sellerName} | ${getDimName(l.dimid)}`, UI_ICONS.market);
        actions.push((p) => openMarketLandDetailMenu(p, l.id));
    }
    fm.addDivider();
    fm.addButton("返回市场分类", UI_ICONS.back);
    actions.push((p) => openMarketHubMenu(p));

    pl.sendForm(fm, (p, id) => {
        if (id === null || id === undefined) return;
        actions[id](p);
    });
}

function openRentMarketListMenu(pl, filterState) {
    if (!config.market.rentEnabled) {
        pl.tell(PREFIX + "§c当前服务器未开启子领地租赁功能");
        openMainMenu(pl);
        return;
    }
    const f = filterState || { keyword: "", dimFilter: -1, sortMode: 0 };
    const allList = [];
    landsById.forEach((l) => {
        if (l.parentId !== null && l.market.status === "for_rent") allList.push(l);
    });
    const list = applyListQuerySort(
        allList,
        f,
        (l) => {
            const p = getSubLandParent(l);
            return `${l.name} ${l.id} ${p.isSystem ? "系统" : p.owner.name}`;
        },
        (l) => l.dimid,
        (l) => l.market.price || 0
    );
    const sortText = f.sortMode === 1 ? "租金升序" : (f.sortMode === 2 ? "租金降序" : "默认");
    const filterTip = f.keyword || f.dimFilter >= 0 || f.sortMode > 0
        ? `\n§7当前筛选: 关键词="${f.keyword || "无"}" | 维度=${f.dimFilter >= 0 ? getDimName(f.dimFilter) : "全部"} | 排序=${sortText}`
        : "";
    const fm = mc.newSimpleForm().setTitle("子领地租赁市场 (" + list.length + "/" + allList.length + ")")
        .setContent((list.length === 0 ? "§7暂无符合条件的挂牌招租子领地" : "§7点击可实地看房并签约承租：") + filterTip);
    const actions = [];
    fm.addButton("§b搜索 / 维度筛选 / 租金排序", UI_ICONS.search);
    actions.push((p) => openListFilterForm(p, "子领地租赁市场", f, true, (nf) => openRentMarketListMenu(p, nf)));
    for (let i = 0; i < list.length; i++) {
        const l = list[i];
        const parent = getSubLandParent(l);
        const { cfg } = EconomyAdapter.resolveCurrency(l.market.currency);
        const landlordName = parent.isSystem ? "系统" : parent.owner.name;
        fm.addButton(`${l.name} [${l.mode.toUpperCase()}]\n租金: §e${l.market.price} ${cfg.unitName} / ${formatDurationHours(l.market.rentCycleSeconds)} §7| 房东: ${landlordName}`, UI_ICONS.lease);
        actions.push((p) => openRentMarketDetailMenu(p, l.id));
    }
    fm.addDivider();
    fm.addButton("返回市场分类", UI_ICONS.back);
    actions.push((p) => openMarketHubMenu(p));

    pl.sendForm(fm, (p, id) => {
        if (id === null || id === undefined) return;
        actions[id](p);
    });
}

function openRentMarketDetailMenu(pl, landId) {
    const land = landsById.get(landId);
    if (!land || land.parentId === null || land.market.status !== "for_rent") {
        pl.tell(PREFIX + "§c该子领地已下架、已被承租或不存在");
        openRentMarketListMenu(pl);
        return;
    }
    const parentLand = getSubLandParent(land);
    const { cfg } = EconomyAdapter.resolveCurrency(land.market.currency);
    const m = PricingEngine.calcBoundsMetrics(land.mode, land.bounds);
    const sizeText = land.mode === "3d" ? `${m.dx}x${m.dy}x${m.dz}` : `${m.dx}x${m.dz}`;
    const isSelfOwner = !parentLand.isSystem && parentLand.owner.xuid === pl.xuid;
    const allowRenew = land.market.allowRenew !== false;

    const fm = mc.newSimpleForm()
        .setTitle("招租子领地: " + land.name)
        .setContent(
            formatLandSummary(land) +
            `\n§7房东（主领主）: §a${parentLand.isSystem ? "系统" : parentLand.owner.name}` +
            `\n§7尺寸: §f${sizeText} §7| 租金: §e${land.market.price} ${cfg.unitName} / ${formatDurationHours(land.market.rentCycleSeconds)}` +
            `\n§7单次/累计上限: §f${land.market.maxTotalCycles || 4} 期 §7| 租赁税率: §f${Math.round(config.market.rentTaxRate * 1000) / 10}%` +
            `\n§7是否允许续租: ${allowRenew ? "§a允许（支持手动与自动续租）" : "§c不允许（期满即收回，仅单次承租）"}`
        );
    const actions = [];

    fm.addButton("传送实地查看（点亮边界）", UI_ICONS.tp);
    actions.push((p) => {
        const tp = land.meta.tp;
        p.teleport(tp.x, tp.y, tp.z, tp.dimid);
        previewLandBounds(p, land);
        p.tell(PREFIX + "§a已传送至 [" + land.name + "] 并点亮边界粒子");
    });

    fm.addButton("仅显示边界粒子", UI_ICONS.border);
    actions.push((p) => {
        previewLandBounds(p, land);
        p.tell(PREFIX + "已点亮子领地边界");
    });

    if (!isSelfOwner) {
        fm.addButton("§a立即承租签约 (" + land.market.price + " " + cfg.unitName + "/期)");
        actions.push((p) => openRentSignForm(p, land.id));
    }

    if (hasSubLandRentAccess(pl, land)) {
        fm.addButton("§e下架招租");
        actions.push((p) => {
            const latestLand = landsById.get(landId);
            if (!latestLand) return;
            const r = executeUnlistRent(p, latestLand);
            if (!r.ok) p.tell(PREFIX + "§c" + r.error);
            else p.tell(PREFIX + "§e已下架子领地 [" + latestLand.name + "] 招租");
            openRentMarketListMenu(p);
        });
    }

    fm.addButton("返回租赁市场");
    actions.push((p) => openRentMarketListMenu(p));

    pl.sendForm(fm, (p, id) => {
        if (id === null || id === undefined) return;
        actions[id](p);
    });
}

function openRentSignForm(pl, landId) {
    const land = landsById.get(landId);
    if (!land || land.market.status !== "for_rent") {
        pl.tell(PREFIX + "§c该子领地已不再招租");
        openRentMarketListMenu(pl);
        return;
    }
    const { cfg } = EconomyAdapter.resolveCurrency(land.market.currency);
    const maxCycles = land.market.maxTotalCycles || 4;
    const allowRenew = land.market.allowRenew !== false;
    const hasSlider = maxCycles > 1;
    const fm = mc.newCustomForm().setTitle("签约承租: " + land.name);
    fm.addLabel(
        `租金单价: ${land.market.price} ${cfg.unitName} / ${formatDurationHours(land.market.rentCycleSeconds)}` +
        (allowRenew ? "" : "\n§e注意：房东已设为「不允许续租」，到期后将自动结束租约。") +
        `\n提示：承租后你将获得该子领地完整日常使用与成员管理权限；主动提前退租不退租金。`
    );
    if (hasSlider) {
        fm.addSlider("选择首期签约期数", 1, maxCycles, 1, 1);
    } else {
        fm.addLabel("本次签约期数: 固定 1 期（房东设置上限为 1 期）");
    }
    if (allowRenew) {
        fm.addSwitch("到期时自动续租（每次扣 1 期租金）", false);
    }

    pl.sendForm(fm, (p, data) => {
        if (!data) { openRentMarketDetailMenu(p, landId); return; }
        const cycles = hasSlider ? Math.floor(data[1]) : 1;
        const autoRenew = allowRenew ? !!data[2] : false;
        const latest = landsById.get(landId);
        if (!latest || latest.market.status !== "for_rent") {
            p.tell(PREFIX + "§c该子领地已不再招租");
            return;
        }
        const total = latest.market.price * cycles;
        p.sendModalForm(
            "确认签约承租",
            `确定承租子领地 [${latest.name}] 共 ${cycles} 期（总计 ${total} ${cfg.unitName}）吗？\n主动提前退租不退还剩余租金。`,
            "确认付款签约",
            "取消",
            (p2, ok) => {
                if (!ok) { openRentMarketDetailMenu(p2, landId); return; }
                const target = landsById.get(landId);
                if (!target) { p2.tell(PREFIX + "§c该子领地已不存在"); return; }
                const r = executeStartRent(p2, target, cycles, autoRenew);
                if (!r.ok) {
                    p2.tell(PREFIX + "§c承租失败：" + r.error);
                    return;
                }
                p2.tell(PREFIX + "§a恭喜！已成功承租子领地 [" + r.land.name + "]，到期时间：" + formatDateTime(r.expireAt));
                openLandManageMenu(p2, r.land.id);
            }
        );
    });
}

function openSubLandRentSetupMenu(pl, landId) {
    const land = landsById.get(landId);
    if (!land) return;
    if (!hasSubLandRentAccess(pl, land)) {
        pl.tell(PREFIX + "§c仅所属主领地领主（或 OP）可出租子领地");
        openLandManageMenu(pl, landId);
        return;
    }
    if (!config.market.rentEnabled) {
        pl.tell(PREFIX + "§c当前服务器未开启子领地租赁功能");
        openLandManageMenu(pl, landId);
        return;
    }
    if (isLandRented(land)) {
        openLandlordLeaseViewMenu(pl, landId);
        return;
    }
    if (land.market.status === "for_rent") {
        const { cfg } = EconomyAdapter.resolveCurrency(land.market.currency);
        const allowRenew = land.market.allowRenew !== false;
        const fm = mc.newSimpleForm()
            .setTitle("管理招租子领地: " + land.name)
            .setContent(
                `§7当前状态: §a招租中\n§7每期租金: §e${land.market.price} ${cfg.unitName} / ${formatDurationHours(land.market.rentCycleSeconds)}` +
                `\n§7最大累计期数: §f${land.market.maxTotalCycles || 4} 期 | §7允许租客续租: §f${allowRenew ? "是" : "否"} | §7到期继续招租: §f${land.market.relistOnExpire ? "是" : "否"}`
            );
        fm.addButton("修改招租价格与租期");
        fm.addButton("§e下架停租");
        fm.addButton("返回");
        pl.sendForm(fm, (p, id) => {
            if (id === null || id === undefined) return;
            const latest = landsById.get(landId);
            if (!latest) return;
            if (id === 0) {
                openSubLandRentPriceForm(p, landId);
            } else if (id === 1) {
                const r = executeUnlistRent(p, latest);
                if (!r.ok) p.tell(PREFIX + "§c" + r.error);
                else p.tell(PREFIX + "§e已将子领地 [" + latest.name + "] 从租赁市场下架");
                openLandManageMenu(p, landId);
            } else {
                openLandManageMenu(p, landId);
            }
        });
        return;
    }
    openSubLandRentPriceForm(pl, landId);
}

function openSubLandRentPriceForm(pl, landId) {
    const land = landsById.get(landId);
    if (!land || !hasSubLandRentAccess(pl, land)) return;
    const { cfg } = EconomyAdapter.resolveCurrency(config.economy.billing.marketCurrency);
    const curPrice = land.market.price > 0 ? String(land.market.price) : "200";
    const curHours = land.market.rentCycleSeconds > 0 ? String(Math.round(land.market.rentCycleSeconds / 3600)) : "24";
    const curMaxCycles = String(land.market.maxTotalCycles || 4);

    const fm = mc.newCustomForm().setTitle("挂牌出租子领地: " + land.name);
    fm.addLabel("成交与续租时将扣除 " + (Math.round(config.market.rentTaxRate * 1000) / 10) + "% 租赁税，其余自动打入主领地领主账户 (" + cfg.unitName + ")。");
    fm.addInput("每期租金（正整数）", "200", curPrice);
    fm.addInput(`单期时长（小时，${config.market.minRentCycleHours}~${config.market.maxRentCycleHours}）`, "24", curHours);
    fm.addInput("允许租客累计预租最大期数（1~30）", "4", curMaxCycles);
    fm.addSwitch("允许租客手动提前续租或自动续租", land.market.allowRenew !== false);
    fm.addSwitch("退租/到期后自动继续挂牌招租", land.market.relistOnExpire !== false);

    pl.sendForm(fm, (p, data) => {
        if (!data) { openLandManageMenu(p, landId); return; }
        const latest = landsById.get(landId);
        if (!latest) return;
        const price = Number(String(data[1] || "").trim());
        const hours = Number(String(data[2] || "").trim());
        const maxCycles = Number(String(data[3] || "").trim());
        const allowRenew = !!data[4];
        const relist = !!data[5];
        const r = executeListForRent(p, latest, price, hours, maxCycles, allowRenew, relist);
        if (!r.ok) {
            p.tell(PREFIX + "§c招租设置失败：" + r.error);
            openLandManageMenu(p, landId);
            return;
        }
        p.tell(PREFIX + "§a已将子领地 [" + latest.name + "] 挂牌招租：§e" + price + " " + cfg.unitName + " / " + hours + " 小时");
        openLandManageMenu(p, landId);
    });
}

function openTenantLeaseMenu(pl, landId) {
    const land = landsById.get(landId);
    if (!land || !isLandRented(land)) return;
    const isTenant = isLandTenant(land, pl.xuid);
    if (!isTenant && !pl.isOP() && !opBypassXuids.has(pl.xuid)) return;
    const parentLand = getSubLandParent(land);
    const { cfg } = EconomyAdapter.resolveCurrency(land.market.currency);
    const allowRenew = land.market.allowRenew !== false;
    const maxCycles = land.market.maxTotalCycles || 4;
    const fm = mc.newSimpleForm()
        .setTitle("租约管理: " + land.name)
        .setContent(
            `§7当前租客: §b${land.market.tenant.name}` +
            `\n§7房东（主领主）: §a${parentLand.isSystem ? "系统" : parentLand.owner.name}` +
            `\n§7每期租金: §e${land.market.price} ${cfg.unitName} / ${formatDurationHours(land.market.rentCycleSeconds)}` +
            `\n§7到期时间: §f${formatDateTime(land.market.rentExpireAt)} §7(余 ${formatRemainTime(land.market.rentExpireAt)})` +
            `\n§7自动续租: ${land.market.autoRenew ? "§a已开启" : "§7已关闭"}` +
            `\n§7续租权限: ${allowRenew ? "§a房东允许续租" : "§c已禁止续租（到期收回）"}`
        );
    const actions = [];

    if (isTenant && config.market.rentEnabled && allowRenew && !isLandFrozen(land)) {
        fm.addButton("手动提前续租");
        actions.push((p) => {
            const cfm = mc.newCustomForm().setTitle("手动续租: " + land.name);
            cfm.addLabel(`每期 ${land.market.price} ${cfg.unitName}，最多累计持有 ${maxCycles} 期。`);
            const hasSlider = maxCycles > 1;
            if (hasSlider) {
                cfm.addSlider("续租期数", 1, maxCycles, 1, 1);
            } else {
                cfm.addLabel("每次续租期数: 固定 1 期（累计上限 1 期）");
            }
            p.sendForm(cfm, (p2, data) => {
                if (!data) { openTenantLeaseMenu(p2, landId); return; }
                const latest = landsById.get(landId);
                if (!latest) return;
                const renewCycles = hasSlider ? Math.floor(data[1]) : 1;
                const r = executeRenewRent({ xuid: p2.xuid, uuid: p2.uuid, name: p2.realName, player: p2 }, latest, renewCycles, false);
                if (!r.ok) p2.tell(PREFIX + "§c续租失败：" + r.error);
                else p2.tell(PREFIX + "§a续租成功！新到期时间：" + formatDateTime(r.expireAt));
                openTenantLeaseMenu(p2, landId);
            });
        });
    }

    if (isTenant) {
        if (allowRenew) {
            fm.addButton(land.market.autoRenew ? "关闭自动续租" : "开启自动续租");
            actions.push((p) => {
                const latest = landsById.get(landId);
                if (!latest || !isLandTenant(latest, p.xuid)) return;
                if (!latest.market.allowRenew) {
                    p.tell(PREFIX + "§c房东已设为禁止续租，无法开启自动续租");
                    openTenantLeaseMenu(p, landId);
                    return;
                }
                latest.market.autoRenew = !latest.market.autoRenew;
                saveLand(latest);
                emitLandLifecycleEvent("land_update", latest, p.xuid, p.realName, { action: "lease_policy", autoRenew: latest.market.autoRenew });
                p.tell(PREFIX + (latest.market.autoRenew ? "§a已开启自动续租" : "§e已关闭自动续租"));
                openTenantLeaseMenu(p, landId);
            });
        }

        fm.addButton("§c主动提前退租（不退租金）");
        actions.push((p) => {
            p.sendModalForm(
                "确认提前退租",
                `确定要提前退租子领地 [${land.name}] 吗？\n警告：提前退租不退还剩余租金，且管理权限将立即收回！`,
                "确认退租",
                "取消",
                (p2, ok) => {
                    if (!ok) { openTenantLeaseMenu(p2, landId); return; }
                    const latest = landsById.get(landId);
                    if (!latest) return;
                    const r = executeCancelRent(p2, latest);
                    if (!r.ok) p2.tell(PREFIX + "§c" + r.error);
                    else p2.tell(PREFIX + "§e已退租子领地 [" + latest.name + "]");
                    openMyRentsMenu(p2);
                }
            );
        });
    }

    if (pl.isOP()) {
        fm.addButton((allowRenew || land.market.relistOnExpire) ? "§e[OP] 设为「到期收回」（禁止续租）" : "§a[OP] 恢复「允许续租与到期招租」");
        actions.push((p) => {
            const latest = landsById.get(landId);
            if (!latest || !isLandRented(latest)) {
                p.tell(PREFIX + "§c该子领地当前未处于租约期");
                return;
            }
            if (latest.market.allowRenew || latest.market.relistOnExpire) {
                latest.market.allowRenew = false;
                latest.market.relistOnExpire = false;
                latest.market.autoRenew = false;
                p.tell(PREFIX + "§e已设为到期收回（禁止续租），当前租约到期后将自动收回");
            } else {
                latest.market.allowRenew = true;
                latest.market.relistOnExpire = true;
                p.tell(PREFIX + "§a已恢复允许续租与到期继续招租");
            }
            saveLand(latest);
            emitLandLifecycleEvent("land_update", latest, p.xuid, p.realName, { action: "lease_policy", reclaimMode: !latest.market.allowRenew && !latest.market.relistOnExpire });
            openTenantLeaseMenu(p, landId);
        });

        fm.addButton("§4[OP] 强制终止租约并清退租客");
        actions.push((p) => {
            const latest = landsById.get(landId);
            if (!latest) return;
            const r = terminateLease(p.xuid, p.realName, latest, "admin_force_terminate");
            if (!r.ok) p.tell(PREFIX + "§c" + r.error);
            else p.tell(PREFIX + "§a已强制终止子领地 [" + latest.name + "] 的租约");
            openAdminMenu(p);
        });
    }

    fm.addButton("返回");
    actions.push((p) => openLandManageMenu(p, landId));

    pl.sendForm(fm, (p, id) => {
        if (id === null || id === undefined) return;
        actions[id](p);
    });
}

function openLandlordLeaseViewMenu(pl, landId) {
    const land = landsById.get(landId);
    if (!land || !isLandRented(land)) {
        openLandManageMenu(pl, landId);
        return;
    }
    const { cfg } = EconomyAdapter.resolveCurrency(land.market.currency);
    const isReclaimMode = !land.market.allowRenew && !land.market.relistOnExpire;
    const fm = mc.newSimpleForm()
        .setTitle("在租子领地（房东视图）: " + land.name)
        .setContent(
            `§7状态: §b租约期内（方案 A 权限隔离保护，房东暂不可干预租客设置）` +
            `\n§7当前租客: §e${land.market.tenant.name}` +
            `\n§7每期租金: §e${land.market.price} ${cfg.unitName} / ${formatDurationHours(land.market.rentCycleSeconds)}` +
            `\n§7到期时间: §f${formatDateTime(land.market.rentExpireAt)} §7(余 ${formatRemainTime(land.market.rentExpireAt)})` +
            `\n§7到期策略: ${isReclaimMode ? "§c到期收回自用（已禁止租客续租）" : "§a允许续租与到期继续招租"}`
        );
    const actions = [];

    fm.addButton("显示边界粒子", UI_ICONS.border);
    actions.push((p) => {
        previewLandBounds(p, land);
        p.tell(PREFIX + "已点亮子领地边界");
    });

    fm.addButton(isReclaimMode ? "§a恢复「允许续租与继续招租」" : "§e设为「到期收回」（禁止续租）");
    actions.push((p) => {
        const latest = landsById.get(landId);
        if (!latest || !isLandRented(latest) || !isLandlordViewer(p, latest)) return;
        if (latest.market.allowRenew || latest.market.relistOnExpire) {
            latest.market.allowRenew = false;
            latest.market.relistOnExpire = false;
            latest.market.autoRenew = false;
            p.tell(PREFIX + "§e已设为到期收回，当前租约到期后将自动收回");
        } else {
            latest.market.allowRenew = true;
            latest.market.relistOnExpire = true;
            p.tell(PREFIX + "§a已恢复允许续租与继续招租");
        }
        saveLand(latest);
        emitLandLifecycleEvent("land_update", latest, p.xuid, p.realName, { action: "lease_policy", reclaimMode: !latest.market.allowRenew && !latest.market.relistOnExpire });
        openLandlordLeaseViewMenu(p, landId);
    });

    if (land.parentId !== null) {
        fm.addButton("返回父领地管理面板");
        actions.push((p) => openLandManageMenu(p, land.parentId));
    }
    fm.addButton("返回我的领地");
    actions.push((p) => openMyLandsMenu(p));

    pl.sendForm(fm, (p, id) => {
        if (id === null || id === undefined) return;
        actions[id](p);
    });
}

function openMarketLandDetailMenu(pl, landId) {
    const land = landsById.get(landId);
    if (!land || land.market.status !== "for_sale") {
        pl.tell(PREFIX + "§c该领地已下架或不存在");
        openMarketListMenu(pl);
        return;
    }
    const { cfg } = EconomyAdapter.resolveCurrency(land.market.currency);
    const m = PricingEngine.calcBoundsMetrics(land.mode, land.bounds);
    const sizeText = land.mode === "3d" ? `${m.dx}x${m.dy}x${m.dz}` : `${m.dx}x${m.dz}`;
    const isSelfOwner = !land.isSystem && land.owner.xuid === pl.xuid;

    const fm = mc.newSimpleForm()
        .setTitle("在售领地: " + land.name)
        .setContent(
            formatLandSummary(land) +
            `\n§7尺寸: §f${sizeText} §7| 售价: §e${land.market.price} ${cfg.unitName}`
        );
    const actions = [];

    fm.addButton("传送实地查看（点亮边界）", UI_ICONS.tp);
    actions.push((p) => {
        const tp = land.meta.tp;
        p.teleport(tp.x, tp.y, tp.z, tp.dimid);
        previewLandBounds(p, land);
        p.tell(PREFIX + "§a已传送至 [" + land.name + "] 并点亮边界粒子");
    });

    fm.addButton("仅显示边界粒子", UI_ICONS.border);
    actions.push((p) => {
        previewLandBounds(p, land);
        p.tell(PREFIX + "已点亮领地边界");
    });

    if (!isSelfOwner) {
        fm.addButton("§a确认购买此领地 (" + land.market.price + " " + cfg.unitName + ")");
        actions.push((p) => {
            p.sendModalForm(
                "确认购买交易市场领地",
                `确定花费 ${land.market.price} ${cfg.unitName} 购买 [${land.name}] (${land.id}) 吗？\n购买后所有权将立即过户给你！`,
                "确认付款购买",
                "取消",
                (p2, ok) => {
                    if (!ok) { openMarketLandDetailMenu(p2, landId); return; }
                    const latestLand = landsById.get(landId);
                    if (!latestLand) { p2.tell(PREFIX + "§c该领地已不存在"); return; }
                    const r = executeMarketBuy(p2, latestLand);
                    if (!r.ok) {
                        p2.tell(PREFIX + "§c购买失败：" + r.error);
                        return;
                    }
                    p2.tell(PREFIX + "§a恭喜！已成功购得领地 [" + r.land.name + "]，花费 " + r.price + " " + r.unitName + "！");
                    openLandManageMenu(p2, r.land.id);
                }
            );
        });
    }

    if (isSelfOwner || pl.isOP()) {
        fm.addButton("§e下架停售");
        actions.push((p) => {
            const latestLand = landsById.get(landId);
            if (!latestLand) return;
            latestLand.market.status = "none";
            latestLand.market.price = 0;
            saveLand(latestLand);
            emitLandLifecycleEvent("land_market_change", latestLand, p.xuid, p.realName, { action: "unlist_sale" });
            p.tell(PREFIX + "§e已下架领地 [" + latestLand.name + "]");
            openMarketListMenu(p);
        });
    }

    fm.addButton("返回交易市场");
    actions.push((p) => openMarketListMenu(p));

    pl.sendForm(fm, (p, id) => {
        if (id === null || id === undefined) return;
        actions[id](p);
    });
}

function openUpkeepManageMenu(pl, landId) {
    const land = landsById.get(landId);
    if (!land) return;
    const taxAmt = BillingService.calcUpkeepAmount(land);
    const { cfg } = EconomyAdapter.resolveCurrency(config.economy.billing.taxCurrency);
    const nextStr = land.billing.nextDueAt ? formatDateTime(land.billing.nextDueAt) : "暂未排期";
    const statusStr = land.billing.frozen ? "§c已欠费冻结（需补缴解冻）" : "§a正常";

    const fm = mc.newSimpleForm()
        .setTitle("维护税管理: " + land.name)
        .setContent(
            `§7当前状态: ${statusStr}` +
            `\n§7单周期维护税: §e${taxAmt} ${cfg.unitName} §7(每 ${config.economy.billing.upkeepCycleHours} 小时)` +
            `\n§7下次扣税时间: §f${nextStr}` +
            (land.billing.frozen && land.billing.graceUntil ? ("\n§c宽限期截止: " + formatDateTime(land.billing.graceUntil)) : "")
        );
    fm.addButton(land.billing.frozen ? ("§a补缴并解冻 (" + taxAmt + " " + cfg.unitName + ")") : ("§e提前续缴一周期 (" + taxAmt + " " + cfg.unitName + ")"));
    fm.addButton("返回");
    pl.sendForm(fm, (p, id) => {
        if (id === null || id === undefined) return;
        if (id === 0) {
            const latestLand = landsById.get(landId);
            if (!latestLand) return;
            const r = BillingService.payUpkeepAndUnfreeze(p, latestLand);
            if (!r.ok) p.tell(PREFIX + "§c缴费失败：" + r.error);
            else p.tell(PREFIX + "§a已缴纳维护税 " + r.amount + " " + r.unitName + "，领地状态正常！");
            openLandManageMenu(p, landId);
            return;
        }
        openLandManageMenu(p, landId);
    });
}

function openMembersMenu(pl, landId) {
    const land = landsById.get(landId);
    if (!land) return;
    const fm = mc.newSimpleForm().setTitle("成员管理: " + land.name)
        .setContent("§7管理员拥有除删地/转让/扩缩外的管理权限。\n§7点击成员可调整独立权限或升降级。");
    const actions = [];

    fm.addButton("§a+ 添加信任成员", UI_ICONS.create);
    actions.push((p) => openAddMemberForm(p, land.id));

    for (let i = 0; i < land.admins.length; i++) {
        const ax = land.admins[i];
        const an = data.xuid2name(ax) || ax;
        fm.addButton("§b[管理员] §f" + an, UI_ICONS.admin);
        actions.push((p) => openSingleMemberMenu(p, land.id, ax, true));
    }
    for (const mx in land.members) {
        const m = land.members[mx];
        fm.addButton("§a[成员] §f" + (m.name || mx), UI_ICONS.members);
        actions.push((p) => openSingleMemberMenu(p, land.id, mx, false));
    }
    fm.addDivider();
    fm.addButton("返回管理面板", UI_ICONS.back);
    actions.push((p) => openLandManageMenu(p, land.id));

    pl.sendForm(fm, (p, id) => {
        if (id === null || id === undefined) return;
        actions[id](p);
    });
}

function openAddMemberForm(pl, landId) {
    const land = landsById.get(landId);
    if (!land) return;
    const onlines = mc.getOnlinePlayers().filter((x) => !x.isSimulatedPlayer() && (land.isSystem || x.xuid !== land.owner.xuid) && !isLandTenant(land, x.xuid));
    const names = ["（不从列表选，手动输入）"].concat(onlines.map((x) => x.realName));

    const fm = mc.newCustomForm().setTitle("添加信任成员");
    fm.addDropdown("选择在线玩家", names, 0);
    fm.addInput("或手动输入玩家名 / XUID（支持离线）", "玩家名", "");

    pl.sendForm(fm, (p, res) => {
        if (!res) { openMembersMenu(p, landId); return; }
        const latestLand = landsById.get(landId);
        if (!latestLand) { p.tell(PREFIX + "§c该领地已被删除"); return; }
        if (!hasGuiAdminAccess(p, latestLand)) { p.tell(PREFIX + "§c你已失去管理此领地的权限"); return; }
        let targetName = (res[1] || "").trim();
        if (!targetName && res[0] > 0) targetName = names[res[0]];
        const info = resolveTargetPlayerInfo(targetName);
        if (!info) {
            p.tell(PREFIX + "§c未找到玩家档案：" + targetName);
            openMembersMenu(p, landId);
            return;
        }
        if (isLandTenant(latestLand, info.xuid)) {
            p.tell(PREFIX + "§e该玩家已是当前租客");
            openMembersMenu(p, landId);
            return;
        }
        if (!latestLand.isSystem && info.xuid === latestLand.owner.xuid) {
            p.tell(PREFIX + "§e该玩家已是领主");
            openMembersMenu(p, landId);
            return;
        }
        if (latestLand.admins.indexOf(info.xuid) !== -1) {
            p.tell(PREFIX + "§e该玩家已是领地管理员，无需重复添加");
            openMembersMenu(p, landId);
            return;
        }
        delete latestLand.bans[info.xuid];
        latestLand.members[info.xuid] = { name: info.name, uuid: info.uuid || "", perms: {} };
        addSetEntry(landsByMember, info.xuid, latestLand.id);
        saveLand(latestLand);
        emitLandLifecycleEvent("land_member_change", latestLand, p.xuid, p.realName, { action: "trust", targetXuid: info.xuid, targetName: info.name });
        p.tell(PREFIX + "§a已添加成员：" + info.name);
        openMembersMenu(p, landId);
    });
}

function openSingleMemberMenu(pl, landId, targetXuid, isAdmin) {
    const land = landsById.get(landId);
    if (!land) return;
    const isOwnerOrAdmin = hasGuiOwnerAccess(pl, land) || isLandTenant(land, pl.xuid);
    const tName = (land.members[targetXuid] && land.members[targetXuid].name) || data.xuid2name(targetXuid) || targetXuid;

    const fm = mc.newSimpleForm().setTitle("成员操作: " + tName)
        .setContent("当前角色: " + (isAdmin ? "§b领地管理员" : "§a信任成员"));
    const actions = [];

    if (!isAdmin) {
        fm.addButton("编辑成员独立权限覆写");
        actions.push((p) => openMemberPermOverrideMenu(p, landId, targetXuid, tName));
    }
    if (isOwnerOrAdmin) {
        if (isAdmin) {
            fm.addButton("降级为普通信任成员");
            actions.push((p) => {
                const latestLand = landsById.get(landId);
                if (!latestLand) { p.tell(PREFIX + "§c该领地已被删除"); return; }
                if (!hasGuiOwnerAccess(p, latestLand) && !isLandTenant(latestLand, p.xuid)) { p.tell(PREFIX + "§c你已失去调整领地管理员的权限"); return; }
                const idx = latestLand.admins.indexOf(targetXuid);
                if (idx !== -1) latestLand.admins.splice(idx, 1);
                latestLand.members[targetXuid] = { name: tName, uuid: data.xuid2uuid(targetXuid) || "", perms: {} };
                saveLand(latestLand);
                emitLandLifecycleEvent("land_member_change", latestLand, p.xuid, p.realName, { action: "demote_admin", targetXuid: targetXuid, targetName: tName });
                openMembersMenu(p, landId);
            });
        } else {
            fm.addButton("提升为领地管理员");
            actions.push((p) => {
                const latestLand = landsById.get(landId);
                if (!latestLand) { p.tell(PREFIX + "§c该领地已被删除"); return; }
                if (!hasGuiOwnerAccess(p, latestLand) && !isLandTenant(latestLand, p.xuid)) { p.tell(PREFIX + "§c你已失去调整领地管理员的权限"); return; }
                delete latestLand.members[targetXuid];
                if (latestLand.admins.indexOf(targetXuid) === -1) latestLand.admins.push(targetXuid);
                saveLand(latestLand);
                emitLandLifecycleEvent("land_member_change", latestLand, p.xuid, p.realName, { action: "promote_admin", targetXuid: targetXuid, targetName: tName });
                openMembersMenu(p, landId);
            });
        }
    }
    if (!isAdmin || isOwnerOrAdmin) {
        fm.addButton("§c移除该成员");
        actions.push((p) => {
            const latestLand = landsById.get(landId);
            if (!latestLand) { p.tell(PREFIX + "§c该领地已被删除"); return; }
            if (!hasGuiAdminAccess(p, latestLand) || (isAdmin && !hasGuiOwnerAccess(p, latestLand) && !isLandTenant(latestLand, p.xuid))) {
                p.tell(PREFIX + "§c你已失去移除该成员的权限");
                return;
            }
            if (isAdmin) {
                const idx = latestLand.admins.indexOf(targetXuid);
                if (idx !== -1) latestLand.admins.splice(idx, 1);
            } else {
                delete latestLand.members[targetXuid];
            }
            if (latestLand.admins.indexOf(targetXuid) === -1 && !latestLand.members[targetXuid]) {
                removeSetEntry(landsByMember, targetXuid, latestLand.id);
            }
            saveLand(latestLand);
            emitLandLifecycleEvent("land_member_change", latestLand, p.xuid, p.realName, { action: "untrust", targetXuid: targetXuid, targetName: tName });
            openMembersMenu(p, landId);
        });
    }
    fm.addButton("返回");
    actions.push((p) => openMembersMenu(p, landId));

    pl.sendForm(fm, (p, id) => {
        if (id === null || id === undefined) return;
        actions[id](p);
    });
}

function openMemberPermOverrideMenu(pl, landId, targetXuid, tName) {
    const land = landsById.get(landId);
    if (!land || !land.members[targetXuid]) return;
    const fm = mc.newSimpleForm()
        .setTitle("独立权限分组: " + tName)
        .setContent("§7请选择要调整的权限分组（未单独限制的权限默认全部允许）：");
    for (let i = 0; i < PERM_GROUPS.length; i++) {
        fm.addButton(PERM_GROUPS[i].title);
    }
    fm.addButton("§e重置为全部允许（清除覆写）");
    fm.addButton("返回");

    pl.sendForm(fm, (p, id) => {
        if (id === null || id === undefined) return;
        if (id === PERM_GROUPS.length) {
            const latestLand = landsById.get(landId);
            if (!latestLand || !latestLand.members[targetXuid]) return;
            if (!hasGuiAdminAccess(p, latestLand)) { p.tell(PREFIX + "§c你已失去管理此领地的权限"); return; }
            latestLand.members[targetXuid].perms = {};
            saveLand(latestLand);
            emitLandLifecycleEvent("land_member_change", latestLand, p.xuid, p.realName, { action: "update_member_perms", targetXuid: targetXuid, targetName: tName });
            p.tell(PREFIX + "已重置成员 [" + tName + "] 为默认全部允许");
            openMemberPermOverrideMenu(p, landId, targetXuid, tName);
            return;
        }
        if (id > PERM_GROUPS.length) {
            openSingleMemberMenu(p, landId, targetXuid, false);
            return;
        }
        openMemberPermGroupForm(p, landId, targetXuid, tName, PERM_GROUPS[id]);
    });
}

function openMemberPermGroupForm(pl, landId, targetXuid, tName, group) {
    const land = landsById.get(landId);
    if (!land || !land.members[targetXuid]) return;
    const fm = mc.newCustomForm().setTitle("独立权限(" + tName + ") - " + group.title);
    const overrides = land.members[targetXuid].perms;
    for (let i = 0; i < group.keys.length; i++) {
        const k = group.keys[i];
        const cur = overrides[k] !== undefined ? !!overrides[k] : true;
        fm.addSwitch(PERM_LABELS[k] || k, cur);
    }
    pl.sendForm(fm, (p, data) => {
        if (!data) { openMemberPermOverrideMenu(p, landId, targetXuid, tName); return; }
        const latestLand = landsById.get(landId);
        if (!latestLand || !latestLand.members[targetXuid]) return;
        if (!hasGuiAdminAccess(p, latestLand)) { p.tell(PREFIX + "§c你已失去管理此领地的权限"); return; }
        const targetPerms = latestLand.members[targetXuid].perms;
        for (let i = 0; i < group.keys.length; i++) {
            targetPerms[group.keys[i]] = !!data[i];
        }
        saveLand(latestLand);
        emitLandLifecycleEvent("land_member_change", latestLand, p.xuid, p.realName, { action: "update_member_perms", targetXuid: targetXuid, targetName: tName });
        p.tell(PREFIX + "已保存成员 [" + tName + "] 的分组权限设置");
        openMemberPermOverrideMenu(p, landId, targetXuid, tName);
    });
}

function openBansMenu(pl, landId) {
    const land = landsById.get(landId);
    if (!land) return;
    const fm = mc.newSimpleForm().setTitle("黑名单管理: " + land.name)
        .setContent("§7黑名单玩家将被禁止一切权限，进入领地时自动弹回领地外。");
    const actions = [];
    fm.addButton("§c+ 拉黑玩家", UI_ICONS.bans);
    actions.push((p) => openAddBanForm(p, landId));

    for (const bx in land.bans) {
        const bn = land.bans[bx] || bx;
        fm.addButton("解除拉黑: " + bn, UI_ICONS.members);
        actions.push((p) => {
            const latestLand = landsById.get(landId);
            if (!latestLand) { p.tell(PREFIX + "§c该领地已被删除"); return; }
            if (!hasGuiAdminAccess(p, latestLand)) { p.tell(PREFIX + "§c你已失去管理此领地的权限"); return; }
            delete latestLand.bans[bx];
            saveLand(latestLand);
            emitLandLifecycleEvent("land_member_change", latestLand, p.xuid, p.realName, { action: "unban", targetXuid: bx, targetName: bn });
            p.tell(PREFIX + "已将 " + bn + " 移出黑名单");
            openBansMenu(p, landId);
        });
    }
    fm.addDivider();
    fm.addButton("返回", UI_ICONS.back);
    actions.push((p) => openLandManageMenu(p, landId));

    pl.sendForm(fm, (p, id) => {
        if (id === null || id === undefined) return;
        actions[id](p);
    });
}

function openAddBanForm(pl, landId) {
    const land = landsById.get(landId);
    if (!land) return;
    const fm = mc.newCustomForm().setTitle("拉黑玩家");
    fm.addInput("输入要拉黑的玩家名 / XUID", "玩家名", "");
    pl.sendForm(fm, (p, res) => {
        if (!res) { openBansMenu(p, landId); return; }
        const latestLand = landsById.get(landId);
        if (!latestLand) return;
        if (!hasGuiAdminAccess(p, latestLand)) { p.tell(PREFIX + "§c你已失去管理此领地的权限"); return; }
        const info = resolveTargetPlayerInfo(res[0]);
        if (!info) {
            p.tell(PREFIX + "§c未找到玩家记录");
            openBansMenu(p, landId);
            return;
        }
        if (isManagerRole(resolveRole(latestLand, info.xuid))) {
            p.tell(PREFIX + "§c不能拉黑领主或管理员");
            openBansMenu(p, landId);
            return;
        }
        delete latestLand.members[info.xuid];
        removeSetEntry(landsByMember, info.xuid, latestLand.id);
        latestLand.bans[info.xuid] = info.name;
        saveLand(latestLand);
        emitLandLifecycleEvent("land_member_change", latestLand, p.xuid, p.realName, { action: "ban", targetXuid: info.xuid, targetName: info.name });

        const targetPl = mc.getPlayer(info.xuid);
        if (targetPl && !targetPl.isSimulatedPlayer() && !opBypassXuids.has(info.xuid)) {
            const cur = getLandAtPos(targetPl.blockPos);
            if (cur && cur.id === latestLand.id) {
                ejectBannedPlayer(targetPl, latestLand, playerMoveCache.get(info.xuid));
            }
        }

        p.tell(PREFIX + "§c已将 " + info.name + " 加入领地黑名单");
        openBansMenu(p, landId);
    });
}

function applyVisitorPermPreset(land, presetId) {
    let preset = null;
    for (let i = 0; i < VISITOR_PERM_PRESETS.length; i++) {
        if (VISITOR_PERM_PRESETS[i].id === presetId) {
            preset = VISITOR_PERM_PRESETS[i];
            break;
        }
    }
    if (!preset) return null;
    for (const k in preset.perms) {
        land.visitorPerms[k] = !!preset.perms[k];
    }
    saveLand(land);
    return preset;
}

function openVisitorPermPresetMenu(pl, landId) {
    const land = landsById.get(landId);
    if (!land) return;
    const fm = mc.newSimpleForm().setTitle("套用访客权限模板: " + land.name)
        .setContent("§7选择模板后将一键覆盖当前领地的全部 39 项访客权限：");
    for (let i = 0; i < VISITOR_PERM_PRESETS.length; i++) {
        const p = VISITOR_PERM_PRESETS[i];
        fm.addButton(p.title + "\n§7" + p.desc, UI_ICONS.preset);
    }
    fm.addDivider();
    fm.addButton("返回访客权限设置", UI_ICONS.back);
    pl.sendForm(fm, (p, id) => {
        if (id === null || id === undefined) return;
        if (id >= VISITOR_PERM_PRESETS.length) { openVisitorPermsMenu(p, landId); return; }
        const latestLand = landsById.get(landId);
        if (!latestLand) return;
        if (!hasGuiAdminAccess(p, latestLand)) { p.tell(PREFIX + "§c你已失去管理此领地的权限"); return; }
        const chosen = VISITOR_PERM_PRESETS[id];
        const preset = applyVisitorPermPreset(latestLand, chosen.id);
        writeAuditLog(p.xuid, p.realName, "apply_perm_preset", latestLand.id, "preset=" + chosen.id);
        emitLandLifecycleEvent("land_update", latestLand, p.xuid, p.realName, { action: "visitor_perms", presetId: chosen.id });
        playPlayerSound(p, "success");
        p.tell(PREFIX + "§a已为领地 [" + latestLand.name + "] 套用模板「" + preset.title + "」");
        openVisitorPermsMenu(p, landId);
    });
}

function openCopyVisitorPermMenu(pl, landId) {
    const land = landsById.get(landId);
    if (!land) return;
    const candidateIds = new Set();
    const addFromSet = (s) => { if (s) s.forEach((id) => candidateIds.add(id)); };
    addFromSet(landsByOwner.get(pl.xuid));
    addFromSet(landsByTenant.get(pl.xuid));
    addFromSet(landsByMember.get(pl.xuid));
    const ownedMain = landsByOwner.get(pl.xuid);
    if (ownedMain) {
        ownedMain.forEach((oid) => {
            const ol = landsById.get(oid);
            if (ol && ol.parentId === null) {
                getSubLandsOf(oid).forEach((sub) => candidateIds.add(sub.id));
            }
        });
    }
    const sources = [];
    candidateIds.forEach((oid) => {
        if (oid === landId) return;
        const other = landsById.get(oid);
        if (hasGuiAdminAccess(pl, other)) sources.push(other);
    });
    const fm = mc.newSimpleForm().setTitle("复制访客权限至: " + land.name)
        .setContent(sources.length === 0 ? "§7你暂无其他领地可供复制权限" : "§7选择源领地，将其 39 项访客权限复制到当前领地：");
    for (let i = 0; i < sources.length; i++) {
        const s = sources[i];
        fm.addButton(`${s.name} [${s.parentId !== null ? "子" : s.mode.toUpperCase()}]\n${getDimName(s.dimid)} (${s.id})`, UI_ICONS.myLands);
    }
    fm.addDivider();
    fm.addButton("返回访客权限设置", UI_ICONS.back);
    pl.sendForm(fm, (p, id) => {
        if (id === null || id === undefined) return;
        if (id >= sources.length) { openVisitorPermsMenu(p, landId); return; }
        const latestLand = landsById.get(landId);
        const src = landsById.get(sources[id].id);
        if (!latestLand || !src) { p.tell(PREFIX + "§c源领地或目标领地已不存在"); return; }
        if (!hasGuiAdminAccess(p, latestLand)) { p.tell(PREFIX + "§c你已失去管理此领地的权限"); return; }
        for (const k in PERM_LABELS) {
            latestLand.visitorPerms[k] = !!src.visitorPerms[k];
        }
        saveLand(latestLand);
        writeAuditLog(p.xuid, p.realName, "copy_visitor_perms", latestLand.id, "from=" + src.id);
        emitLandLifecycleEvent("land_update", latestLand, p.xuid, p.realName, { action: "visitor_perms", fromLandId: src.id });
        playPlayerSound(p, "success");
        p.tell(PREFIX + "§a已将领地 [" + src.name + "] 的访客权限复制到 [" + latestLand.name + "]");
        openVisitorPermsMenu(p, landId);
    });
}

function openVisitorPermsMenu(pl, landId) {
    const land = landsById.get(landId);
    if (!land) return;
    const fm = mc.newSimpleForm().setTitle("访客权限分组: " + land.name).setContent("可一键套用场景模板、从其他领地复制，或按分组精细调整 39 项权限：");
    const actions = [];
    fm.addHeader("快捷模板");
    fm.addButton("§b套用访客权限模板（私有/商店/参观/农牧）", UI_ICONS.preset);
    actions.push((p) => openVisitorPermPresetMenu(p, landId));
    fm.addButton("从我的其他领地复制访客权限", UI_ICONS.myLands);
    actions.push((p) => openCopyVisitorPermMenu(p, landId));

    fm.addDivider();
    fm.addHeader("按分组精细调整");
    for (let i = 0; i < PERM_GROUPS.length; i++) {
        const grp = PERM_GROUPS[i];
        fm.addButton(grp.title, UI_ICONS.perms);
        actions.push((p) => openVisitorPermGroupForm(p, landId, grp));
    }
    fm.addDivider();
    fm.addButton("返回", UI_ICONS.back);
    actions.push((p) => openLandManageMenu(p, landId));
    pl.sendForm(fm, (p, id) => {
        if (id === null || id === undefined) return;
        actions[id](p);
    });
}

function openVisitorPermGroupForm(pl, landId, group) {
    const land = landsById.get(landId);
    if (!land) return;
    const fm = mc.newCustomForm().setTitle(group.title);
    for (let i = 0; i < group.keys.length; i++) {
        const k = group.keys[i];
        fm.addSwitch(PERM_LABELS[k] || k, !!land.visitorPerms[k]);
    }
    pl.sendForm(fm, (p, data) => {
        if (!data) { openVisitorPermsMenu(p, landId); return; }
        const latestLand = landsById.get(landId);
        if (!latestLand) return;
        if (!hasGuiAdminAccess(p, latestLand)) { p.tell(PREFIX + "§c你已失去管理此领地的权限"); return; }
        for (let i = 0; i < group.keys.length; i++) {
            latestLand.visitorPerms[group.keys[i]] = !!data[i];
        }
        saveLand(latestLand);
        emitLandLifecycleEvent("land_update", latestLand, p.xuid, p.realName, { action: "visitor_perms" });
        p.tell(PREFIX + "已保存访客权限设置");
        openVisitorPermsMenu(p, landId);
    });
}

function openEnvFlagsForm(pl, landId) {
    const land = landsById.get(landId);
    if (!land) return;
    const keys = Object.keys(ENV_LABELS);
    const fm = mc.newCustomForm().setTitle("环境防熊规则: " + land.name);
    for (let i = 0; i < keys.length; i++) {
        fm.addSwitch(ENV_LABELS[keys[i]], !!land.envFlags[keys[i]]);
    }
    pl.sendForm(fm, (p, data) => {
        if (!data) { openLandManageMenu(p, landId); return; }
        const latestLand = landsById.get(landId);
        if (!latestLand) return;
        if (!hasGuiAdminAccess(p, latestLand)) { p.tell(PREFIX + "§c你已失去管理此领地的权限"); return; }
        for (let i = 0; i < keys.length; i++) {
            latestLand.envFlags[keys[i]] = !!data[i];
        }
        saveLand(latestLand);
        emitLandLifecycleEvent("land_update", latestLand, p.xuid, p.realName, { action: "env_flags" });
        p.tell(PREFIX + "环境防熊规则已更新");
        openLandManageMenu(p, landId);
    });
}

function openBasicSettingsForm(pl, landId) {
    const land = landsById.get(landId);
    if (!land) return;
    const fm = mc.newCustomForm().setTitle("基础设置: " + land.name);
    fm.addInput("领地名称", "输入新名称", land.name);
    fm.addInput("进入欢迎语（留空不显示）", "欢迎来到我的家园", land.meta.welcomeMsg || "");
    fm.addInput("离开提示语（留空不显示）", "一路顺风", land.meta.leaveMsg || "");
    fm.addSwitch("公开参观（在公开列表显示，访客需拥有传送权限）", !!land.meta.isPublic);
    fm.addSwitch("同时将传送点设为我当前脚下位置", false);

    pl.sendForm(fm, (p, data) => {
        if (!data) { openLandManageMenu(p, landId); return; }
        const latestLand = landsById.get(landId);
        if (!latestLand) return;
        if (!hasGuiAdminAccess(p, latestLand)) { p.tell(PREFIX + "§c你已失去管理此领地的权限"); return; }
        const newName = (data[0] || "").trim().slice(0, config.limits.maxLandNameLength);
        if (newName) latestLand.name = newName;
        latestLand.meta.welcomeMsg = (data[1] || "").trim().slice(0, config.limits.maxWelcomeLength);
        latestLand.meta.leaveMsg = (data[2] || "").trim().slice(0, config.limits.maxWelcomeLength);
        latestLand.meta.isPublic = !!data[3];
        if (data[4]) {
            if (containsPoint(latestLand, Math.floor(p.blockPos.x), Math.floor(p.blockPos.y), Math.floor(p.blockPos.z)) && p.blockPos.dimid === latestLand.dimid) {
                latestLand.meta.tp = { x: p.feetPos.x, y: p.feetPos.y, z: p.feetPos.z, dimid: p.blockPos.dimid };
            } else {
                p.tell(PREFIX + "§e你当前不在该领地内，传送点未更改");
            }
        }
        saveLand(latestLand);
        emitLandLifecycleEvent("land_update", latestLand, p.xuid, p.realName, { action: "basic_settings" });
        p.tell(PREFIX + "基础设置已保存");
        openLandManageMenu(p, landId);
    });
}

function openTransferForm(pl, landId, byAdmin) {
    const land = landsById.get(landId);
    if (!land) return;
    const fm = mc.newCustomForm().setTitle("转让领地所有权");
    fm.addInput("输入新领主玩家名 / XUID", "玩家名", "");
    pl.sendForm(fm, (p, res) => {
        if (!res) {
            if (byAdmin) openAdminLandActionMenu(p, landId);
            else openLandManageMenu(p, landId);
            return;
        }
        const target = (res[0] || "").trim();
        if (!target) return;
        const curLand = landsById.get(landId);
        if (!curLand) { p.tell(PREFIX + "§c该领地已被删除"); return; }
        p.sendModalForm(
            "二次确认过户",
            `确定要将领地 [${curLand.name}] 的永久所有权转让给 ${target} 吗？\n转让后你将失去领主权限！`,
            "确认转让",
            "取消",
            (p2, ok) => {
                if (!ok) {
                    if (byAdmin) openAdminLandActionMenu(p2, landId);
                    else openLandManageMenu(p2, landId);
                    return;
                }
                const latestLand = landsById.get(landId);
                if (!latestLand) { p2.tell(PREFIX + "§c该领地已被删除"); return; }
                if (!hasGuiOwnerAccess(p2, latestLand)) { p2.tell(PREFIX + "§c你已失去过户权限"); return; }
                const r = executeTransferOwner(p2, latestLand, target, byAdmin);
                if (!r.ok) p2.tell(PREFIX + "§c" + r.error);
                else p2.tell(PREFIX + "§a领地 [" + latestLand.name + "] 已转让给 " + r.newOwner.name);
            }
        );
    });
}

function confirmAbandonLand(pl, landId, byAdmin) {
    const land = landsById.get(landId);
    if (!land) return;
    let subWarn = "";
    if (land.parentId === null) {
        const subCheck = checkSubLandsDeletable(land);
        if (!subCheck.ok) {
            pl.tell(PREFIX + "§c" + subCheck.error);
            return;
        }
        if (subCheck.subs.length > 0) {
            subWarn = `\n§c注意：同时将级联删除其下属的 ${subCheck.subs.length} 块子领地！`;
        }
    }
    const curKey = land.billing.currency;
    const refund = byAdmin ? 0 : PricingEngine.quoteAbandonRefund(land);
    const { cfg } = EconomyAdapter.resolveCurrency(curKey);
    const tip = byAdmin
        ? `确定要强制删除领地 [${land.name}] (${land.id}) 吗？此操作不可撤销！` + subWarn
        : `确定要放弃领地 [${land.name}] (${land.id}) 吗？\n预计退还: ${refund} ${cfg.unitName}\n放弃后该区域将立即失去保护！` + subWarn;

    pl.sendModalForm("确认删除领地", tip, "确认删除", "取消", (p, ok) => {
        if (!ok) return;
        const latestLand = landsById.get(landId);
        if (!latestLand) { p.tell(PREFIX + "§c该领地已被删除"); return; }
        if (!hasGuiOwnerAccess(p, latestLand)) { p.tell(PREFIX + "§c你已失去删除权限"); return; }
        const r = executeAbandonLand(p, latestLand, byAdmin);
        if (!r.ok) {
            p.tell(PREFIX + "§c删除失败：" + r.error);
            return;
        }
        p.tell(PREFIX + "§a已删除领地 [" + latestLand.name + "]" + (r.refund > 0 ? ("，退还 " + r.refund + " " + r.unitName) : ""));
    });
}

function openAdminMenu(pl) {
    if (!pl.isOP()) return;
    const bypass = opBypassXuids.has(pl.xuid);
    const fm = mc.newSimpleForm().setTitle("ULand 管理员面板")
        .setContent("全服领地总数: §e" + landsById.size + "\n§7OP绕过状态: " + (bypass ? "§a已开启" : "§c未开启"));

    fm.addHeader("权限与系统领地");
    fm.addButton(bypass ? "关闭 OP 绕过保护模式" : "开启 OP 绕过保护模式", UI_ICONS.admin);
    fm.addButton("将当前选区建为系统领地", UI_ICONS.create);
    fm.addButton("按玩家/关键词检索全服领地", UI_ICONS.search);
    fm.addDivider();
    fm.addHeader("全局配置与巡检");
    fm.addButton("更改全局配置", UI_ICONS.settings);
    fm.addButton("重载插件配置文件", UI_ICONS.reload);
    fm.addButton("立即执行维护税与死号巡检", UI_ICONS.inspect);
    fm.addDivider();
    fm.addHeader("数据安全与迁移");
    fm.addButton("备份与数据热恢复 (backups/)", UI_ICONS.upkeep);
    fm.addButton("数据迁移与导入 (import/)", UI_ICONS.subland);
    fm.addDivider();
    fm.addButton("返回主菜单", UI_ICONS.back);

    pl.sendForm(fm, (p, id) => {
        if (id === null || id === undefined) return;
        if (id === 0) {
            if (bypass) opBypassXuids.delete(p.xuid);
            else opBypassXuids.add(p.xuid);
            openAdminMenu(p);
        } else if (id === 1) {
            openBuyConfirmForm(p, true);
        } else if (id === 2) {
            openAdminSearchForm(p);
        } else if (id === 3) {
            openAdminConfigMenu(p);
        } else if (id === 4) {
            p.tell(PREFIX + (loadConfig(true) ? "§a配置重载成功！" : "§c配置重载失败，请检查控制台日志"));
            openAdminMenu(p);
        } else if (id === 5) {
            const st = BillingService.runCycleCheck();
            p.tell(
                PREFIX +
                `§a巡检完成！检查主领地 ${st.checked} 块：扣税 ${st.charged} 块，新冻结 ${st.frozen} 块，欠费回收 ${st.reclaimedUpkeep} 块，离线回收 ${st.reclaimedInactive} 块；子领地自动续租 ${st.rentRenewed} 块，到期解约 ${st.rentExpired} 块`
            );
            openAdminMenu(p);
        } else if (id === 6) {
            openAdminBackupMenu(p);
        } else if (id === 7) {
            openAdminImportMenu(p);
        } else if (id === 8) {
            openMainMenu(p);
        }
    });
}

function openAdminBackupMenu(pl) {
    if (!pl.isOP()) return;
    const list = BackupService.listBackups();
    const fm = mc.newSimpleForm().setTitle("ULand 备份与数据热恢复")
        .setContent(
            `§7备份目录: §f${BACKUP_DIR}\n` +
            `§7当前共有备份: §e${list.length} §7份（上限保留 ${config.backup.maxKeepCount} 份）\n` +
            `§7恢复任意备份前系统均会自动先创建一份 pre_restore 保护快照。`
        );
    const actions = [];
    fm.addButton("§a+ 立即创建全量备份（领地/偏好/通知/配置）", UI_ICONS.upkeep);
    actions.push((p) => {
        const r = BackupService.createBackup("manual", p.xuid, p.realName);
        if (!r.ok) p.tell(PREFIX + "§c备份失败：" + r.error);
        else {
            playPlayerSound(p, "success");
            p.tell(PREFIX + `§a全量备份完成：§e${r.fileName} §7(领地 ${r.landCount} 块，偏好 ${r.prefCount} 条，通知 ${r.noticeCount} 人)`);
        }
        openAdminBackupMenu(p);
    });

    for (let i = 0; i < list.length; i++) {
        const b = list[i];
        const kb = Math.max(1, Math.round(b.sizeBytes / 1024));
        fm.addButton(`${b.fileName}\n§7大小: ${kb} KB | 点击查看或恢复`, UI_ICONS.myLands);
        actions.push((p) => {
            const subFm = mc.newSimpleForm().setTitle("备份操作: " + b.fileName)
                .setContent(`§7文件名: §f${b.fileName}\n§7文件大小: §f${b.sizeBytes} 字节\n§e警告：恢复后将使用该备份全量替换当前领地、偏好与离线通知，恢复前会自动生成 pre_restore 快照。`);
            subFm.addButton("§a恢复领地、偏好与离线通知（保留当前配置）", UI_ICONS.reload);
            subFm.addButton("§e连同全局 config.json 一并回滚恢复", UI_ICONS.settings);
            subFm.addButton("§c删除此备份文件", UI_ICONS.delete);
            subFm.addDivider();
            subFm.addButton("返回备份列表", UI_ICONS.back);
            p.sendForm(subFm, (p2, sid) => {
                if (sid === null || sid === undefined) return;
                if (sid === 0 || sid === 1) {
                    const r = BackupService.restoreBackup(b.fileName, sid === 1, p2.xuid, p2.realName);
                    if (!r.ok) p2.tell(PREFIX + "§c恢复失败：" + r.error);
                    else {
                        playPlayerSound(p2, "success");
                        p2.tell(PREFIX + `§a热恢复成功！已还原领地 ${r.restoredLands} 块、偏好 ${r.restoredPrefs} 条、通知 ${r.restoredNotices} 人（已自动预留保护快照 ${r.preBackupFile}）`);
                    }
                    openAdminBackupMenu(p2);
                } else if (sid === 2) {
                    if (File.delete(BACKUP_DIR + "/" + b.fileName)) {
                        p2.tell(PREFIX + "§e已删除备份文件: " + b.fileName);
                    } else {
                        p2.tell(PREFIX + "§c删除备份文件失败（文件可能被占用或无权限）: " + b.fileName);
                    }
                    openAdminBackupMenu(p2);
                } else {
                    openAdminBackupMenu(p2);
                }
            });
        });
    }
    fm.addDivider();
    fm.addButton("返回管理员面板", UI_ICONS.back);
    actions.push((p) => openAdminMenu(p));

    pl.sendForm(fm, (p, id) => {
        if (id === null || id === undefined) return;
        actions[id](p);
    });
}

function openAdminImportMenu(pl) {
    if (!pl.isOP()) return;
    const files = MigrationService.listImportFiles();
    const fm = mc.newSimpleForm().setTitle("ULand 数据迁移与导入")
        .setContent(
            `§7导入目录: §f${IMPORT_DIR}\n` +
            `§7请将待导入的标准 ULand JSON 文件放入上述目录（当前检测到 ${files.length} 个文件）。\n` +
            `§7执行任何导入前系统都会自动生成 pre_import 全量保护备份。`
        );
    const actions = [];
    fm.addButton("§b导出当前全服数据至 import/ 目录", UI_ICONS.transfer);
    actions.push((p) => {
        const r = MigrationService.exportToImportDir(p.xuid, p.realName);
        if (!r.ok) p.tell(PREFIX + "§c导出失败：" + r.error);
        else {
            playPlayerSound(p, "success");
            p.tell(PREFIX + `§a已导出至 ${IMPORT_DIR}/${r.fileName}（共 ${r.landCount} 块领地）`);
        }
        openAdminImportMenu(p);
    });

    for (let i = 0; i < files.length; i++) {
        const f = files[i];
        const kb = Math.max(1, Math.round(f.sizeBytes / 1024));
        fm.addButton(`${f.fileName}\n§7大小: ${kb} KB | 点击预检与导入`, UI_ICONS.subland);
        actions.push((p) => {
            const preMerge = MigrationService.previewImport(f.fileName, "merge");
            if (!preMerge.ok) {
                p.tell(PREFIX + "§c预检失败：" + preMerge.error);
                openAdminImportMenu(p);
                return;
            }
            const preOver = MigrationService.previewImport(f.fileName, "overwrite");
            const mergeValidLands = preMerge.validMainCount + preMerge.validSubCount;
            const overValidLands = preOver.validMainCount + preOver.validSubCount;
            const optFm = mc.newSimpleForm().setTitle("导入预检: " + f.fileName)
                .setContent(
                    `§7文件总记录: §f${preMerge.totalLands} 块 | 偏好 ${preMerge.prefCount} 条 | 通知 ${preMerge.noticeCount} 人\n` +
                    `§a[增量合并模式] §f可导入主领地 ${preMerge.validMainCount}、子领地 ${preMerge.validSubCount}；跳过冲突 ${preMerge.conflictCount}、异常 ${preMerge.invalidCount}\n` +
                    `§e[全量覆盖模式] §f可导入主领地 ${preOver.validMainCount}、子领地 ${preOver.validSubCount}；同批冲突 ${preOver.conflictCount}、异常 ${preOver.invalidCount}` +
                    (overValidLands === 0 ? "\n§c警告：当前文件无可导入的有效领地记录，已禁用导入执行。" : "")
                );
            const subActions = [];
            if (mergeValidLands > 0 || preMerge.prefCount > 0 || preMerge.noticeCount > 0) {
                optFm.addButton("§a增量合并导入（跳过冲突 + 合并偏好通知）", UI_ICONS.create);
                subActions.push((p2) => {
                    const r = MigrationService.executeImport(f.fileName, "merge", true, p2.xuid, p2.realName);
                    if (!r.ok) p2.tell(PREFIX + "§c导入失败：" + r.error);
                    else {
                        playPlayerSound(p2, "success");
                        p2.tell(PREFIX + `§a导入成功！主领地 ${r.importedMain} 块，子领地 ${r.importedSub} 块，跳过冲突 ${r.skippedConflict}，已预存备份 ${r.preBackupFile}`);
                    }
                    openAdminImportMenu(p2);
                });
            }
            if (overValidLands > 0) {
                optFm.addButton("§c全量覆盖导入（清空本服现有领地后导入）", UI_ICONS.bans);
                subActions.push((p2) => {
                    const r = MigrationService.executeImport(f.fileName, "overwrite", true, p2.xuid, p2.realName);
                    if (!r.ok) p2.tell(PREFIX + "§c导入失败：" + r.error);
                    else {
                        playPlayerSound(p2, "success");
                        p2.tell(PREFIX + `§a导入成功！主领地 ${r.importedMain} 块，子领地 ${r.importedSub} 块，跳过冲突 ${r.skippedConflict}，已预存备份 ${r.preBackupFile}`);
                    }
                    openAdminImportMenu(p2);
                });
            }
            optFm.addDivider();
            optFm.addButton("返回导入列表", UI_ICONS.back);
            subActions.push((p2) => openAdminImportMenu(p2));
            p.sendForm(optFm, (p2, oid) => {
                if (oid === null || oid === undefined) return;
                subActions[oid](p2);
            });
        });
    }
    fm.addDivider();
    fm.addButton("返回管理员面板", UI_ICONS.back);
    actions.push((p) => openAdminMenu(p));

    pl.sendForm(fm, (p, id) => {
        if (id === null || id === undefined) return;
        actions[id](p);
    });
}

function getConfigEditSnapshot() {
    if (File.exists(CONFIG_PATH)) {
        const raw = File.readFrom(CONFIG_PATH);
        if (raw !== null) {
            try {
                const parsed = JSON.parse(raw);
                if (typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)) {
                    mergeMissing(parsed, DEFAULT_CONFIG);
                    return parsed;
                }
            } catch (_e) {}
        }
    }
    return deepClone(config);
}

function openAdminConfigSectionForm(pl, title, fieldDefs, extraValidator, onBack) {
    if (!pl.isOP()) return;
    const curCfg = getConfigEditSnapshot();
    const fm = mc.newCustomForm().setTitle(title);
    for (let i = 0; i < fieldDefs.length; i++) {
        const f = fieldDefs[i];
        const v = f.get(curCfg);
        if (f.type === "bool") {
            fm.addSwitch(f.label, !!v);
        } else {
            fm.addInput(f.label, String(v), String(v));
        }
    }

    pl.sendForm(fm, (p, data) => {
        if (!data) { onBack(p); return; }
        if (!p.isOP()) return;
        const nextCfg = getConfigEditSnapshot();
        for (let i = 0; i < fieldDefs.length; i++) {
            const f = fieldDefs[i];
            if (f.type === "bool") {
                f.set(nextCfg, !!data[i]);
                continue;
            }
            const raw = String(data[i] === undefined || data[i] === null ? "" : data[i]).trim();
            if (!raw) {
                p.tell(PREFIX + "§c配置项 [" + f.label + "] 不能为空");
                onBack(p);
                return;
            }
            const num = Number(raw);
            if (!Number.isFinite(num)) {
                p.tell(PREFIX + "§c配置项 [" + f.label + "] 必须为有效数值");
                onBack(p);
                return;
            }
            if (f.type === "int" && !Number.isInteger(num)) {
                p.tell(PREFIX + "§c配置项 [" + f.label + "] 必须为整数");
                onBack(p);
                return;
            }
            if (f.min !== undefined && num < f.min) {
                p.tell(PREFIX + "§c配置项 [" + f.label + "] 不能小于 " + f.min);
                onBack(p);
                return;
            }
            if (f.max !== undefined && num > f.max) {
                p.tell(PREFIX + "§c配置项 [" + f.label + "] 不能大于 " + f.max);
                onBack(p);
                return;
            }
            f.set(nextCfg, num);
        }

        if (extraValidator) {
            const err = extraValidator(nextCfg);
            if (err) {
                p.tell(PREFIX + "§c" + err);
                onBack(p);
                return;
            }
        }

        const okWrite = File.writeTo(CONFIG_PATH, JSON.stringify(nextCfg, null, 4));
        if (!okWrite) {
            p.tell(PREFIX + "§c写入配置文件失败: " + CONFIG_PATH);
            onBack(p);
            return;
        }
        writeAuditLog(p.xuid, p.realName, "update_global_config", "", title);

        p.sendModalForm(
            "配置文件已写入",
            "全局配置已成功写入 " + CONFIG_PATH + "。\n是否立即重载配置文件使其生效？",
            "立即重载",
            "稍后手动重载",
            (p2, confirm) => {
                if (confirm) {
                    if (loadConfig(true)) {
                        p2.tell(PREFIX + "§a配置文件已立即重载生效！");
                    } else {
                        p2.tell(PREFIX + "§c配置文件重载失败，请检查控制台日志");
                    }
                } else {
                    p2.tell(PREFIX + "§e配置已写入文件，可稍后在管理员面板或执行 /land reload 重载生效。");
                }
                onBack(p2);
            }
        );
    });
}

function buildDimensionConfigFields(dimKey) {
    return [
        { type: "bool", label: "允许在该维度圈地", get: (c) => c.economy.pricing.dimensions[dimKey].enabled, set: (c, v) => { c.economy.pricing.dimensions[dimKey].enabled = v; } },
        { type: "bool", label: "允许 2D 通天彻地领地", get: (c) => c.economy.pricing.dimensions[dimKey].allow2d, set: (c, v) => { c.economy.pricing.dimensions[dimKey].allow2d = v; } },
        { type: "bool", label: "允许 3D 立体空间领地", get: (c) => c.economy.pricing.dimensions[dimKey].allow3d, set: (c, v) => { c.economy.pricing.dimensions[dimKey].allow3d = v; } },
        { type: "float", min: 0, label: "2D 每格面积单价", get: (c) => c.economy.pricing.dimensions[dimKey].price2dPerBlock, set: (c, v) => { c.economy.pricing.dimensions[dimKey].price2dPerBlock = v; } },
        { type: "float", min: 0, label: "3D 面积基础单价", get: (c) => c.economy.pricing.dimensions[dimKey].price3dBaseArea, set: (c, v) => { c.economy.pricing.dimensions[dimKey].price3dBaseArea = v; } },
        { type: "float", min: 0, label: "3D 每格体积单价", get: (c) => c.economy.pricing.dimensions[dimKey].price3dPerVolume, set: (c, v) => { c.economy.pricing.dimensions[dimKey].price3dPerVolume = v; } },
        { type: "int", min: 1, label: "最小 X 边长", get: (c) => c.economy.pricing.dimensions[dimKey].minSizeX, set: (c, v) => { c.economy.pricing.dimensions[dimKey].minSizeX = v; } },
        { type: "int", min: 1, label: "最小 Z 边长", get: (c) => c.economy.pricing.dimensions[dimKey].minSizeZ, set: (c, v) => { c.economy.pricing.dimensions[dimKey].minSizeZ = v; } },
        { type: "int", min: 1, label: "最大 X 边长", get: (c) => c.economy.pricing.dimensions[dimKey].maxSizeX, set: (c, v) => { c.economy.pricing.dimensions[dimKey].maxSizeX = v; } },
        { type: "int", min: 1, label: "最大 Z 边长", get: (c) => c.economy.pricing.dimensions[dimKey].maxSizeZ, set: (c, v) => { c.economy.pricing.dimensions[dimKey].maxSizeZ = v; } },
        { type: "int", min: 1, label: "3D 最小 Y 高度", get: (c) => c.economy.pricing.dimensions[dimKey].minSizeY, set: (c, v) => { c.economy.pricing.dimensions[dimKey].minSizeY = v; } },
        { type: "int", min: 1, label: "3D 最大 Y 高度", get: (c) => c.economy.pricing.dimensions[dimKey].maxSizeY, set: (c, v) => { c.economy.pricing.dimensions[dimKey].maxSizeY = v; } },
        { type: "int", label: "3D 允许最低 Y 坐标", get: (c) => c.economy.pricing.dimensions[dimKey].minYLimit, set: (c, v) => { c.economy.pricing.dimensions[dimKey].minYLimit = v; } },
        { type: "int", label: "3D 允许最高 Y 坐标", get: (c) => c.economy.pricing.dimensions[dimKey].maxYLimit, set: (c, v) => { c.economy.pricing.dimensions[dimKey].maxYLimit = v; } },
        { type: "int", min: 0, label: "出生点禁止圈地半径（0 为不限制）", get: (c) => c.economy.pricing.dimensions[dimKey].spawnProtectRadius, set: (c, v) => { c.economy.pricing.dimensions[dimKey].spawnProtectRadius = v; } }
    ];
}

function validateDimensionConfig(dimKey) {
    return (cfg) => {
        const d = cfg.economy.pricing.dimensions[dimKey];
        if (d.minSizeX > d.maxSizeX) return "最小 X 边长不能大于最大 X 边长";
        if (d.minSizeZ > d.maxSizeZ) return "最小 Z 边长不能大于最大 Z 边长";
        if (d.minSizeY > d.maxSizeY) return "3D 最小 Y 高度不能大于最大 Y 高度";
        if (d.minYLimit > d.maxYLimit) return "3D 最低 Y 坐标不能大于最高 Y 坐标";
        return null;
    };
}

function openAdminDefaultVisitorPermGroupsMenu(pl) {
    if (!pl.isOP()) return;
    const fm = mc.newSimpleForm()
        .setTitle("全局默认访客权限分组")
        .setContent("§7选择权限分组修改新建领地的默认访客权限（true/false 开关）：");
    for (let i = 0; i < PERM_GROUPS.length; i++) {
        fm.addButton(PERM_GROUPS[i].title);
    }
    fm.addButton("返回配置分类");
    pl.sendForm(fm, (p, id) => {
        if (id === null || id === undefined) return;
        if (id >= PERM_GROUPS.length) {
            openAdminConfigMenu(p);
            return;
        }
        const g = PERM_GROUPS[id];
        const fields = g.keys.map((k) => ({
            type: "bool",
            label: PERM_LABELS[k] || k,
            get: (c) => c.defaultVisitorPerms[k],
            set: (c, v) => { c.defaultVisitorPerms[k] = v; }
        }));
        openAdminConfigSectionForm(p, "全局默认访客权限 - " + g.title, fields, null, openAdminDefaultVisitorPermGroupsMenu);
    });
}

function openAdminConfigMenu(pl) {
    if (!pl.isOP()) return;
    const fm = mc.newSimpleForm()
        .setTitle("更改全局配置")
        .setContent("§7请选择要修改的配置分类（开关控制布尔项，文本框修改数值，写入后可立即重载生效）：");

    const sections = [
        {
            label: "1. 全局限制与防侵入设置 (limits)",
            run: (p) => openAdminConfigSectionForm(p, "全局限制与防侵入配置", [
                { type: "bool", label: "OP 绕过模式下免费圈地/扩建 (opFreeBuy)", get: (c) => c.limits.opFreeBuy, set: (c, v) => { c.limits.opFreeBuy = v; } },
                { type: "bool", label: "允许划分内部子领地 (allowSubLands)", get: (c) => c.limits.allowSubLands, set: (c, v) => { c.limits.allowSubLands = v; } },
                { type: "int", min: 1, label: "每人最大领地数量 (maxLandsPerPlayer)", get: (c) => c.limits.maxLandsPerPlayer, set: (c, v) => { c.limits.maxLandsPerPlayer = v; } },
                { type: "int", min: 16, label: "每人最大领地总面积 (maxTotalAreaPerPlayer)", get: (c) => c.limits.maxTotalAreaPerPlayer, set: (c, v) => { c.limits.maxTotalAreaPerPlayer = v; } },
                { type: "int", min: 0, label: "每人最大同时承租子领地数 (maxRentsPerPlayer)", get: (c) => c.limits.maxRentsPerPlayer, set: (c, v) => { c.limits.maxRentsPerPlayer = v; } },
                { type: "int", min: 0, label: "领地最小水平间距 (minHorizontalGap)", get: (c) => c.limits.minHorizontalGap, set: (c, v) => { c.limits.minHorizontalGap = v; } },
                { type: "int", min: 0, label: "3D 领地最小垂直间距 (minVerticalGap)", get: (c) => c.limits.minVerticalGap, set: (c, v) => { c.limits.minVerticalGap = v; } },
                { type: "int", min: 1, label: "领地边缘防种树缓冲格数 (plantIntrusionBuffer)", get: (c) => c.limits.plantIntrusionBuffer, set: (c, v) => { c.limits.plantIntrusionBuffer = v; } },
                { type: "int", min: 0, label: "单块主领地最大子领地数量 (maxSubLandsPerLand)", get: (c) => c.limits.maxSubLandsPerLand, set: (c, v) => { c.limits.maxSubLandsPerLand = v; } },
                { type: "int", min: 1, label: "子领地最小边长格数 (minSubLandSide)", get: (c) => c.limits.minSubLandSide, set: (c, v) => { c.limits.minSubLandSide = v; } },
                { type: "int", min: 0, label: "划分子领地固定手续费 (subLandCreateFee)", get: (c) => c.limits.subLandCreateFee, set: (c, v) => { c.limits.subLandCreateFee = v; } },
                { type: "int", min: 2, label: "领地名称最大长度 (maxLandNameLength)", get: (c) => c.limits.maxLandNameLength, set: (c, v) => { c.limits.maxLandNameLength = v; } },
                { type: "int", min: 2, label: "欢迎/离开提示语最大长度 (maxWelcomeLength)", get: (c) => c.limits.maxWelcomeLength, set: (c, v) => { c.limits.maxWelcomeLength = v; } }
            ], null, openAdminConfigMenu)
        },
        {
            label: "2. 经济全局计价系数 (economy.pricing)",
            run: (p) => openAdminConfigSectionForm(p, "经济全局计价系数", [
                { type: "float", min: 0, max: 1, label: "放弃/缩减退款比例 0~1 (refundRate)", get: (c) => c.economy.pricing.refundRate, set: (c, v) => { c.economy.pricing.refundRate = v; } },
                { type: "float", min: 0, label: "多块领地阶梯递增费率 (tierStepRate)", get: (c) => c.economy.pricing.tierStepRate, set: (c, v) => { c.economy.pricing.tierStepRate = v; } }
            ], null, openAdminConfigMenu)
        },
        {
            label: "3. 维度圈地与定价 - 主世界 (维度 0)",
            run: (p) => openAdminConfigSectionForm(p, "主世界 (0) 圈地与定价", buildDimensionConfigFields("0"), validateDimensionConfig("0"), openAdminConfigMenu)
        },
        {
            label: "4. 维度圈地与定价 - 下界 (维度 1)",
            run: (p) => openAdminConfigSectionForm(p, "下界 (1) 圈地与定价", buildDimensionConfigFields("1"), validateDimensionConfig("1"), openAdminConfigMenu)
        },
        {
            label: "5. 维度圈地与定价 - 末地 (维度 2)",
            run: (p) => openAdminConfigSectionForm(p, "末地 (2) 圈地与定价", buildDimensionConfigFields("2"), validateDimensionConfig("2"), openAdminConfigMenu)
        },
        {
            label: "6. 选点粒子、音效、移动提示与日志设置",
            run: (p) => openAdminConfigSectionForm(p, "选点、音效、移动检测与日志配置", [
                { type: "bool", label: "允许潜行持工具快捷选点 (sneakQuickSelect)", get: (c) => c.selection.sneakQuickSelect, set: (c, v) => { c.selection.sneakQuickSelect = v; } },
                { type: "bool", label: "启用领地操作音效反馈 (sound.enabled)", get: (c) => c.sound.enabled, set: (c, v) => { c.sound.enabled = v; } },
                { type: "bool", label: "启用进出领地物品栏上方提示 (showActionBar)", get: (c) => c.movement.showActionBar, set: (c, v) => { c.movement.showActionBar = v; } },
                { type: "bool", label: "记录经济流水 CSV (economyCsv)", get: (c) => c.auditLog.economyCsv, set: (c, v) => { c.auditLog.economyCsv = v; } },
                { type: "bool", label: "记录管理审计 CSV (auditCsv)", get: (c) => c.auditLog.auditCsv, set: (c, v) => { c.auditLog.auditCsv = v; } },
                { type: "int", min: 1, label: "边界粒子预览持续秒数 (previewDurationSeconds)", get: (c) => c.selection.previewDurationSeconds, set: (c, v) => { c.selection.previewDurationSeconds = v; } },
                { type: "int", min: 300, label: "边界粒子刷新间隔毫秒 (previewIntervalMs)", get: (c) => c.selection.previewIntervalMs, set: (c, v) => { c.selection.previewIntervalMs = v; } },
                { type: "int", min: 16, label: "单次渲染最大粒子点数 (maxParticlePoints)", get: (c) => c.selection.maxParticlePoints, set: (c, v) => { c.selection.maxParticlePoints = v; } },
                { type: "int", min: 250, label: "玩家进出领地检测间隔毫秒 (checkIntervalMs)", get: (c) => c.movement.checkIntervalMs, set: (c, v) => { c.movement.checkIntervalMs = v; } },
                { type: "int", min: 0, label: "无权限提示冷却毫秒 (denyHintCooldownMs)", get: (c) => c.movement.denyHintCooldownMs, set: (c, v) => { c.movement.denyHintCooldownMs = v; } }
            ], null, openAdminConfigMenu)
        },
        {
            label: "7. 高频事件监听器总开关 (guards)",
            run: (p) => openAdminConfigSectionForm(p, "高频事件监听器总开关", [
                { type: "bool", label: "拦截跨界活塞推拉 (antiCrossPiston)", get: (c) => c.guards.antiCrossPiston, set: (c, v) => { c.guards.antiCrossPiston = v; } },
                { type: "bool", label: "启用单领地允许活塞推动开关检查 (pistonPush)", get: (c) => c.guards.pistonPush, set: (c, v) => { c.guards.pistonPush = v; } },
                { type: "bool", label: "启用单领地允许红石信号传递开关检查 (redstoneUpdate)", get: (c) => c.guards.redstoneUpdate, set: (c, v) => { c.guards.redstoneUpdate = v; } },
                { type: "bool", label: "拦截跨界液体流入 (antiCrossLiquid)", get: (c) => c.guards.antiCrossLiquid, set: (c, v) => { c.guards.antiCrossLiquid = v; } },
                { type: "bool", label: "拦截跨界漏斗吸吐 (antiCrossHopper)", get: (c) => c.guards.antiCrossHopper, set: (c, v) => { c.guards.antiCrossHopper = v; } },
                { type: "bool", label: "启用领地边缘 5 格防种树 (antiEdgePlantIntrusion)", get: (c) => c.guards.antiEdgePlantIntrusion, set: (c, v) => { c.guards.antiEdgePlantIntrusion = v; } },
                { type: "bool", label: "拦截未授权踩踏压力板 (stepOnPressurePlate)", get: (c) => c.guards.stepOnPressurePlate, set: (c, v) => { c.guards.stepOnPressurePlate = v; } },
                { type: "bool", label: "拦截领地内发射弹射物 (spawnProjectile)", get: (c) => c.guards.spawnProjectile, set: (c, v) => { c.guards.spawnProjectile = v; } },
                { type: "bool", label: "启用领地内自然刷怪检查 (mobTrySpawn)", get: (c) => c.guards.mobTrySpawn, set: (c, v) => { c.guards.mobTrySpawn = v; } }
            ], null, openAdminConfigMenu)
        },
        {
            label: "8. 新领地默认环境防熊开关 (defaultEnvFlags)",
            run: (p) => openAdminConfigSectionForm(
                p,
                "新建领地默认环境防熊规则",
                Object.keys(ENV_LABELS).map((k) => ({
                    type: "bool",
                    label: ENV_LABELS[k],
                    get: (c) => c.defaultEnvFlags[k],
                    set: (c, v) => { c.defaultEnvFlags[k] = v; }
                })),
                null,
                openAdminConfigMenu
            )
        },
        {
            label: "9. 新领地默认访客权限 (defaultVisitorPerms)",
            run: (p) => openAdminDefaultVisitorPermGroupsMenu(p)
        },
        {
            label: "10. 维护税、死号回收与买卖租赁市场设置",
            run: (p) => openAdminConfigSectionForm(p, "维护税、死号回收与市场租赁设置", [
                { type: "bool", label: "开启主领地交易市场 (market.enabled)", get: (c) => c.market.enabled, set: (c, v) => { c.market.enabled = v; } },
                { type: "bool", label: "开启子领地租赁功能 (market.rentEnabled)", get: (c) => c.market.rentEnabled, set: (c, v) => { c.market.rentEnabled = v; } },
                { type: "bool", label: "开启周期维护税 (upkeepEnabled)", get: (c) => c.economy.billing.upkeepEnabled, set: (c, v) => { c.economy.billing.upkeepEnabled = v; } },
                { type: "bool", label: "欠费宽限期满后自动回收领地 (autoDeleteAfterGrace)", get: (c) => c.economy.billing.autoDeleteAfterGrace, set: (c, v) => { c.economy.billing.autoDeleteAfterGrace = v; } },
                { type: "float", min: 0, max: 1, label: "主领地交易成交税率 0~1 (saleTaxRate)", get: (c) => c.market.saleTaxRate, set: (c, v) => { c.market.saleTaxRate = v; } },
                { type: "float", min: 0, max: 1, label: "子领地租赁成交税率 0~1 (rentTaxRate)", get: (c) => c.market.rentTaxRate, set: (c, v) => { c.market.rentTaxRate = v; } },
                { type: "int", min: 1, label: "子领地最短单期租赁小时 (minRentCycleHours)", get: (c) => c.market.minRentCycleHours, set: (c, v) => { c.market.minRentCycleHours = v; } },
                { type: "int", min: 1, label: "子领地最长单期租赁小时 (maxRentCycleHours)", get: (c) => c.market.maxRentCycleHours, set: (c, v) => { c.market.maxRentCycleHours = v; } },
                { type: "int", min: 1, label: "维护税计费周期（小时 upkeepCycleHours）", get: (c) => c.economy.billing.upkeepCycleHours, set: (c, v) => { c.economy.billing.upkeepCycleHours = v; } },
                { type: "float", min: 0, label: "2D 领地每格面积维护税 (upkeepRatePerBlock2d)", get: (c) => c.economy.billing.upkeepRatePerBlock2d, set: (c, v) => { c.economy.billing.upkeepRatePerBlock2d = v; } },
                { type: "float", min: 0, label: "3D 领地每格体积维护税 (upkeepRatePerVolume3d)", get: (c) => c.economy.billing.upkeepRatePerVolume3d, set: (c, v) => { c.economy.billing.upkeepRatePerVolume3d = v; } },
                { type: "int", min: 1, label: "欠费冻结宽限期（小时 gracePeriodHours）", get: (c) => c.economy.billing.gracePeriodHours, set: (c, v) => { c.economy.billing.gracePeriodHours = v; } },
                { type: "int", min: 0, label: "长期离线自动回收天数（0 为关闭 inactiveCleanupDays）", get: (c) => c.economy.billing.inactiveCleanupDays, set: (c, v) => { c.economy.billing.inactiveCleanupDays = v; } },
                { type: "int", min: 10, label: "维护税、租约与回收巡检间隔秒数 (checkIntervalSeconds)", get: (c) => c.economy.billing.checkIntervalSeconds, set: (c, v) => { c.economy.billing.checkIntervalSeconds = v; } }
            ], (cfg) => {
                if (cfg.market.minRentCycleHours > cfg.market.maxRentCycleHours) {
                    return "最短单期租赁小时数不能大于最长单期租赁小时数";
                }
                return null;
            }, openAdminConfigMenu)
        },
        {
            label: "11. WebHub 网页端集成与地图隐私设置 (webhub)",
            run: (p) => openAdminConfigSectionForm(p, "WebHub 网页端集成设置", [
                { type: "bool", label: "启用 WebHub 软接入 (webhub.enabled)", get: (c) => c.webhub.enabled, set: (c, v) => { c.webhub.enabled = v; } },
                { type: "bool", label: "向 WebHub 推送站内通知 (notifyEnabled)", get: (c) => c.webhub.notifyEnabled, set: (c, v) => { c.webhub.notifyEnabled = v; } },
                { type: "bool", label: "允许玩家在网页端执行远程操作 (allowRemoteActions)", get: (c) => c.webhub.allowRemoteActions, set: (c, v) => { c.webhub.allowRemoteActions = v; } },
                { type: "int", min: 0, max: 256, label: "玩家局部地图邻域隐私半径（格，0 为关闭周边显示）", get: (c) => c.webhub.playerMapNearbyRadius, set: (c, v) => { c.webhub.playerMapNearbyRadius = v; } }
            ], null, openAdminConfigMenu)
        },
        {
            label: "12. 自动备份与恢复保留策略 (backup)",
            run: (p) => openAdminConfigSectionForm(p, "自动备份策略设置", [
                { type: "bool", label: "启用定时自动备份 (backup.enabled)", get: (c) => c.backup.enabled, set: (c, v) => { c.backup.enabled = v; } },
                { type: "bool", label: "仅在数据发生变更时才执行定时备份 (onlyWhenDirty)", get: (c) => c.backup.onlyWhenDirty, set: (c, v) => { c.backup.onlyWhenDirty = v; } },
                { type: "bool", label: "开服加载完成时自动创建一个启动快照 (backupOnStartup)", get: (c) => c.backup.backupOnStartup, set: (c, v) => { c.backup.backupOnStartup = v; } },
                { type: "int", min: 1, max: 720, label: "自动备份时间间隔（小时 autoIntervalHours）", get: (c) => c.backup.autoIntervalHours, set: (c, v) => { c.backup.autoIntervalHours = v; } },
                { type: "int", min: 3, max: 200, label: "最多保留的常规备份数量（maxKeepCount，保护快照独立至少保留 5 份）", get: (c) => c.backup.maxKeepCount, set: (c, v) => { c.backup.maxKeepCount = v; } }
            ], null, openAdminConfigMenu)
        }
    ];

    for (let i = 0; i < sections.length; i++) {
        fm.addButton(sections[i].label);
    }
    fm.addButton("返回管理员面板");

    pl.sendForm(fm, (p, id) => {
        if (id === null || id === undefined) return;
        if (id >= sections.length) {
            openAdminMenu(p);
            return;
        }
        sections[id].run(p);
    });
}

function openAdminSearchForm(pl) {
    const fm = mc.newCustomForm().setTitle("检索全服领地");
    fm.addInput("输入玩家名、领地名或 ID（留空列出前 30 块）", "关键词", "");
    pl.sendForm(fm, (p, res) => {
        if (!res) { openAdminMenu(p); return; }
        const kw = (res[0] || "").trim().toLowerCase();
        const matches = [];
        landsById.forEach((l) => {
            if (matches.length >= 30) return;
            if (!kw || l.id.toLowerCase().indexOf(kw) !== -1 || l.name.toLowerCase().indexOf(kw) !== -1 || (!l.isSystem && l.owner.name.toLowerCase().indexOf(kw) !== -1)) {
                matches.push(l);
            }
        });
        const lfm = mc.newSimpleForm().setTitle("检索结果 (" + matches.length + ")");
        for (let i = 0; i < matches.length; i++) {
            const l = matches[i];
            lfm.addButton(`${l.name} [${l.id}]\n${l.isSystem ? "系统" : l.owner.name} | ${getDimName(l.dimid)}`);
        }
        lfm.addButton("返回");
        p.sendForm(lfm, (p2, id) => {
            if (id === null || id === undefined) return;
            if (id >= matches.length) { openAdminMenu(p2); return; }
            openAdminLandActionMenu(p2, matches[id].id);
        });
    });
}

function openAdminLandActionMenu(pl, landId) {
    const land = landsById.get(landId);
    if (!land) return;
    const fm = mc.newSimpleForm().setTitle("管理全服领地: " + land.id).setContent(formatLandSummary(land));
    const actions = [];
    fm.addButton("传送至该领地");
    actions.push((p) => p.teleport(land.meta.tp.x, land.meta.tp.y, land.meta.tp.z, land.meta.tp.dimid));
    fm.addButton("进入完整管理面板");
    actions.push((p) => openLandManageMenu(p, land.id));
    if (isLandRented(land)) {
        fm.addButton("§e强制终止当前租约");
        actions.push((p) => {
            const latest = landsById.get(landId);
            if (!latest) return;
            const r = terminateLease(p.xuid, p.realName, latest, "admin_force_terminate");
            if (!r.ok) p.tell(PREFIX + "§c" + r.error);
            else p.tell(PREFIX + "§a已强制终止领地 [" + latest.name + "] 的租约");
            openAdminLandActionMenu(p, landId);
        });
    }
    fm.addButton("强制过户给其他玩家");
    actions.push((p) => openTransferForm(p, land.id, true));
    fm.addButton("§c强制删除该领地（不退款）");
    actions.push((p) => confirmAbandonLand(p, land.id, true));
    fm.addButton("返回");
    actions.push((p) => openAdminMenu(p));
    pl.sendForm(fm, (p, id) => {
        if (id === null || id === undefined) return;
        actions[id](p);
    });
}

const MOVE_EVENT_TYPES = new Set(["land_enter", "land_leave"]);
const LIFECYCLE_EVENT_TYPES = new Set([
    "land_create", "subland_create", "land_delete", "land_resize",
    "land_transfer", "land_member_change", "land_market_change",
    "land_freeze_change", "land_update"
]);
const externalEventListeners = new Map();
let moveListenerCount = 0;
let lifecycleListenerCount = 0;

function isValidEventType(eventType) {
    return eventType === "*" || eventType === "move" || eventType === "lifecycle" ||
        MOVE_EVENT_TYPES.has(eventType) || LIFECYCLE_EVENT_TYPES.has(eventType);
}

function refreshListenerCounters() {
    let moveCnt = 0;
    let lifeCnt = 0;
    externalEventListeners.forEach((arr, type) => {
        const len = arr.length;
        if (len === 0) return;
        if (type === "*" || type === "move" || MOVE_EVENT_TYPES.has(type)) {
            moveCnt += len;
        }
        if (type === "*" || type === "lifecycle" || LIFECYCLE_EVENT_TYPES.has(type)) {
            lifeCnt += len;
        }
    });
    moveListenerCount = moveCnt;
    lifecycleListenerCount = lifeCnt;
}

function registerExternalListener(eventType, namespace, callbackName) {
    const ev = String(eventType || "").trim();
    const ns = String(namespace || "").trim();
    const cb = String(callbackName || "").trim();
    if (!isValidEventType(ev) || !ns || !cb) return false;
    let list = externalEventListeners.get(ev);
    if (!list) {
        list = [];
        externalEventListeners.set(ev, list);
    }
    const resolvedFn = ll.hasExported(ns, cb) ? ll.imports(ns, cb) : null;
    for (let i = 0; i < list.length; i++) {
        if (list[i].namespace === ns && list[i].callbackName === cb) {
            if (resolvedFn) list[i].fn = resolvedFn;
            return true;
        }
    }
    list.push({ namespace: ns, callbackName: cb, fn: resolvedFn });
    refreshListenerCounters();
    return true;
}

function unregisterExternalListener(eventType, namespace, callbackName) {
    const ev = String(eventType || "").trim();
    const ns = String(namespace || "").trim();
    const cb = String(callbackName || "").trim();
    if (!ns || !cb) return false;
    let removed = 0;
    if (!ev || ev === "*") {
        externalEventListeners.forEach((list, key) => {
            const next = list.filter((e) => {
                const match = e.namespace === ns && e.callbackName === cb;
                if (match) removed++;
                return !match;
            });
            if (next.length === 0) externalEventListeners.delete(key);
            else if (next.length !== list.length) externalEventListeners.set(key, next);
        });
    } else {
        const list = externalEventListeners.get(ev);
        if (list) {
            const next = list.filter((e) => {
                const match = e.namespace === ns && e.callbackName === cb;
                if (match) removed++;
                return !match;
            });
            if (next.length === 0) externalEventListeners.delete(ev);
            else if (next.length !== list.length) externalEventListeners.set(ev, next);
        }
    }
    if (removed > 0) refreshListenerCounters();
    return removed > 0;
}

function dispatchEventToBuckets(buckets, payload) {
    const visited = new Set();
    for (let i = 0; i < buckets.length; i++) {
        const list = externalEventListeners.get(buckets[i]);
        if (!list || list.length === 0) continue;
        const snapshot = list.slice();
        for (let j = 0; j < snapshot.length; j++) {
            const entry = snapshot[j];
            const dedupKey = entry.namespace + "\0" + entry.callbackName;
            if (visited.has(dedupKey)) continue;
            visited.add(dedupKey);
            if (!entry.fn) {
                if (ll.hasExported(entry.namespace, entry.callbackName)) {
                    entry.fn = ll.imports(entry.namespace, entry.callbackName);
                } else {
                    continue;
                }
            }
            entry.fn(payload);
        }
    }
}

function emitPlayerLandTransition(pl, oldLand, newLand, bp) {
    if (moveListenerCount === 0) return;
    const oldSummary = serializeLandSummary(oldLand);
    const newSummary = serializeLandSummary(newLand);
    const ts = Date.now();
    const baseXuid = pl.xuid;
    const baseUuid = pl.uuid;
    const baseName = pl.realName;
    if (oldLand) {
        dispatchEventToBuckets(["land_leave", "move", "*"], {
            event: "land_leave",
            xuid: baseXuid,
            uuid: baseUuid,
            playerName: baseName,
            dimid: bp.dimid,
            x: bp.x,
            y: bp.y,
            z: bp.z,
            timestamp: ts,
            landId: oldLand.id,
            land: oldSummary,
            fromLand: oldSummary,
            toLand: newSummary
        });
    }
    if (newLand) {
        dispatchEventToBuckets(["land_enter", "move", "*"], {
            event: "land_enter",
            xuid: baseXuid,
            uuid: baseUuid,
            playerName: baseName,
            dimid: bp.dimid,
            x: bp.x,
            y: bp.y,
            z: bp.z,
            timestamp: ts,
            landId: newLand.id,
            land: newSummary,
            role: resolveRole(newLand, baseXuid),
            fromLand: oldSummary,
            toLand: newSummary
        });
    }
}

function emitLandLifecycleEvent(eventType, land, actorXuid, actorName, extra) {
    if (lifecycleListenerCount === 0) return;
    dispatchEventToBuckets([eventType, "lifecycle", "*"], {
        event: eventType,
        timestamp: Date.now(),
        actorXuid: actorXuid || "SYSTEM",
        actorName: actorName || "SYSTEM",
        landId: land ? land.id : null,
        land: serializeLandSummary(land),
        detail: extra || {}
    });
}

function isTrustedRole(role) {
    return role === "owner" || role === "tenant" || role === "admin" || role === "member";
}

function serializeLandSummary(land) {
    if (!land) return null;
    return {
        id: land.id,
        name: land.name,
        mode: land.mode,
        isSystem: land.isSystem,
        parentId: land.parentId,
        dimid: land.dimid,
        bounds: deepClone(land.bounds),
        owner: deepClone(land.owner),
        isPublic: !!land.meta.isPublic,
        tp: deepClone(land.meta.tp),
        billingModel: land.billing.model,
        frozen: isLandFrozen(land),
        marketStatus: land.market.status,
        marketPrice: land.market.price,
        rentTenant: land.market.tenant ? deepClone(land.market.tenant) : null,
        rentExpireAt: land.market.rentExpireAt || null,
        rentCycleSeconds: land.market.rentCycleSeconds || 0
    };
}

ll.exports((dimid, x, y, z) => {
    return serializeLandSummary(getLandAt(dimid, x, y, z));
}, PLUGIN_NAME, "getLandAt");

ll.exports((landId) => {
    return serializeLandSummary(landsById.get(landId) || null);
}, PLUGIN_NAME, "getLandById");

ll.exports((parentId) => {
    return getSubLandsOf(parentId).map(serializeLandSummary);
}, PLUGIN_NAME, "getSubLands");

ll.exports(() => {
    const out = [];
    landsById.forEach((l) => {
        if (l.parentId === null && l.market.status === "for_sale") out.push(serializeLandSummary(l));
    });
    return out;
}, PLUGIN_NAME, "getMarketLands");

ll.exports(() => {
    const out = [];
    landsById.forEach((l) => {
        if (l.parentId !== null && l.market.status === "for_rent") out.push(serializeLandSummary(l));
    });
    return out;
}, PLUGIN_NAME, "getRentMarketLands");

ll.exports((xuid) => {
    const rented = landsByTenant.get(xuid);
    const out = [];
    if (rented) {
        rented.forEach((id) => out.push(serializeLandSummary(landsById.get(id))));
    }
    return out;
}, PLUGIN_NAME, "getPlayerRents");

ll.exports((xuid) => {
    const owned = landsByOwner.get(xuid);
    const out = [];
    if (owned) {
        owned.forEach((id) => out.push(serializeLandSummary(landsById.get(id))));
    }
    return out;
}, PLUGIN_NAME, "getPlayerLands");

ll.exports((xuid, dimid, x, y, z, permKey) => {
    const land = getLandAt(dimid, x, y, z);
    if (!land) return true;
    return hasLandPerm(land, xuid, permKey);
}, PLUGIN_NAME, "hasPerm");

ll.exports((dimid, x, y, z, radius, flagKey) => {
    return hasProtectedLandInRadius(dimid, { x: x, y: y, z: z }, radius, flagKey || "antiExplode");
}, PLUGIN_NAME, "isProtectedInRadius");

ll.exports((xuid, mode, dimid, bounds) => {
    return PricingEngine.quoteCreate(xuid, mode, dimid, bounds, false);
}, PLUGIN_NAME, "getEconomyQuote");

ll.exports(() => {
    const out = [];
    landsById.forEach((l) => out.push(serializeLandSummary(l)));
    return out;
}, PLUGIN_NAME, "getAllLands");

ll.exports((xuid) => {
    const memberSet = landsByMember.get(xuid);
    const out = [];
    if (memberSet) {
        memberSet.forEach((id) => {
            const l = landsById.get(id);
            if (l) out.push(serializeLandSummary(l));
        });
    }
    return out;
}, PLUGIN_NAME, "getPlayerTrustedLands");

ll.exports((xuid) => {
    if (!xuid) return null;
    const cache = playerMoveCache.get(xuid);
    if (cache) {
        return serializeLandSummary(cache.landId ? (landsById.get(cache.landId) || null) : null);
    }
    const pl = mc.getPlayer(xuid);
    if (!pl || pl.isSimulatedPlayer()) return null;
    return serializeLandSummary(getLandAtPos(pl.blockPos));
}, PLUGIN_NAME, "getPlayerCurrentLand");

ll.exports((xuid, landId) => {
    const land = landsById.get(landId);
    if (!land) return null;
    return resolveRole(land, xuid);
}, PLUGIN_NAME, "getPlayerRole");

ll.exports((xuid, dimid, x, y, z) => {
    const land = getLandAt(dimid, x, y, z);
    if (!land) return null;
    return resolveRole(land, xuid);
}, PLUGIN_NAME, "getPlayerRoleAt");

ll.exports((xuid, landId) => {
    const land = landsById.get(landId);
    if (!land) return false;
    return isTrustedRole(resolveRole(land, xuid));
}, PLUGIN_NAME, "isTrustedMember");

ll.exports((xuid, dimid, x, y, z) => {
    const land = getLandAt(dimid, x, y, z);
    if (!land) return false;
    return isTrustedRole(resolveRole(land, xuid));
}, PLUGIN_NAME, "isTrustedMemberAt");

ll.exports((xuid, landId) => {
    const land = landsById.get(landId);
    if (!land) return false;
    return resolveRole(land, xuid) === "owner";
}, PLUGIN_NAME, "isLandOwner");

ll.exports((xuid, landId) => {
    const land = landsById.get(landId);
    if (!land) return false;
    return isManagerRole(resolveRole(land, xuid)) || opBypassXuids.has(xuid);
}, PLUGIN_NAME, "isLandManager");

ll.exports((xuid, landId) => {
    const land = landsById.get(landId);
    if (!land) return false;
    return resolveRole(land, xuid) === "banned";
}, PLUGIN_NAME, "isPlayerBanned");

ll.exports((xuid, landId, permKey) => {
    const land = landsById.get(landId);
    if (!land) return false;
    return hasLandPerm(land, xuid, permKey);
}, PLUGIN_NAME, "hasLandPermById");

ll.exports((landId) => {
    const land = landsById.get(landId);
    if (!land) return null;
    return {
        id: land.id,
        name: land.name,
        isSystem: !!land.isSystem,
        owner: deepClone(land.owner),
        tenant: land.market.tenant ? deepClone(land.market.tenant) : null,
        admins: land.admins.slice(),
        members: deepClone(land.members),
        bans: deepClone(land.bans)
    };
}, PLUGIN_NAME, "getLandMembers");

ll.exports((dimid, mode, bounds, ignoreLandId) => {
    return serializeLandSummary(findOverlap(dimid, mode, bounds, ignoreLandId || null));
}, PLUGIN_NAME, "checkOverlap");

ll.exports((eventType, namespace, callbackName) => {
    return registerExternalListener(eventType, namespace, callbackName);
}, PLUGIN_NAME, "registerEventListener");

ll.exports((eventType, namespace, callbackName) => {
    return unregisterExternalListener(eventType, namespace, callbackName);
}, PLUGIN_NAME, "unregisterEventListener");

ll.exports((namespace, callbackName) => {
    return registerExternalListener("move", namespace, callbackName);
}, PLUGIN_NAME, "onPlayerEnterLeave");

ll.exports((namespace, callbackName) => {
    return unregisterExternalListener("move", namespace, callbackName);
}, PLUGIN_NAME, "offPlayerEnterLeave");

ll.exports((namespace, callbackName) => {
    return registerExternalListener("lifecycle", namespace, callbackName);
}, PLUGIN_NAME, "onLandLifecycle");

ll.exports((namespace, callbackName) => {
    return unregisterExternalListener("lifecycle", namespace, callbackName);
}, PLUGIN_NAME, "offLandLifecycle");

const WEB_DIR = DIR_PATH + "/web";
let webhubRetryTimer = null;
let webhubRetryCount = 0;
let webhubRegistered = false;

function webhubErr(status, msg) {
    return { status: status, body: { ok: false, error: msg } };
}

function normalizeWebHubPath(pathStr) {
    return String(pathStr || "").replace(/^\/+/, "");
}

function checkWebHubPerm(account, allowRoles) {
    if (!account || !account.role) return false;
    return allowRoles.indexOf(account.role) !== -1;
}

function canWebHubManageLand(account, land) {
    if (account.role === "admin") return true;
    if (!account.xuid) return false;
    return isManagerRole(resolveRole(land, account.xuid));
}

function canWebHubOwnOrLandlordAccess(account, land) {
    if (account.role === "admin") return true;
    if (!account.xuid) return false;
    if (!land.isSystem && land.owner.xuid === account.xuid) return true;
    if (land.parentId !== null && !isSpecialSubLand(land)) {
        const parent = landsById.get(land.parentId);
        if (parent && !parent.isSystem && parent.owner.xuid === account.xuid) return true;
    }
    return false;
}

function serializeMapLand(land, relation) {
    const subs = land.parentId === null ? getSubLandsOf(land.id) : [];
    const { cfg } = EconomyAdapter.resolveCurrency(land.market.currency || config.economy.billing.marketCurrency);
    return {
        id: land.id,
        name: land.name,
        mode: land.mode,
        dimid: land.dimid,
        dimName: getDimName(land.dimid),
        parentId: land.parentId,
        isSystem: land.isSystem,
        ownerName: land.isSystem ? "系统" : land.owner.name,
        ownerXuid: land.isSystem ? "" : land.owner.xuid,
        bounds: deepClone(land.bounds),
        tp: deepClone(land.meta.tp),
        enterMsg: land.meta.welcomeMsg || "",
        leaveMsg: land.meta.leaveMsg || "",
        isPublic: !!land.meta.isPublic,
        frozen: isLandFrozen(land),
        marketStatus: land.market.status,
        marketPrice: land.market.price,
        marketUnit: cfg.unitName,
        rentCycleHours: land.market.rentCycleSeconds ? Math.round((land.market.rentCycleSeconds / 3600) * 10) / 10 : 0,
        tenantXuid: land.market.tenant ? land.market.tenant.xuid : "",
        tenantName: land.market.tenant ? land.market.tenant.name : "",
        rentExpireAt: land.market.rentExpireAt || null,
        autoRenew: !!land.market.autoRenew,
        allowRenew: land.market.allowRenew !== false,
        relistOnExpire: land.market.relistOnExpire !== false,
        subCount: subs.length,
        memberCount: Object.keys(land.members).length,
        adminCount: land.admins.length,
        admins: land.admins.map((ax) => ({ xuid: ax, name: data.xuid2name(ax) || ax })),
        members: Object.keys(land.members).map((mx) => ({ xuid: mx, name: land.members[mx].name || mx })),
        upkeepAmount: (land.parentId === null && !land.isSystem) ? BillingService.calcUpkeepAmount(land) : 0,
        relation: relation,
        private: false
    };
}

function serializePublicNeighborLand(land, relation) {
    const { cfg } = EconomyAdapter.resolveCurrency(land.market.currency || config.economy.billing.marketCurrency);
    return {
        id: land.id,
        name: land.name,
        mode: land.mode,
        dimid: land.dimid,
        dimName: getDimName(land.dimid),
        parentId: land.parentId,
        isSystem: land.isSystem,
        ownerName: land.isSystem ? "系统" : land.owner.name,
        bounds: deepClone(land.bounds),
        tp: deepClone(land.meta.tp),
        isPublic: !!land.meta.isPublic,
        frozen: isLandFrozen(land),
        marketStatus: land.market.status,
        marketPrice: land.market.price,
        marketUnit: cfg.unitName,
        rentCycleHours: land.market.rentCycleSeconds ? Math.round((land.market.rentCycleSeconds / 3600) * 10) / 10 : 0,
        relation: relation,
        private: false
    };
}

function collectPlayerRelatedLandIds(xuid) {
    const related = new Map();
    const owned = landsByOwner.get(xuid);
    if (owned) {
        owned.forEach((id) => related.set(id, "own"));
    }
    const rented = landsByTenant.get(xuid);
    if (rented) {
        rented.forEach((id) => {
            if (!related.has(id)) related.set(id, "rented");
        });
    }
    const trusted = landsByMember.get(xuid);
    if (trusted) {
        trusted.forEach((id) => {
            if (!related.has(id)) related.set(id, "trusted");
        });
    }
    return related;
}

function buildPlayerOverviewData(xuid) {
    const related = collectPlayerRelatedLandIds(xuid);
    const ownedLands = [];
    const rentedLands = [];
    const trustedLands = [];
    related.forEach((rel, id) => {
        const l = landsById.get(id);
        const dto = serializeMapLand(l, rel);
        if (rel === "own") ownedLands.push(dto);
        else if (rel === "rented") rentedLands.push(dto);
        else trustedLands.push(dto);
    });
    const notices = readOfflineNotices(xuid);
    return {
        xuid: xuid,
        ownedLands: ownedLands,
        rentedLands: rentedLands,
        trustedLands: trustedLands,
        notices: notices,
        presets: VISITOR_PERM_PRESETS.map((p) => ({
            key: p.id,
            label: p.title,
            desc: p.desc
        })),
        settings: {
            allowRemoteActions: !!config.webhub.allowRemoteActions,
            playerMapNearbyRadius: Math.max(0, Number(config.webhub.playerMapNearbyRadius || 0)),
            maxLands: config.limits.maxLandsPerPlayer,
            maxRents: config.limits.maxRentsPerPlayer
        }
    };
}

function buildPlayerLocalMapData(xuid, query) {
    const q = query || {};
    const related = collectPlayerRelatedLandIds(xuid);
    const selectorLands = [];
    related.forEach((rel, id) => {
        const l = landsById.get(id);
        selectorLands.push({
            id: l.id,
            name: l.name,
            dimid: l.dimid,
            dimName: getDimName(l.dimid),
            mode: l.mode,
            parentId: l.parentId,
            relation: rel
        });
    });

    const requestedFocusId = String(q.focusLandId || "").trim();
    let focusLand = requestedFocusId && related.has(requestedFocusId) ? landsById.get(requestedFocusId) : null;
    if (!focusLand && selectorLands.length > 0) {
        focusLand = landsById.get(selectorLands[0].id);
    }

    const radius = Math.max(0, Number(config.webhub.playerMapNearbyRadius || 0));
    const targetDimid = focusLand ? focusLand.dimid : Number(q.dimid || 0);

    const includedIds = new Set();
    const mapLands = [];

    related.forEach((rel, id) => {
        const l = landsById.get(id);
        if (l.dimid !== targetDimid) return;
        if (!includedIds.has(l.id)) {
            includedIds.add(l.id);
            mapLands.push(serializeMapLand(l, rel));
        }
        if (rel === "own" && l.parentId === null) {
            const subs = getSubLandsOf(l.id);
            for (let i = 0; i < subs.length; i++) {
                const sub = subs[i];
                if (!includedIds.has(sub.id)) {
                    includedIds.add(sub.id);
                    mapLands.push(serializeMapLand(sub, isLandRented(sub) ? "own_sub_rented" : "own_sub"));
                }
            }
        }

        if (rel === "rented" && l.parentId !== null) {
            const parent = landsById.get(l.parentId);
            if (!includedIds.has(parent.id)) {
                includedIds.add(parent.id);
                mapLands.push({
                    id: parent.id,
                    name: parent.name,
                    mode: parent.mode,
                    dimid: parent.dimid,
                    dimName: getDimName(parent.dimid),
                    parentId: null,
                    isSystem: parent.isSystem,
                    ownerName: parent.isSystem ? "系统" : parent.owner.name,
                    bounds: deepClone(parent.bounds),
                    isPublic: !!parent.meta.isPublic,
                    relation: "landlord_parent",
                    private: false
                });
            }
        }
    });

    if (focusLand && radius > 0) {
        const bucketMap = dimChunks.get(targetDimid);
        if (bucketMap) {
            const fb = focusLand.bounds;
            const boxMinX = fb.minX - radius;
            const boxMaxX = fb.maxX + radius;
            const boxMinZ = fb.minZ - radius;
            const boxMaxZ = fb.maxZ + radius;
            const minCx = boxMinX >> 4;
            const maxCx = boxMaxX >> 4;
            const minCz = boxMinZ >> 4;
            const maxCz = boxMaxZ >> 4;
            const seenNeighborIds = new Set();
            let redactSeq = 1;

            for (let cx = minCx; cx <= maxCx; cx++) {
                for (let cz = minCz; cz <= maxCz; cz++) {
                    const bucket = bucketMap.get(chunkKey(cx, cz));
                    if (!bucket) continue;
                    for (let i = 0; i < bucket.length; i++) {
                        const nb = bucket[i];
                        if (seenNeighborIds.has(nb.id)) continue;
                        seenNeighborIds.add(nb.id);
                        if (includedIds.has(nb.id)) continue;
                        const nbb = nb.bounds;
                        if (nbb.maxX < boxMinX || nbb.minX > boxMaxX || nbb.maxZ < boxMinZ || nbb.minZ > boxMaxZ) continue;

                        const isPublicOrMarket = !!nb.meta.isPublic || nb.market.status === "for_sale" || nb.market.status === "for_rent";
                        if (isPublicOrMarket) {
                            includedIds.add(nb.id);
                            const relType = nb.market.status === "for_sale" ? "market_sale" : (nb.market.status === "for_rent" ? "market_rent" : "public");
                            mapLands.push(serializePublicNeighborLand(nb, relType));
                            continue;
                        }

                        if (nb.parentId === null) {
                            includedIds.add(nb.id);
                            mapLands.push({
                                id: "redacted_" + redactSeq++,
                                private: true,
                                relation: "private_neighbor",
                                name: "已占用区域（隐私保护）",
                                mode: nb.mode,
                                dimid: nb.dimid,
                                parentId: null,
                                bounds: {
                                    minX: nbb.minX,
                                    maxX: nbb.maxX,
                                    minZ: nbb.minZ,
                                    maxZ: nbb.maxZ
                                }
                            });
                        }
                    }
                }
            }
        }
    }

    return {
        dimid: targetDimid,
        dimName: getDimName(targetDimid),
        nearbyRadius: radius,
        focusLand: focusLand ? serializeMapLand(focusLand, related.get(focusLand.id)) : null,
        selectorLands: selectorLands,
        lands: mapLands
    };
}

function buildAdminMapData(query) {
    const q = query || {};
    const dimRaw = q.dimid;
    const filterDim = (dimRaw !== undefined && dimRaw !== "" && dimRaw !== "all") ? Number(dimRaw) : -1;
    const kw = String(q.keyword || "").trim().toLowerCase();
    const lands = [];
    const stats = { total: 0, mainCount: 0, subCount: 0, rentedCount: 0, saleCount: 0, forRentCount: 0, frozenCount: 0 };

    landsById.forEach((l) => {
        stats.total++;
        if (l.parentId === null) stats.mainCount++;
        else stats.subCount++;
        if (isLandRented(l)) stats.rentedCount++;
        if (l.market.status === "for_sale") stats.saleCount++;
        if (l.market.status === "for_rent") stats.forRentCount++;
        if (isLandFrozen(l)) stats.frozenCount++;

        if (filterDim >= 0 && l.dimid !== filterDim) return;
        if (kw) {
            const ownerStr = l.isSystem ? "系统" : (l.owner.name + " " + l.owner.xuid);
            const tenantStr = l.market.tenant ? (l.market.tenant.name + " " + l.market.tenant.xuid) : "";
            const hay = `${l.name} ${l.id} ${ownerStr} ${tenantStr}`.toLowerCase();
            if (hay.indexOf(kw) === -1) return;
        }
        lands.push(serializeMapLand(l, l.parentId === null ? "main" : "sub"));
    });

    return {
        dimid: filterDim,
        lands: lands,
        stats: stats
    };
}

function buildMarketListData(query) {
    const q = query || {};
    const dimFilter = (q.dimid !== undefined && q.dimid !== "" && q.dimid !== "all") ? Number(q.dimid) : -1;
    const kw = String(q.keyword || "").trim().toLowerCase();
    const sortMode = String(q.sort || "default");

    const filterAndSort = (arr, withPrice) => {
        const res = arr.filter((l) => {
            if (dimFilter >= 0 && l.dimid !== dimFilter) return false;
            if (kw) {
                const hay = `${l.name} ${l.id} ${l.ownerName}`.toLowerCase();
                if (hay.indexOf(kw) === -1) return false;
            }
            return true;
        });
        if (withPrice && sortMode === "price_asc") res.sort((a, b) => a.marketPrice - b.marketPrice);
        else if (withPrice && sortMode === "price_desc") res.sort((a, b) => b.marketPrice - a.marketPrice);
        return res;
    };

    const rawSale = [];
    const rawRent = [];
    const rawPublic = [];
    landsById.forEach((l) => {
        if (l.parentId === null && l.market.status === "for_sale") rawSale.push(serializeMapLand(l, "market_sale"));
        else if (l.parentId !== null && l.market.status === "for_rent") {
            const p = getSubLandParent(l);
            const dto = serializeMapLand(l, "market_rent");
            dto.landlordName = p.isSystem ? "系统" : p.owner.name;
            rawRent.push(dto);
        }
        if (l.meta.isPublic) rawPublic.push(serializeMapLand(l, "public"));
    });

    return {
        enabled: !!config.market.enabled,
        rentEnabled: !!config.market.rentEnabled,
        forSale: filterAndSort(rawSale, true),
        forRent: filterAndSort(rawRent, true),
        publicLands: filterAndSort(rawPublic, false)
    };
}

function readTailCsvLines(prefixName, limitCount) {
    const path = LOG_DIR + "/" + prefixName + "_" + formatDate() + ".csv";
    if (!File.exists(path)) return [];
    const content = File.readFrom(path);
    if (!content) return [];
    const lines = content.split(/\r?\n/).filter((x) => x.trim().length > 0);
    const maxN = Math.max(1, Math.min(100, Number(limitCount || 50)));
    if (lines.length <= maxN + 1) return lines;
    return [lines[0]].concat(lines.slice(lines.length - maxN));
}

function handleWebHubTile(tileId, account) {
    if (tileId === "my_lands") {
        if (!account || !account.xuid) {
            return { value: "--", sub: "请先在 WebHub 绑定游戏账号 XUID" };
        }
        const owned = landsByOwner.get(account.xuid);
        const rented = landsByTenant.get(account.xuid);
        let frozenCnt = 0;
        if (owned) {
            owned.forEach((id) => {
                const l = landsById.get(id);
                if (isLandFrozen(l)) frozenCnt++;
            });
        }
        const ownedCnt = owned ? owned.size : 0;
        const rentedCnt = rented ? rented.size : 0;
        return {
            value: ownedCnt + rentedCnt,
            sub: `名下领地 ${ownedCnt} 块 · 在租 ${rentedCnt} 块` + (frozenCnt > 0 ? ` · 冻结 ${frozenCnt} 块` : "")
        };
    }
    if (tileId === "market_overview") {
        let saleCnt = 0;
        let rentCnt = 0;
        landsById.forEach((l) => {
            if (l.parentId === null && l.market.status === "for_sale") saleCnt++;
            else if (l.parentId !== null && l.market.status === "for_rent") rentCnt++;
        });
        return {
            value: saleCnt + rentCnt,
            sub: `主领地出售 ${saleCnt} 处 · 子领地招租 ${rentCnt} 处`
        };
    }
    if (tileId === "admin_overview") {
        if (!checkWebHubPerm(account, ["admin"])) {
            return { value: "--", sub: "仅管理员可见" };
        }
        let subCnt = 0;
        let rentedCnt = 0;
        let frozenCnt = 0;
        landsById.forEach((l) => {
            if (l.parentId !== null) subCnt++;
            if (isLandRented(l)) rentedCnt++;
            if (isLandFrozen(l)) frozenCnt++;
        });
        return {
            value: landsById.size,
            sub: `主领地 ${landsById.size - subCnt} · 子领地 ${subCnt} · 在租 ${rentedCnt} · 冻结 ${frozenCnt}`
        };
    }
    return webhubErr(404, "未知瓷贴 ID: " + tileId);
}

let webhubBackupTaskState = {
    running: false,
    text: "就绪",
    ok: true,
    updatedAt: 0
};

function handleWebHubAction(actionId, body, account) {
    const p = body || {};
    if (actionId === "admin_runBilling" || actionId === "admin_reloadConfig" || actionId === "admin_terminateLease" ||
        actionId === "admin_createBackup") {
        if (!checkWebHubPerm(account, ["admin"])) return webhubErr(403, "仅管理员可执行此操作");
        if (actionId === "admin_runBilling") {
            const st = BillingService.runCycleCheck();
            writeAuditLog(account.xuid || account.id, account.playerName || account.username, "webhub_run_billing", "", JSON.stringify(st));
            return { ok: true, stats: st, message: `巡检完成：主领地 ${st.checked} 块，扣税 ${st.charged}，冻结 ${st.frozen}，回收 ${st.reclaimedUpkeep + st.reclaimedInactive}，自动续租 ${st.rentRenewed}，到期解约 ${st.rentExpired}` };
        }
        if (actionId === "admin_reloadConfig") {
            const ok = loadConfig(true);
            return ok ? { ok: true, message: "插件配置已成功重载" } : webhubErr(500, "配置重载失败，请检查服务器控制台日志");
        }
        if (actionId === "admin_createBackup") {
            if (webhubBackupTaskState.running) {
                return webhubErr(409, "已有备份任务正在后台执行，请稍候");
            }
            const actorXuid = account.xuid || account.id;
            const actorName = account.playerName || account.username || "WebAdmin";
            webhubBackupTaskState = { running: true, text: "正在执行全量备份 ...", ok: true, updatedAt: Date.now() };
            setTimeout(() => {
                const res = BackupService.createBackup("webhub", actorXuid, actorName);
                const msg = res.ok ? `全量备份完成：${res.fileName}（领地 ${res.landCount} 块）` : res.error;
                webhubBackupTaskState = { running: false, text: msg, ok: !!res.ok, updatedAt: Date.now() };
                if (!res.ok) logger.warn("WebHub 后台备份失败: " + msg);
            }, 0);
            return { ok: true, async: true, message: "备份任务已受理，正在后台下一 Tick 执行，请稍候自动刷新结果" };
        }
        const target = landsById.get(String(p.landId || ""));
        if (!target || !isLandRented(target)) return webhubErr(400, "目标子领地不存在或当前未出租");
        const tr = terminateLease(account.xuid || account.id, account.playerName || account.username || "WebAdmin", target, "webhub_admin_terminate");
        return tr.ok ? { ok: true, message: `已强制终止子领地 [${target.name}] 的租约` } : webhubErr(400, tr.error);
    }

    if (!checkWebHubPerm(account, ["player", "helper", "admin"])) return webhubErr(403, "无权访问");
    if (!config.webhub.allowRemoteActions && account.role !== "admin") {
        return webhubErr(403, "管理员已在服务器关闭网页端远程操作");
    }
    if (account.role !== "admin" && !account.xuid) {
        return webhubErr(403, "请先在 WebHub 绑定游戏账号 XUID");
    }

    const land = landsById.get(String(p.landId || ""));
    if (!land) return webhubErr(404, "领地不存在");

    if (actionId === "land_updateBasic") {
        if (!canWebHubManageLand(account, land)) return webhubErr(403, "无权修改此领地设置");
        if (isLandFrozen(land) && account.role !== "admin") return webhubErr(403, "领地处于欠费冻结状态，请先在游戏内补缴维护税解冻");
        const maxNameLen = config.limits.maxLandNameLength;
        const maxWelcomeLen = config.limits.maxWelcomeLength;
        const nextName = String(p.name !== undefined ? p.name : land.name).trim();
        if (!nextName || nextName.length > maxNameLen) return webhubErr(400, "领地名称长度需为 1~" + maxNameLen + " 个字符");
        land.name = nextName;
        land.meta.welcomeMsg = String(p.enterMsg !== undefined ? p.enterMsg : (land.meta.welcomeMsg || "")).trim().slice(0, maxWelcomeLen);
        land.meta.leaveMsg = String(p.leaveMsg !== undefined ? p.leaveMsg : (land.meta.leaveMsg || "")).trim().slice(0, maxWelcomeLen);
        if (p.isPublic !== undefined) land.meta.isPublic = !!p.isPublic;
        saveLand(land);
        writeAuditLog(account.xuid || account.id, account.playerName || account.username, "webhub_update_basic", land.id, "name=" + land.name);
        emitLandLifecycleEvent("land_update", land, account.xuid || account.id, account.playerName || account.username, { action: "basic_settings" });
        return { ok: true, message: "基础信息已保存", land: serializeMapLand(land, "") };
    }

    if (actionId === "land_applyPreset") {
        if (!canWebHubManageLand(account, land)) return webhubErr(403, "无权修改访客权限");
        if (isLandFrozen(land) && account.role !== "admin") return webhubErr(403, "领地处于欠费冻结状态，请先在游戏内补缴维护税解冻");
        const presetKey = String(p.presetKey || "").trim();
        const preset = applyVisitorPermPreset(land, presetKey);
        if (!preset) return webhubErr(400, "无效的权限模板: " + presetKey);
        writeAuditLog(account.xuid || account.id, account.playerName || account.username, "webhub_apply_preset", land.id, "preset=" + presetKey);
        emitLandLifecycleEvent("land_update", land, account.xuid || account.id, account.playerName || account.username, { action: "visitor_perms", presetKey: presetKey });
        return { ok: true, message: "已套用模板「" + preset.title + "」" };
    }

    if (actionId === "land_addMember") {
        if (!canWebHubManageLand(account, land)) return webhubErr(403, "无权管理该领地成员");
        if (isLandFrozen(land) && account.role !== "admin") return webhubErr(403, "领地处于欠费冻结状态，请先在游戏内补缴维护税解冻");
        const info = resolveTargetPlayerInfo(String(p.target || ""));
        if (!info) return webhubErr(400, "未找到该玩家档案（需至少进过一次服务器）");
        if ((!land.isSystem && info.xuid === land.owner.xuid) || isLandTenant(land, info.xuid)) {
            return webhubErr(400, "目标已是领主或租客，无需添加");
        }
        if (land.admins.indexOf(info.xuid) !== -1 || land.members[info.xuid]) {
            return webhubErr(400, "目标已是领地成员或管理员");
        }
        delete land.bans[info.xuid];
        land.members[info.xuid] = { name: info.name, uuid: info.uuid || "", perms: {} };
        addSetEntry(landsByMember, info.xuid, land.id);
        saveLand(land);
        writeAuditLog(account.xuid || account.id, account.playerName || account.username, "webhub_add_member", land.id, info.xuid);
        emitLandLifecycleEvent("land_member_change", land, account.xuid || account.id, account.playerName || account.username, { action: "trust", targetXuid: info.xuid, targetName: info.name });
        return { ok: true, message: `已添加信任成员 ${info.name}` };
    }

    if (actionId === "land_removeMember") {
        if (!canWebHubManageLand(account, land)) return webhubErr(403, "无权管理该领地成员");
        if (isLandFrozen(land) && account.role !== "admin") return webhubErr(403, "领地处于欠费冻结状态，请先在游戏内补缴维护税解冻");
        const targetXuid = String(p.targetXuid || "").trim();
        if (!targetXuid) return webhubErr(400, "缺少 targetXuid");
        if (isLandTenant(land, targetXuid)) return webhubErr(400, "无法通过成员移除功能移除当前租客");
        const isTargetAdmin = land.admins.indexOf(targetXuid) !== -1;
        const removedName = (land.members[targetXuid] && land.members[targetXuid].name) || data.xuid2name(targetXuid) || targetXuid;
        if (isTargetAdmin) {
            if (account.role !== "admin" && !canWebHubOwnOrLandlordAccess(account, land) && !isLandTenant(land, account.xuid)) {
                return webhubErr(403, "仅领主、租客或服务器管理员可移除领地管理员");
            }
            land.admins.splice(land.admins.indexOf(targetXuid), 1);
        } else if (land.members[targetXuid]) {
            delete land.members[targetXuid];
        } else {
            return webhubErr(404, "该玩家不在成员列表中");
        }
        if (land.admins.indexOf(targetXuid) === -1 && !land.members[targetXuid]) {
            removeSetEntry(landsByMember, targetXuid, land.id);
        }
        saveLand(land);
        writeAuditLog(account.xuid || account.id, account.playerName || account.username, "webhub_remove_member", land.id, targetXuid);
        emitLandLifecycleEvent("land_member_change", land, account.xuid || account.id, account.playerName || account.username, { action: "untrust", targetXuid: targetXuid, targetName: removedName });
        return { ok: true, message: "已移除该成员" };
    }

    if (actionId === "land_toggleAutoRenew") {
        if (!isLandRented(land)) return webhubErr(400, "该子领地当前未在租");
        if (!isLandTenant(land, account.xuid)) return webhubErr(403, "仅当前租客可切换自动续租");
        if (!land.market.allowRenew) return webhubErr(400, "房东已设为禁止续租，无法开启自动续租");
        land.market.autoRenew = !land.market.autoRenew;
        saveLand(land);
        emitLandLifecycleEvent("land_update", land, account.xuid || account.id, account.playerName || account.username, { action: "lease_policy", autoRenew: land.market.autoRenew });
        return { ok: true, autoRenew: land.market.autoRenew, message: land.market.autoRenew ? "已开启自动续租" : "已关闭自动续租" };
    }

    if (actionId === "land_renewRent") {
        if (!isLandRented(land)) return webhubErr(400, "该子领地当前未在租");
        if (!isLandTenant(land, account.xuid)) return webhubErr(403, "仅当前租客可执行续租");
        const cycles = Math.max(1, Math.floor(Number(p.cycles || 1)));
        const onlinePl = mc.getPlayer(account.xuid);
        const actorAcc = {
            xuid: account.xuid,
            uuid: (onlinePl && onlinePl.uuid) || data.xuid2uuid(account.xuid) || "",
            name: (onlinePl && onlinePl.realName) || account.playerName || account.username || account.xuid,
            player: onlinePl || null
        };
        const r = executeRenewRent(actorAcc, land, cycles, false);
        if (!r.ok) return webhubErr(400, r.error);
        return { ok: true, message: `续租 ${cycles} 期成功，新到期时间：${formatDateTime(r.expireAt)}`, expireAt: r.expireAt };
    }

    if (actionId === "land_toggleReclaim") {
        if (!isLandRented(land)) return webhubErr(400, "该子领地当前未在租");
        const isLandlord = land.parentId !== null && isSubLandLandlord(account.xuid, land);
        if (account.role !== "admin" && !isLandlord) return webhubErr(403, "仅房东（主领主）或管理员可调整到期收回策略");
        const nextReclaim = p.reclaim !== undefined ? !!p.reclaim : (land.market.allowRenew || land.market.relistOnExpire);
        if (nextReclaim) {
            land.market.allowRenew = false;
            land.market.relistOnExpire = false;
            land.market.autoRenew = false;
        } else {
            land.market.allowRenew = true;
            land.market.relistOnExpire = true;
        }
        saveLand(land);
        writeAuditLog(account.xuid || account.id, account.playerName || account.username, "webhub_toggle_reclaim", land.id, "reclaim=" + nextReclaim);
        emitLandLifecycleEvent("land_update", land, account.xuid || account.id, account.playerName || account.username, { action: "lease_policy", reclaimMode: nextReclaim });
        return { ok: true, reclaimMode: nextReclaim, message: nextReclaim ? "已设为到期收回（禁止续租）" : "已恢复允许续租与到期招租" };
    }

    if (actionId === "land_unlist") {
        if (land.market.status === "for_sale") {
            if (!canWebHubOwnOrLandlordAccess(account, land)) return webhubErr(403, "仅领主或管理员可下架出售");
            land.market.status = "none";
            land.market.price = 0;
            saveLand(land);
            writeAuditLog(account.xuid || account.id, account.playerName || account.username, "webhub_unlist_sale", land.id, "");
            emitLandLifecycleEvent("land_market_change", land, account.xuid || account.id, account.playerName || account.username, { action: "unlist_sale" });
            return { ok: true, message: `已将 [${land.name}] 从买卖市场下架` };
        }
        if (land.market.status === "for_rent") {
            if (account.role !== "admin" && !(land.parentId !== null && isSubLandLandlord(account.xuid, land))) {
                return webhubErr(403, "仅主领主（房东）或管理员可下架招租");
            }
            land.market.status = "none";
            land.market.price = 0;
            saveLand(land);
            writeAuditLog(account.xuid || account.id, account.playerName || account.username, "webhub_unlist_rent", land.id, "");
            emitLandLifecycleEvent("land_market_change", land, account.xuid || account.id, account.playerName || account.username, { action: "unlist_rent" });
            return { ok: true, message: `已将子领地 [${land.name}] 从租赁市场下架` };
        }
        return webhubErr(400, "该领地当前未挂牌出售或招租");
    }

    return webhubErr(404, "未知动作: " + actionId);
}

function webhubDispatch(reqJson) {
    let req = null;
    try {
        req = JSON.parse(reqJson);
    } catch (_e) {
        return JSON.stringify(webhubErr(400, "Invalid JSON"));
    }
    const kind = req.kind || "rpc";
    const subPath = normalizeWebHubPath(req.path);
    const account = req.account || null;

    if (kind === "tile") {
        return JSON.stringify(handleWebHubTile(subPath, account));
    }
    if (kind === "action") {
        return JSON.stringify(handleWebHubAction(subPath, req.body, account));
    }

    if (subPath === "player/overview") {
        if (!checkWebHubPerm(account, ["player", "helper", "admin"])) return JSON.stringify(webhubErr(403, "无权访问"));
        const xuid = (account.role === "admin" && req.query && req.query.xuid) ? String(req.query.xuid) : (account.xuid || "");
        if (!xuid) return JSON.stringify(webhubErr(403, "请先在 WebHub 绑定游戏账号 XUID"));
        return JSON.stringify(buildPlayerOverviewData(xuid));
    }
    if (subPath === "player/localMap") {
        if (!checkWebHubPerm(account, ["player", "helper", "admin"])) return JSON.stringify(webhubErr(403, "无权访问"));
        const xuid = (account.role === "admin" && req.query && req.query.xuid) ? String(req.query.xuid) : (account.xuid || "");
        if (!xuid) return JSON.stringify(webhubErr(403, "请先在 WebHub 绑定游戏账号 XUID"));
        return JSON.stringify(buildPlayerLocalMapData(xuid, req.query));
    }
    if (subPath === "market/list") {
        if (!checkWebHubPerm(account, ["player", "helper", "admin"])) return JSON.stringify(webhubErr(403, "无权访问"));
        return JSON.stringify(buildMarketListData(req.query));
    }
    if (subPath === "admin/map") {
        if (!checkWebHubPerm(account, ["admin"])) return JSON.stringify(webhubErr(403, "仅管理员可访问全服 2D 领地平面地图"));
        return JSON.stringify(buildAdminMapData(req.query));
    }
    if (subPath === "admin/logs") {
        if (!checkWebHubPerm(account, ["admin"])) return JSON.stringify(webhubErr(403, "仅管理员可查看财务与审计日志"));
        const limit = req.query && req.query.limit ? Number(req.query.limit) : 40;
        return JSON.stringify({
            date: formatDate(),
            economyLines: readTailCsvLines("economy", limit),
            auditLines: readTailCsvLines("audit", limit),
            configSummary: {
                version: VERSION,
                upkeepEnabled: !!config.economy.billing.upkeepEnabled,
                marketEnabled: !!config.market.enabled,
                rentEnabled: !!config.market.rentEnabled,
                allowRemoteActions: !!config.webhub.allowRemoteActions,
                playerMapNearbyRadius: Number(config.webhub.playerMapNearbyRadius || 0),
                backupEnabled: !!config.backup.enabled
            }
        });
    }
    if (subPath === "admin/backups") {
        if (!checkWebHubPerm(account, ["admin"])) return JSON.stringify(webhubErr(403, "仅管理员可管理全量备份"));
        return JSON.stringify({
            backups: BackupService.listBackups(),
            backupConfig: deepClone(config.backup),
            dirty: dataDirtySinceLastBackup,
            taskStatus: deepClone(webhubBackupTaskState)
        });
    }
    return JSON.stringify(webhubErr(404, "未知接口: " + subPath));
}

ll.exports(webhubDispatch, PLUGIN_NAME, "webhub.dispatch");

function stopWebHubRegister() {
    if (webhubRetryTimer) {
        clearInterval(webhubRetryTimer);
        webhubRetryTimer = null;
    }
    if (webhubRegistered && ll.hasExported("WebHub", "unregister")) {
        ll.imports("WebHub", "unregister")(PLUGIN_NAME);
    }
    webhubRegistered = false;
}

function registerToWebHub() {
    if (!config.webhub.enabled) return true;
    if (!ll.hasExported("WebHub", "register") || !ll.hasExported("WebHub", "page")) return false;

    const meta = {
        ns: PLUGIN_NAME,
        name: "领地系统",
        version: VERSION,
        description: "2D/3D 领地、子领地、租赁与全服空间管理",
        icon: "map",
        scopes: ["rpc", "notify"],
        menus: [
            { path: "player", title: "我的领地与局部地图", icon: "map", role: "player", sort: 20, page: "player" },
            { path: "market", title: "领地买卖与租赁市场", icon: "store", role: "player", sort: 25, page: "market" },
            { path: "admin", title: "全服领地 2D 地图与审计", icon: "shield", role: "admin", sort: 80, page: "admin" }
        ],
        tiles: [
            { id: "my_lands", title: "我的领地与租约", desc: "个人持有领地与在租子领地", page: "player", role: "player", sort: 10, personal: true },
            { id: "market_overview", title: "领地交易与租赁市场", desc: "全服在售主领地与招租子领地", page: "market", role: "player", sort: 20 },
            { id: "admin_overview", title: "全服领地概览", desc: "全服主/子领地、在租与冻结统计", page: "admin", role: "admin", sort: 30 }
        ],
        actions: [
            { name: "land_updateBasic", title: "修改领地基础信息", role: "player" },
            { name: "land_applyPreset", title: "套用访客权限模板", role: "player" },
            { name: "land_addMember", title: "添加领地成员", role: "player" },
            { name: "land_removeMember", title: "移除领地成员", role: "player" },
            { name: "land_toggleAutoRenew", title: "切换自动续租", role: "player" },
            { name: "land_renewRent", title: "手动续租子领地", role: "player" },
            { name: "land_toggleReclaim", title: "切换到期收回策略", role: "player" },
            { name: "land_unlist", title: "下架出售或招租", role: "player" },
            { name: "admin_runBilling", title: "维护税与租约巡检", role: "admin" },
            { name: "admin_reloadConfig", title: "重载 ULand 配置", role: "admin" },
            { name: "admin_terminateLease", title: "强制终止子领地租约", role: "admin" },
            { name: "admin_createBackup", title: "立即创建全量备份", role: "admin" }
        ]
    };

    try {
        const regFn = ll.imports("WebHub", "register");
        const pageFn = ll.imports("WebHub", "page");
        const resRaw = regFn(JSON.stringify(meta));
        const resObj = typeof resRaw === "string" ? JSON.parse(resRaw) : resRaw;
        if (!resObj || !resObj.ok) {
            logger.warn("WebHub 注册返回失败: " + JSON.stringify(resRaw));
            return false;
        }
        const pages = [
            { name: "player", title: "我的领地与局部地图", file: "player.html" },
            { name: "market", title: "领地买卖与租赁市场", file: "market.html" },
            { name: "admin", title: "全服领地 2D 地图与审计", file: "admin.html" }
        ];
        for (let i = 0; i < pages.length; i++) {
            const pg = pages[i];
            const htmlPath = WEB_DIR + "/" + pg.file;
            const html = File.readFrom(htmlPath);
            if (!html) {
                logger.warn("未找到 WebHub 页面文件: " + htmlPath);
                continue;
            }
            pageFn(PLUGIN_NAME, pg.name, pg.title, html);
        }
        webhubRegistered = true;
        logger.info("已成功接入 WebHub 网页管理平台 (v" + VERSION + ")");
        return true;
    } catch (e) {
        logger.warn("WebHub 注册异常: " + e);
        return false;
    }
}

function syncWebHubRegistration() {
    if (!config.webhub.enabled) {
        stopWebHubRegister();
        return;
    }
    if (registerToWebHub()) {
        if (webhubRetryTimer) {
            clearInterval(webhubRetryTimer);
            webhubRetryTimer = null;
        }
        return;
    }
    if (!webhubRetryTimer) {
        webhubRetryCount = 0;
        webhubRetryTimer = setInterval(() => {
            webhubRetryCount++;
            if (registerToWebHub() || webhubRetryCount >= 10) {
                clearInterval(webhubRetryTimer);
                webhubRetryTimer = null;
            }
        }, 2000);
    }
}

mc.listen("onServerStarted", () => {
    syncWebHubRegistration();
});

logger.info(PLUGIN_NAME + " v" + VERSION + " 加载完成！已加载领地: " + landsById.size + " 块");
