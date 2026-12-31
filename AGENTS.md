# syan 前端与资产配置

本仓库对应 `syan2027/syan`。前端代码、资产清单与建筑档案在同一个提交中维护。

## 数据与媒体

- 在 `public/catalog/asset_list.json` 维护资产顺序和档案路径。档案位于 `public/catalog/assets/`，清单中的 `path` 相对于 `public/catalog/`。
- 新增、重命名或移除资产时，同步更新清单和档案，确保 ID、路径大小写和媒体引用一致。修改字段时同步检查 `src/catalog.ts` 和展示组件。
- 坐标顺序为 `[经度, 纬度]`。模型、缩略图和相册使用相对于 OSS bucket 根目录的对象路径。所有阿里云操作统一使用 `aliyun-cli`（命令为 `aliyun`）。

## 验证与发布

本地开发和构建预览固定使用 `http://127.0.0.1:5173/`。端口已由本项目占用时，复用正在运行的服务；切换服务前先停止自己的调试进程。

本地调试使用 `npm run dev` 和浏览器原生 HTTP 缓存。复测时复用相同站点地址和浏览器配置目录，保持 DevTools 的 `Disable cache` 未勾选。Playwright 直接访问开发服务，使用网络事件观察请求；`page.route` 和 `context.route` 会禁用 HTTP 缓存。验证模型缓存时，首次打开后确认完整 GLB 已写入 IndexedDB，再从同一浏览器配置重新打开，确认模型渲染成功且未请求远端 GLB。

执行 `npm run build`，确认 `dist/catalog/asset_list.json` 中的条目均能定位到随包发布的档案。使用 `npm run preview` 检查建筑名录、地图、缩略图和模型入口。推送到 `master` 会部署 GitHub Pages，线上验证以同次发布的站点清单和档案为准。
