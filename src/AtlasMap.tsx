import { useEffect, useRef, useState } from "react";
import { load } from "@amap/amap-jsapi-loader";
import {
  Check,
  ChevronDown,
  Crosshair,
  Layers2,
  Map as MapIcon,
  LocateFixed,
  MapPin,
  Minus,
  Plus,
  Search,
  X,
} from "lucide-react";
import { coordinateLabel, type Asset } from "./catalog";

function makePin(asset: Asset) {
  const button = document.createElement("button");
  button.className = "map-pin";
  button.setAttribute("aria-label", "查看" + asset.name + "档案");
  const icon = document.createElement("span");
  icon.className = "pin-shape";
  const roof = document.createElement("img");
  roof.src = import.meta.env.BASE_URL + "roof.svg";
  roof.alt = "";
  icon.append(roof);
  const label = document.createElement("span");
  label.className = "pin-label";
  label.textContent = asset.name;
  button.append(icon, label);
  return button;
}

export function AtlasMap({
  assets,
  selected,
  onSelect,
}: {
  assets: Asset[];
  selected?: Asset;
  onSelect: (asset: Asset) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const apiMap = useRef<AMap.Map | null>(null);
  const onPick = useRef(onSelect);
  onPick.current = onSelect;
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [layerMenu, setLayerMenu] = useState(false);
  const [satellite, setSatellite] = useState(false);
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    let disposed = false;
    setFailed(false);
    setReady(false);
    const config = import.meta.env.VITE_AMAP_SERVICE_HOST
      ? { serviceHost: import.meta.env.VITE_AMAP_SERVICE_HOST }
      : { securityJsCode: import.meta.env.VITE_AMAP_SECURITY_CODE };
    if (config.serviceHost || config.securityJsCode)
      Object.assign(window, { _AMapSecurityConfig: config });
    const timeout = window.setTimeout(() => setFailed(true), 18000);
    load({
      key: import.meta.env.VITE_AMAP_KEY || "5091adf2ba1904c188aa0c891e5b0d29",
      version: "2.0",
    })
      .then((api: typeof AMap) => {
        if (disposed || !host.current) return;
        const map = new api.Map(host.current, {
          zoom: assets.length ? 16 : 4,
          center: assets[0]?.coordinates || [104, 35],
          viewMode: "2D",
          mapStyle: "amap://styles/dark",
          features: ["bg", "road", "point", "building"],
          showIndoorMap: false,
        });
        apiMap.current = map;
        const pins = assets.map((asset) => {
          const button = makePin(asset);
          const marker = new api.Marker({
            position: asset.coordinates,
            content: button,
            anchor: "bottom-center",
            title: asset.name,
            bubble: false,
          });
          button.addEventListener("click", (e) => {
            e.stopPropagation();
            onPick.current(asset);
          });
          return marker;
        });
        if (pins.length) map.add(pins);
        if (pins.length > 1) map.setFitView(pins, true, [90, 60, 80, 60], 15);
        map.on("complete", () => {
          if (disposed) return;
          window.clearTimeout(timeout);
          setReady(true);
          setFailed(false);
        });
      })
      .catch(() => {
        if (!disposed) setFailed(true);
      });
    return () => {
      disposed = true;
      window.clearTimeout(timeout);
      apiMap.current?.destroy();
      apiMap.current = null;
    };
  }, [assets, attempt]);

  useEffect(() => {
    const map = apiMap.current;
    if (!ready || !map || !satellite) return;
    const layer = new window.AMap.TileLayer.Satellite();
    map.add(layer);
    return () => {
      if (apiMap.current === map) map.remove(layer);
    };
  }, [satellite, ready]);

  const matches = assets.filter((asset) =>
    (asset.name + asset.description).includes(query.trim()),
  );
  function pick(asset: Asset) {
    setSearchOpen(false);
    setQuery("");
    apiMap.current?.setZoomAndCenter(16, asset.coordinates);
    onSelect(asset);
  }
  function retry() {
    if (!window.AMap) {
      window.location.reload();
      return;
    }
    setAttempt((value) => value + 1);
  }

  return (
    <section className="map-card" aria-label="地图探索">
      <div className="map-toolbar">
        <div className="panel-heading">
          <span className="section-icon">
            <MapIcon size={17} />
          </span>
          <h2>地图探索</h2>
        </div>
        <div
          className="search-box"
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget))
              setSearchOpen(false);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") setSearchOpen(false);
          }}
        >
          <div className="search-field">
            <Search size={17} />
            <input
              aria-label="搜索建筑或地点"
              placeholder="搜索建筑或地点"
              value={query}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setSearchOpen(true);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && matches[0]) pick(matches[0]);
              }}
            />
            {query && (
              <button aria-label="清除搜索" onClick={() => setQuery("")}>
                <X size={15} />
              </button>
            )}
          </div>
          {searchOpen && (
            <div className="search-results">
              {matches.length ? (
                matches.map((asset) => (
                  <button key={asset.id} onClick={() => pick(asset)}>
                    <MapPin size={15} />
                    {asset.name}
                  </button>
                ))
              ) : (
                <span>没有匹配的建筑</span>
              )}
            </div>
          )}
        </div>
        <div
          className="layer-holder"
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) setLayerMenu(false);
          }}
        >
          <button
            className="layer-toggle"
            disabled={!ready}
            aria-expanded={layerMenu}
            onClick={() => setLayerMenu(!layerMenu)}
          >
            <Layers2 size={16} /> 图层 <ChevronDown size={12} />
          </button>
          {layerMenu && (
            <div className="layer-options">
              {["标准地图", "卫星影像"].map((label, i) => (
                <button
                  key={label}
                  onClick={() => {
                    setSatellite(Boolean(i));
                    setLayerMenu(false);
                  }}
                >
                  {label}
                  {satellite === Boolean(i) && <Check size={14} />}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="map-field">
        <div className="amap-host" ref={host} />
        {(!ready || failed) && (
          <div className="map-status">
            {failed ? (
              <>
                高德底图暂时无法载入 <button onClick={retry}>重试</button>
              </>
            ) : (
              "地图加载中…"
            )}
          </div>
        )}
        <div className="map-controls">
          <div className="compass" aria-label="正北方向">
            <i />
            <b>N</b>
          </div>
          <div className="control-group">
            <button
              disabled={!ready}
              title="放大地图"
              aria-label="放大地图"
              onClick={() => apiMap.current?.zoomIn()}
            >
              <Plus size={19} />
            </button>
            <button
              disabled={!ready}
              title="缩小地图"
              aria-label="缩小地图"
              onClick={() => apiMap.current?.zoomOut()}
            >
              <Minus size={19} />
            </button>
          </div>
          <button
            className="locate"
            disabled={!ready || !selected}
            title="定位到所选建筑"
            aria-label="定位到所选建筑"
            onClick={() =>
              selected &&
              apiMap.current?.setZoomAndCenter(16, selected.coordinates)
            }
          >
            <LocateFixed size={18} />
          </button>
        </div>
        <div className="map-legend">
          <span />
          古建筑点位
        </div>
      </div>
      <div className="map-foot">
        <span>
          <Crosshair size={14} />
          {selected ? coordinateLabel(selected) : "—"}
        </span>
        <span>高德地图</span>
      </div>
    </section>
  );
}
