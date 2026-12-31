import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowDownRight,
  ArrowUpRight,
  BookOpen,
  Box,
  ChevronDown,
  ChevronUp,
  Compass,
  Database,
  LibraryBig,
  Map as MapIcon,
  MapPin,
  Search,
} from "lucide-react";
import { buildingPath } from "./paths.js";
import { AtlasMap } from "./AtlasMap";
import { loadCatalog, type Asset } from "./catalog";
import Viewer from "./Viewer";
import PhotoGallery from "./PhotoGallery";
import landscape from "./atlas-dusk.jpg";
import "./style.css";

function ModelThumbnail({ asset }: { asset: Asset }) {
  const [failedUrl, setFailedUrl] = useState<string>();
  const url = asset.thumbnail_uri;
  return url && url !== failedUrl ? (
    <img
      className="model-thumbnail"
      src={url}
      alt={asset.name + "三维模型预览"}
      onError={() => setFailedUrl(url)}
    />
  ) : (
    <Box
      className="generic-poster"
      size={46}
      strokeWidth={1.1}
      aria-hidden="true"
    />
  );
}

function Detail({
  asset,
  expanded,
  setExpanded,
  onView,
}: {
  asset: Asset;
  expanded: boolean;
  setExpanded: (value: boolean) => void;
  onView: () => void;
}) {
  const { location, building_type } = asset;
  return (
    <article className="detail-card">
      <div className="panel-heading">
        <span className="section-icon">
          <BookOpen size={17} />
        </span>
        <h2>建筑档案</h2>
      </div>
      <div className="detail-body">
        <h3><a href={buildingPath(asset.id)}>{asset.name}</a></h3>
        {(location || building_type) && (
          <div className="metadata">
            {location && (
              <span>
                <MapPin size={14} /> {location}
              </span>
            )}
            {location && building_type && <i />}
            {building_type && <span>{building_type}</span>}
          </div>
        )}
        <button
          className="model-button"
          aria-label="查看 3D 模型"
          onClick={onView}
        >
          <span className="model-copy">
            <Box size={19} />
            <strong>三维模型</strong>
            <span>
              进入浏览 <ArrowUpRight size={14} />
            </span>
          </span>
          <ModelThumbnail asset={asset} />
        </button>
        {asset.gallery.length > 0 && (
          <PhotoGallery photos={asset.gallery} name={asset.name} />
        )}
        <div className="description">
          <h4>建筑简介</h4>
          <p className={expanded ? "" : "clamped"}>{asset.description}</p>
          {asset.description.length > 65 && (
            <button
              className="read-more"
              aria-expanded={expanded}
              onClick={() => setExpanded(!expanded)}
            >
              {expanded ? "收起介绍" : "展开全文"}{" "}
              {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

function App() {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [skipped, setSkipped] = useState(0);
  const [loadId, setLoadId] = useState(0);
  const [page, setPage] = useState<"map" | "library">("map");
  const [viewModel, setViewModel] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [filter, setFilter] = useState("");
  const detail = useRef<HTMLDivElement>(null);
  const selected = assets.find((asset) => asset.id === selectedId);
  useEffect(() => {
    const abort = new AbortController();
    setLoading(true);
    setError("");
    loadCatalog(abort.signal)
      .then((result) => {
        if (abort.signal.aborted) return;
        setAssets(result.assets);
        setSkipped(result.skipped);
        const requested = new URLSearchParams(window.location.search).get("asset");
        const match = result.assets.find((asset) => asset.id === requested);
        setSelectedId(match?.id || result.assets[0]?.id || "");
        if (match) {
          setExpanded(true);
          requestAnimationFrame(() => detail.current?.scrollIntoView({ block: "start" }));
        }
      })
      .catch((reason) => {
        if (!abort.signal.aborted)
          setError(
            reason instanceof Error ? reason.message : "无法连接数据仓库",
          );
      })
      .finally(() => {
        if (!abort.signal.aborted) setLoading(false);
      });
    return () => abort.abort();
  }, [loadId]);

  function selectAsset(asset: Asset) {
    setSelectedId(asset.id);
    setExpanded(true);
    setPage("map");
    if (window.matchMedia("(max-width: 850px)").matches) {
      requestAnimationFrame(() =>
        detail.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
      );
    }
  }

  const empty = (
    <div className="empty" role="status">
      <BookOpen size={28} strokeWidth={1.3} />
      <h3>
        {loading
          ? "正在读取建筑档案"
          : error
            ? "暂时无法获取建筑档案"
            : "暂无收录建筑"}
      </h3>
      {error && (
        <>
          <p>{error}</p>
          <button
            className="text-button"
            onClick={() => setLoadId((n) => n + 1)}
          >
            重新读取
          </button>
        </>
      )}
    </div>
  );

  return (
    <>
      <header>
        <div className="header-inner">
          <a
            className="brand"
            href="#map"
            onClick={(e) => {
              e.preventDefault();
              setPage("map");
            }}
          >
            <img src={import.meta.env.BASE_URL + "roof.svg"} alt="" />
            <b>拾檐</b>
          </a>
          <nav aria-label="主导航">
            <button
              aria-current={page === "map" ? "page" : undefined}
              onClick={() => setPage("map")}
            >
              <MapIcon size={16} />
              地图探索
            </button>
            <a
              href="./buildings/"
              aria-current={page === "library" ? "page" : undefined}
              onClick={(event) => {
                if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
                event.preventDefault();
                setPage("library");
              }}
            >
              <LibraryBig size={16} /> 建筑名录
            </a>
          </nav>
          <a
            className="repo-link"
            href="https://github.com/syan2027/syan/tree/master/public/catalog"
            target="_blank"
            rel="noreferrer"
            aria-label="打开资产数据仓库"
          >
            <Database size={15} />
            <span>数据仓库</span>
            <ArrowUpRight size={13} />
          </a>
        </div>
      </header>
      <main>
        <section className="hero">
          <img
            className="hero-art"
            src={landscape}
            alt=""
            fetchPriority="high"
          />
          <div className="hero-content">
            <div className="hero-caption">
              <Compass size={16} /> ARCHITECTURAL HERITAGE
            </div>
            <h1>{page === "map" ? "古建筑数字遗产图鉴" : "古建筑名录"}</h1>
            <p>
              {page === "map"
                ? "沿地图寻访古建筑，细看屋檐下的木构与纹饰。"
                : "浏览已收录的建筑，打开档案与三维模型。"}
            </p>
            <div className="hero-actions">
              {selected && (
                <button
                  className="hero-action"
                  onClick={() => setViewModel(true)}
                >
                  <Box size={15} />
                  探索三维模型
                  <ArrowUpRight size={14} />
                </button>
              )}
              <span className="hero-count">
                <i />
                已收录 <strong>
                  {loading || error ? "—" : assets.length}
                </strong>{" "}
                处建筑
              </span>
            </div>
          </div>
        </section>
        {skipped > 0 && (
          <div role="status" className="partial">
            {skipped} 份建筑档案暂未载入{" "}
            <button onClick={() => setLoadId((n) => n + 1)}>重试</button>
          </div>
        )}
        {page === "map" ? (
          <div className="workspace">
            <AtlasMap
              assets={assets}
              selected={selected}
              onSelect={selectAsset}
            />
            <div ref={detail} className="detail-wrap">
              {selected ? (
                <Detail
                  key={selected.id}
                  expanded={expanded}
                  setExpanded={setExpanded}
                  asset={selected}
                  onView={() => setViewModel(true)}
                />
              ) : (
                <div className="detail-card">{empty}</div>
              )}
            </div>
          </div>
        ) : (
          <section className="library">
            <div className="library-bar">
              <div className="panel-heading">
                <span className="section-icon">
                  <LibraryBig size={17} />
                </span>
                <h2>收录建筑</h2>
              </div>
              <div className="library-search">
                <Search size={17} />
                <input
                  placeholder="搜索建筑名称"
                  aria-label="搜索建筑名称"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                />
              </div>
            </div>
            {assets.length ? (
              <div className="library-grid">
                {assets
                  .filter((a) => a.name.includes(filter.trim()))
                  .map((asset) => (
                    <button
                      className="library-entry"
                      key={asset.id}
                      onClick={() => selectAsset(asset)}
                    >
                      <div className="library-art">
                        <ModelThumbnail asset={asset} />
                      </div>
                      <div className="library-copy">
                        <h2>{asset.name}</h2>
                        <p>{asset.description}</p>
                        <span>
                          查看档案 <ArrowDownRight size={16} />
                        </span>
                      </div>
                    </button>
                  ))}
                {!assets.some((a) => a.name.includes(filter.trim())) && (
                  <p>没有匹配的建筑</p>
                )}
              </div>
            ) : (
              empty
            )}
          </section>
        )}
      </main>
      {selected && viewModel && (
        <Viewer asset={selected} close={() => setViewModel(false)} />
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
