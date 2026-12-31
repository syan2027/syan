import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import type { Plugin } from "vite";
import type { Asset } from "../src/catalog";
import { buildingPath, photoPreview, relativePath } from "../src/paths.js";

const site = "https://syan2027.github.io/syan/";
const siteName = "拾檐 · 古建筑数字遗产图鉴";
const intro = "在拾檐按地图寻访古建筑，了解建筑的位置、形制和历史，浏览实景照片与可交互的三维模型。";
const directory = "buildings/";

async function readCatalog(): Promise<Asset[]> {
  const folder = "public/catalog";
  const items: { id: string; path: string }[] = JSON.parse(
    await readFile(join(folder, "asset_list.json"), "utf8"),
  );
  return Promise.all(items.map(async ({ id, path }) => {
    const file = decodeURIComponent(relativePath(path));
    const asset: Asset = JSON.parse(await readFile(join(folder, file), "utf8"));
    if (asset.id !== id || !id || /[/\\]/.test(id) || id === "." || id === "..")
      throw new Error(`建筑档案 ID 无效：${file}`);
    return asset;
  }));
}

function metadata(path: string, title: string, description: string, entity: object, image?: string) {
  const url = new URL(path, site).href;
  const schema = JSON.stringify({ "@context": "https://schema.org", ...entity, url }).replace(/</g, "\\u003c");
  return <>
    <title>{title}</title>
    <meta name="description" content={description} />
    <link rel="canonical" href={url} />
    <link rel="sitemap" type="application/xml" href={site + "sitemap.xml"} />
    <meta property="og:site_name" content="拾檐" />
    <meta property="og:locale" content="zh_CN" />
    <meta property="og:type" content="website" />
    <meta property="og:url" content={url} />
    <meta property="og:title" content={title} />
    <meta property="og:description" content={description} />
    {image && <meta property="og:image" content={image} />}
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: schema }} />
  </>;
}

function Listing({ assets, base }: { assets: Asset[]; base: string }) {
  return <ul className="archive-list">{assets.map(asset =>
    <li key={asset.id}>
      <a href={base + buildingPath(asset.id)}>{asset.name}</a>
      <span>{[asset.location, asset.building_type].filter(Boolean).join(" · ")}</span>
    </li>
  )}</ul>;
}

function collection(assets: Asset[]) {
  return {
    "@type": "CollectionPage", name: "拾檐建筑名录", inLanguage: "zh-CN",
    mainEntity: { "@type": "ItemList", itemListElement: assets.map((asset, i) => ({
      "@type": "ListItem", position: i + 1, name: asset.name, url: site + buildingPath(asset.id),
    })) },
  };
}

function archiveHtml(assets: Asset[], ossBase: string, asset?: Asset) {
  const base = asset ? "../../" : "../";
  const photo = asset?.gallery?.[0] || asset?.thumbnail_uri;
  const image = photo && new URL(relativePath(photo), ossBase.replace(/\/?$/, "/")).href;
  const summary = asset?.description.split("。").slice(0, 2).join("。").replace(/。?$/, "。");
  const head = asset ? metadata(buildingPath(asset.id), asset.name + "｜拾檐建筑档案", summary!, {
    "@type": "WebPage", name: asset.name + "建筑档案", inLanguage: "zh-CN",
    mainEntity: { "@type": "Place", name: asset.name, description: asset.description, image },
  }, image) : metadata(directory, "建筑名录｜拾檐古建筑数字遗产图鉴", intro, collection(assets));

  return "<!doctype html>\n" + renderToStaticMarkup(
    <html lang="zh-CN"><head>
      <meta charSet="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" />
      {head}<link rel="icon" href={base + "roof.svg"} /><link rel="stylesheet" href={base + "archive.css"} />
    </head><body className="archive-page"><main className="archive-content">
      <nav aria-label="面包屑"><a href={base}>拾檐</a> / {asset ? <a href="../">建筑名录</a> : "建筑名录"}</nav>
      {asset ? <article>
        <h1>{asset.name}</h1>
        <p className="archive-meta">{[asset.location, asset.building_type].filter(Boolean).join(" · ")}</p>
        <p>{asset.description}</p>
        <p className="archive-meta">高德地图坐标（经度，纬度） {asset.coordinates.join("，")}</p>
        <a className="archive-action" href={base + "?asset=" + encodeURIComponent(asset.id)}>查看地图、相册与三维模型 →</a>
        {image && <img className="archive-photo" src={photoPreview(image, 1200)} alt={asset.name + (asset.gallery?.length ? "实景照片" : "模型预览")} loading="lazy" />}
      </article> : <><h1>建筑名录</h1><Listing assets={assets} base={base} /></>}
    </main></body></html>,
  );
}

export function catalogPages(ossBase: string): Plugin {
  async function pages() {
    const assets = await readCatalog();
    const files = new Map([[directory + "index.html", archiveHtml(assets, ossBase)]]);
    for (const asset of assets) files.set(decodeURIComponent(buildingPath(asset.id)) + "index.html", archiveHtml(assets, ossBase, asset));
    const urls = ["", directory, ...assets.map(a => buildingPath(a.id))];
    files.set("sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
      urls.map(path => "  <url><loc>" + new URL(path, site).href.replaceAll("&", "&amp;") + "</loc></url>").join("\n") +
      "\n</urlset>\n");
    return files;
  }

  return {
    name: "catalog-pages",
    async transformIndexHtml(html) {
      const assets = await readCatalog();
      const head = metadata("", siteName, intro, { "@type": "WebSite", name: siteName, inLanguage: "zh-CN", description: intro });
      const content = <div id="root"><main className="archive-content">
        <h1>{siteName}</h1><p>{intro}</p><h2><a href={directory}>建筑名录</a></h2>
        <Listing assets={assets} base="./" />
      </main></div>;
      return html.replace("<!-- catalog-head -->", () => renderToStaticMarkup(head))
        .replace('<div id="root"></div>', () => renderToStaticMarkup(content));
    },
    async generateBundle() {
      for (const [fileName, source] of await pages()) this.emitFile({ type: "asset", fileName, source });
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const path = new URL(req.url || "/", "http://localhost").pathname.slice(1);
        if (!path.startsWith(directory) && path !== "sitemap.xml") return next();
        try {
          const file = decodeURIComponent(path) + (path.endsWith("/") ? "index.html" : "");
          const body = (await pages()).get(file);
          if (!body) { res.statusCode = 404; res.end(); return; }
          res.setHeader("Content-Type", file.endsWith(".xml") ? "application/xml; charset=utf-8" : "text/html; charset=utf-8");
          res.end(body);
        } catch (error) { next(error); }
      });
    },
  };
}
