# 拾檐 · 古建筑数字遗产图鉴

在高德地图上点击建筑点位，可展开该建筑的完整档案。「查看 3D 模型」加载对应的 GLB，支持拖动旋转、滚轮与双指缩放、缩放按钮和视角复位。

## 本地运行

使用 Node.js 22.12+ 或 24，在本目录执行以下命令。

```sh
npm ci
npm run dev
```

本地开发和构建预览共用 [http://127.0.0.1:5173/](http://127.0.0.1:5173/)。端口被占用时启动会报错。切换开发与预览服务时，先停止当前服务。

## 资产配置

资产清单和建筑档案随前端一起维护，开发和生产使用相同的目录结构。

| 文件 | 用途 |
| --- | --- |
| `public/catalog/asset_list.json` | 按展示顺序列出资产的 `id` 和档案相对路径 `path` |
| `public/catalog/assets/<id>.json` | 建筑名称、位置、类型、介绍、坐标和媒体文件引用 |

新增建筑时，在 `assets/` 下创建档案，并将其加入清单，例如 `{"id":"dong_drum_tower","path":"assets/dong_drum_tower.json"}`。清单和档案的 ID 须一致。坐标按 `[经度, 纬度]` 填写，直接用于高德地图。调整资料或展示顺序后，随前端一同构建发布。

## 构建与发布

```sh
npm run build
npm run preview
```

构建会执行 TypeScript 检查，并将 `public/catalog/` 复制到 `dist/catalog/`。部署整个 `dist/` 即可。网页从本站点的 `catalog/asset_list.json` 读取清单，再从同目录加载清单引用的档案。模型和图片通过档案中的 OSS 路径加载。

推送到 `syan2027/syan` 的 `master` 分支后，GitHub Actions 会构建并部署 GitHub Pages。[访问拾檐](https://syan2027.github.io/syan/) · [查看部署记录](https://github.com/syan2027/syan/actions/workflows/pages.yml)

## 搜索引擎收录

首页、[建筑名录](https://syan2027.github.io/syan/buildings/) 和每座建筑的独立档案均随构建生成。原始 HTML 含中文正文、规范网址和结构化数据。新增建筑后，其档案和[站点地图](https://syan2027.github.io/syan/sitemap.xml) 随下一次部署更新。Google Search Console 的网址前缀为 `https://syan2027.github.io/syan/`。

## OSS 模型和照片

默认源站为 `https://syan-model.oss-cn-beijing.aliyuncs.com/`。资产的 `model_uri` 和可选的 `gallery` 字符串数组均填写相对于 bucket 根目录的对象路径，例如 `dong_drum_tower_20261230.glb` 和 `dong_drum_tower_1.jpg`。建筑详情按数组顺序展示静态相册。点击照片可放大，左右滑动或按方向键可切换照片。旧版 `model_uri` 中的 `syan_model/` 前缀仍可解析。可用 `VITE_OSS_BASE` 指定其他访问前缀。

体量较大的模型可用 `mobile_model_uri` 配置移动版 GLB 的 OSS 路径。触屏设备优先加载移动版，缺省时使用 `model_uri`。相册网格从默认 OSS 源站加载长边 480 像素的预览图，点开照片可查看原图。

资产可用 `thumbnail_uri` 指定模型缩略图，值为相对于 OSS bucket 根目录的图片路径。建筑名录和模型入口共用这张图片，缺失或加载失败时显示通用图标。

照片按需从 OSS 加载。上传缩略图、`gallery` 照片或 GLB 模型时，在 `aliyun ossutil cp` 命令中加上 `--cache-control "public, max-age=31536000"`。浏览器可在 365 天内复用已缓存的 OSS 资源，过期后使用 ETag 向 OSS 校验。需要立即替换照片时，使用新文件名并同步更新 `gallery`。

生产站点在打开三维查看器时先读取 IndexedDB 中的模型副本，缺少当前版本时才从模型 URL 加载。OSS bucket 对站点来源 `https://syan2027.github.io` 开放跨域 GET 和 HEAD。本地开发和构建预览均由 Vite 同源转发模型请求。发布新模型时，先上传 GLB，再更新本仓库的资产配置并发布站点。

成功下载的完整 GLB 会以 Blob 保存到本站 IndexedDB。同一浏览器再次打开相同版本时直接读取本地副本。桌面与移动版按各自的模型 URL 区分，新版本下载完成后替换同一建筑对应的旧版本。首次下载或站点数据被清理后，模型请求仍可命中浏览器 HTTP 缓存。存储空间不足时，本次下载仍可展示。发布新版本时请更换文件名，并更新对应的 `model_uri` 或 `mobile_model_uri`。

## 高德配置

已配置提供的 Web JS API Key，可通过 `VITE_AMAP_KEY` 覆盖。若部署域名启用了白名单或安全密钥校验，请在高德控制台配置对应域名，可用 `VITE_AMAP_SERVICE_HOST` 指定现有安全代理地址（含 `/_AMapService`）。本地联调也可通过未提交的 `.env.local` 配置 `VITE_AMAP_SECURITY_CODE`。所有 `VITE_` 配置都会进入客户端构建产物。

首页主视觉为 AI 生成的侗寨暮色场景示意。建筑档案的预览图从实际 GLB 渲染，三维视图使用 OSS 资产原件。
