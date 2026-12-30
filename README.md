# 拾檐 · 古建筑数字遗产图鉴

在高德地图上点击建筑点位，可展开该建筑的完整档案。「查看 3D 模型」加载对应的 GLB，支持拖动旋转、滚轮与双指缩放、缩放按钮和视角复位。

## 本地运行

使用 Node.js 22.12+ 或 24，在本目录执行以下命令。

```sh
npm ci
npm run dev
```

默认开发模式读取工作区同级的 `../syan_model/asset_list.json` 和清单指定的资料文件。需要直接联调 GitHub 分支时执行 `VITE_ASSET_BRANCH=dev npm run dev`。浏览器按清单顺序展示建筑，坐标格式为 `[经度, 纬度]`，直接作为高德坐标使用。

## GitHub Pages

前端发布约定为仅从 `syan2027/syan` 的 `master` 分支部署到 GitHub Pages。开发分支的改动应先合并并推送到 `master`，再发布上线。线上资产默认读取 `syan2027/syan_model` 的 `master` 分支。[访问拾檐](https://syan2027.github.io/syan/) · [查看部署记录](https://github.com/syan2027/syan/actions/workflows/pages.yml)

## 静态构建

```sh
npm run check
npm run build                 # 生产默认 master
npm run build -- --branch=dev # 指定数据分支
npm run preview              # 预览最近一次构建
```

构建入口为 `scripts/build.mjs`，分支按命令行 `--branch=`、环境变量 `VITE_ASSET_BRANCH`、脚本默认值 `master` 的顺序选择。将整个 `dist/` 放到静态托管即可。网页在运行时从 `syan2027/syan_model` 指定分支读取清单和每项 JSON，分支必须可公开读取。只要该分支发布了新数据，刷新页面即可更新档案。

## OSS 模型和照片

默认源站为 `https://syan-model.oss-cn-beijing.aliyuncs.com/`。资产的 `model_uri` 和可选的 `gallery` 字符串数组均填写相对于 bucket 根目录的对象路径，例如 `dong_drum_tower_20261230.glb` 和 `dong_drum_tower_1.jpg`。建筑详情按数组顺序展示静态相册。点击照片可放大，左右滑动或按方向键可切换照片。旧版 `model_uri` 中的 `syan_model/` 前缀仍可解析。可用 `VITE_OSS_BASE` 指定其他访问前缀。

资产可用 `thumbnail_uri` 指定模型缩略图，值为相对于 OSS bucket 根目录的图片路径。建筑名录和模型入口共用这张图片，缺失或加载失败时显示通用图标。

照片按需从 OSS 加载。上传缩略图、`gallery` 照片或 GLB 模型时，在 `aliyun ossutil cp` 命令中加上 `--cache-control "public, max-age=31536000"`。浏览器可在 365 天内复用已缓存的 OSS 资源，过期后使用 ETag 向 OSS 校验。需要立即替换照片时，使用新文件名并同步更新 `gallery`。

生产站点在打开三维查看器时直接从 OSS 加载模型。OSS bucket 对站点来源 `https://syan2027.github.io` 开放跨域 GET 和 HEAD。本地开发由 Vite 同源转发模型请求。发布新模型时，上传 GLB 并更新数据分支中的资产配置，刷新页面即可加载。

模型使用浏览器原生 HTTP 缓存，有效期由 OSS 对象的 `Cache-Control` 响应头决定。替换模型时使用新文件名并同步更新 `model_uri`，浏览器即可加载新版本。

## 高德配置

已配置提供的 Web JS API Key，可通过 `VITE_AMAP_KEY` 覆盖。若部署域名启用了白名单或安全密钥校验，请在高德控制台配置对应域名，可用 `VITE_AMAP_SERVICE_HOST` 指定现有安全代理地址（含 `/_AMapService`）。本地联调也可通过未提交的 `.env.local` 配置 `VITE_AMAP_SECURITY_CODE`。所有 `VITE_` 配置都会进入客户端构建产物。

首页主视觉为 AI 生成的侗寨暮色场景示意。建筑档案的预览图从实际 GLB 渲染，三维视图使用 OSS 资产原件。
