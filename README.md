# 拾檐 · 古建筑数字图鉴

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

## OSS 模型

默认源站为 `https://syan-model.oss-cn-beijing.aliyuncs.com/`。数据里的 `model_uri` 去掉逻辑前缀 `syan_model/` 后与源站拼接，并保留后续子目录。例如 `syan_model/dong_drum_tower_20261230.glb` 对应 bucket 根目录中的同名 GLB。可用 `VITE_OSS_BASE` 指定其他访问前缀。

本地由 Vite 同源转发模型请求。构建脚本从 OSS 下载当前清单中的模型到 `dist/models/`，浏览器在打开模型时按需加载。这使静态部署在 OSS 未开放跨域读取时也可使用。新增或替换模型后重新构建即可同步缓存。构建后新增的模型会直接访问 OSS，需要 bucket 对站点来源开放 GET 跨域读取。

浏览器首次打开模型时会把完整的 GLB 保存到该站点的 Cache Storage。刷新或重新打开页面会复用同一 URL 的模型。更新模型 URI 会立即使用新文件；同一 URL 按源站的 `max-age` 重新校验，最长 24 小时。网络中断时可复用已保存的模型。HTTPS 和 localhost 支持这项缓存，浏览器限制存储时会直接加载模型。

若构建时远端清单暂不可用，脚本打印提示，并用同级仓库的清单准备已有模型缓存。网页的资产清单始终读取所选发布分支，读取失败时显示重试入口。

## 高德配置

已配置提供的 Web JS API Key，可通过 `VITE_AMAP_KEY` 覆盖。若部署域名启用了白名单或安全密钥校验，请在高德控制台配置对应域名，可用 `VITE_AMAP_SERVICE_HOST` 指定现有安全代理地址（含 `/_AMapService`）。本地联调也可通过未提交的 `.env.local` 配置 `VITE_AMAP_SECURITY_CODE`。所有 `VITE_` 配置都会进入客户端构建产物。

首页主视觉为 AI 生成的侗寨暮色场景示意。建筑档案的预览图从实际 GLB 渲染，三维视图使用 OSS 资产原件。
