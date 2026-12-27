# 对空间站挥手 · ISS Wave

国际空间站（ISS）何时飞过，应该往哪儿看？选一个城市或允许定位，用倒计时、实时地面轨迹和手机罗盘寻找空间站，向它挥手。无需注册，无分析脚本。界面为中文。

Find the next International Space Station pass, follow its ground track and point your phone toward it. Wave together without an account or analytics. The mobile-first interface is in Chinese.

## 本地运行 / Local development

使用 Node.js 22.12+ 与 npm，在仓库根目录运行。Use Node.js 22.12+ and npm from the repository root.

```sh
npm ci
npm run dev
```

- Vue 3 + TypeScript + Vite。单独运行 Vite 时没有 Pages Functions，挥手会显示本机次数。正式构建命令为 `npm run build`，输出目录为 `dist`。
- Vue 3 + TypeScript + Vite. Standalone Vite has no Pages Functions, so waves use the device counter. The production build command is `npm run build`, with output in `dist`.
- 默认北京。点顶部地点可选 32 个城市或请求浏览器定位。过境时间使用设备时区，星历时间使用 UTC。定位和传感器一般要求 HTTPS 或 localhost。过境前 15 分钟到结束期间可点「开启罗盘」授权，竖屏、屏幕向上、手机顶部朝向目标。无法获得绝对朝向时请使用文字方位。
- Beijing is the default. Tap the location to choose one of 32 cities or request Geolocation. Pass times use the device time zone and orbital epochs use UTC. Location and orientation generally require HTTPS or localhost. From 15 minutes before rise through set, tap the compass control to grant permission. Hold the phone in portrait, screen up, top edge pointing at the target. Text guidance remains available without an absolute heading.

## 全网计数 / Shared counter

由 Muse 在 Cloudflare Pages 配置，仓库不包含账户 ID、数据库 ID 或凭据。Muse configures Cloudflare Pages. No account IDs, database IDs or credentials are stored here.

1. 创建或选择 D1 数据库。在对应数据库执行根目录的 [schema.sql](schema.sql)，初始化计数、限频表和触发器。可重复执行，不重置总数。Create or select a D1 database and apply the root SQL file to initialize the counter, rate window and trigger. Reapplying preserves the total.
2. 在 Pages 项目的绑定设置中选择 D1，变量名必须是 **DB**，选择上一步的数据库。分别配置需要启用的环境，建议预览与生产使用不同库。Bind it as **DB** in the Pages project for each intended environment. Use separate databases for preview and production.
3. Pages 项目根目录为仓库根目录，静态输出为 `dist`，函数位于 [functions/api/wave.ts](functions/api/wave.ts)。Use the repository root as the Pages root and `dist` as the asset directory. Keep the function in the root-level functions directory.

可选的本地 D1 流程（需要 Wrangler 和已有的 dist）。Optional local D1 workflow with Wrangler and an existing dist directory.

```sh
npx wrangler d1 execute iss-wave --local --file=./schema.sql
npx wrangler pages dev dist --d1 DB=iss-wave
```

`GET /api/wave` 读总数，空请求体的 `POST /api/wave` 挥手一次，成功返回 `{"total":42}` 这样的 JSON。每个来源 IP 在每个固定 3 秒窗口最多计入一次，超限返回 429 和总数。D1 只写入窗口编号与随窗口变化的 IP 摘要，后续 POST 清理早于前一窗口的条目。无后续请求时旧摘要会留在表中。共享出口可能误限，分布式请求可绕过。无 Cloudflare 来源头时共用一个本地限频键。

GET reads the total. An empty POST adds one wave. Both return a JSON total. One wave per source IP per fixed three-second window is accepted. A 429 includes the total. D1 stores a window-specific IP digest for throttling. Subsequent POSTs prune windows older than the previous one. Without further writes, old digests remain. Shared networks may hit the limit and distributed clients can evade it. Clients without a Cloudflare IP header share one local key.

## 隐私与降级 / Privacy and fallback

坐标和传感器读数仅用于本机计算。日记在 localStorage 中保存观测地名称、过境时间、最高仰角及挥手次数。过境期间挥手自动记下该次过境，也可手动记录。其他时间挥手只增加次数。存储禁用时仅保留在页面内存。接口失败时显示本机计数，不自动补传，以免重复。网络服务可见正常 HTTP 连接信息，包括 IP。

Coordinates and sensor readings stay on the device. Local storage keeps the place label, pass time, peak elevation and wave counts. Wave during a pass or explicitly log it to create a diary entry. Other waves only affect totals. If storage is blocked, the diary is in memory only. API failures fall back to the device count with no automatic replay. Network providers receive ordinary HTTP metadata including IP addresses.

## 数据与精度 / Sources and accuracy

- [CelesTrak ISS TLE](https://celestrak.org/NORAD/elements/gp.php?CATNR=25544&FORMAT=TLE) · [公开镜像 / mirror](https://github.com/TukhaTukha/iss-tle) · [satellite.js](https://github.com/shashwatak/satellite-js)
- 启动时使用镜像中的内置快照（2026-12-26 UTC），同时尝试获取新数据，每 4 小时刷新。来源与历元显示在过境参数下方。网络、跨域或数据异常时保留可用星历。超过 7 天会警告。轨道机动会使预报提前失准。
- The bundled mirror snapshot (2026-12-26 UTC) is available immediately. The browser requests fresh elements on load and every four hours, retaining usable data on network, CORS or parsing failure. The source and epoch are shown with a warning after seven days. Maneuvers may invalidate predictions sooner.
- SGP4 推算未来 48 小时地平线以上的过境，每 20 秒采样并细化升落和峰值，可能漏掉极短的擦边过境。地图每秒更新。亮度取最高点，使用距离、朗伯相位和圆柱地影近似，忽略姿态、云层、地形与大气消光。罗盘可能有磁偏角和校准误差。过境不保证肉眼可见。
- SGP4 searches 48 hours above the geometric horizon in 20-second steps, refining rise, set and culmination. Brief grazing passes can be missed. The map updates every second. Peak brightness estimates use range, Lambertian phase and cylindrical Earth shadow, omitting attitude, weather, terrain and extinction. Compass calibration and declination affect pointing. A pass does not guarantee visibility.
- [Natural Earth](https://www.naturalearthdata.com/) 公共领域陆地数据，经 [world-atlas](https://github.com/topojson/world-atlas) 的 land-110m 按 1.5° 采样为 Canvas 点阵。Public-domain Natural Earth land sampled at 1.5° intervals via world-atlas for the Canvas dot map.
