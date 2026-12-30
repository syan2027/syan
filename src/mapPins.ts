import type { Asset } from "./catalog";

function makePin(asset: Asset) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "map-pin";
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

export function addMapPins(
  map: AMap.Map,
  assets: Asset[],
  onPick: (asset: Asset) => void,
  onList: (members: Asset[]) => void,
) {
  // Measure the full labels before handing their elements to AMap.
  const measure = document.createElement("div");
  measure.style.cssText =
    "position:absolute;visibility:hidden;width:max-content;pointer-events:none";
  document.body.append(measure);
  const pins = assets.map((asset) => {
    const button = makePin(asset);
    measure.append(button);
    const { width, height } = button.getBoundingClientRect();
    const marker = new AMap.Marker({
      position: asset.coordinates,
      content: button,
      anchor: "bottom-center",
      bubble: false,
    });
    return {
      asset, button, marker, width, height,
      members: [] as Asset[],
      visible: false,
    };
  });
  measure.remove();

  let selectedId: string | undefined;
  function updateSelection(id: string | undefined) {
    selectedId = id;
    for (const pin of pins) {
      const active = pin.members.some((member) => member.id === id);
      pin.button.classList.toggle("is-selected", active);
      if (pin.members.length === 1) {
        pin.button.setAttribute("aria-pressed", String(active));
      } else {
        pin.button.removeAttribute("aria-pressed");
      }
    }
  }

  for (const pin of pins) {
    pin.button.addEventListener("click", (event) => {
      event.stopPropagation();
      if (pin.members.length === 1) return onPick(pin.asset);
      const [lng, lat] = pin.asset.coordinates;
      const coincident = pin.members.every(
        ({ coordinates }) => coordinates[0] === lng && coordinates[1] === lat,
      );
      const maxZoom = map.getZooms()[1];
      if (coincident || map.getZoom() >= maxZoom) return onList(pin.members);

      const center: [number, number] = [0, 0];
      for (const member of pin.members) {
        center[0] += member.coordinates[0] / pin.members.length;
        center[1] += member.coordinates[1] / pin.members.length;
      }
      map.setZoomAndCenter(Math.min(map.getZoom() + 2, maxZoom), center);
    });
  }

  function layout() {
    // Reserve the full single-pin footprint at each anchor. A count badge
    // fits inside it, so collapsing one group cannot cover another group.
    const groups: { x: number; y: number; pin: (typeof pins)[number] }[] = [];
    for (const pin of pins) {
      const pixel = map.lngLatToContainer(pin.asset.coordinates);
      const x = pixel.getX();
      const y = pixel.getY();
      const hit = groups.find(
        (group) =>
          Math.abs(x - group.x) < (pin.width + group.pin.width) / 2 + 8 &&
          y - pin.height < group.y + 8 &&
          group.y - group.pin.height < y + 8,
      );
      if (hit) {
        hit.pin.members.push(pin.asset);
        pin.members = [];
      } else {
        pin.members = [pin.asset];
        groups.push({ x, y, pin });
      }
    }
    for (const pin of pins) {
      const count = pin.members.length;
      if (count) {
        const title = count === 1
          ? "查看" + pin.asset.name + "档案"
          : "查看此处的 " + count + " 座建筑";
        pin.button.setAttribute("aria-label", title);
        pin.button.title = title;
        pin.button.classList.toggle("is-cluster", count > 1);
        pin.button.dataset.count = String(count);
      }
      if (Boolean(count) !== pin.visible) {
        pin.visible = Boolean(count);
        if (pin.visible) map.add(pin.marker);
        else map.remove(pin.marker);
      }
    }
    updateSelection(selectedId);
  }

  if (pins.length > 1) {
    map.setFitView(pins.map((pin) => pin.marker), true, [90, 60, 80, 60], 15);
  }
  layout();
  const events = ["complete", "zoomchange", "zoomend", "rotatechange", "resize"] as const;
  for (const event of events) map.on(event, layout);
  return {
    updateSelection,
    dispose() {
      for (const event of events) map.off(event, layout);
    },
  };
}
