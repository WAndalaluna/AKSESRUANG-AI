"use client";

import "leaflet/dist/leaflet.css";
import React, { useEffect } from "react";
import {
  CircleMarker,
  MapContainer,
  Polyline,
  TileLayer,
  Tooltip,
  useMap,
} from "react-leaflet";
import { Crosshair, Minus, Plus } from "lucide-react";
import {
  CorridorNode,
  LocationId,
  MAP_BOUNDS,
  MAP_CENTER,
  ROUTES,
  STATUS_META,
} from "@/data/corridor";

const MAX_PAN_BOUNDS: [[number, number], [number, number]] = [
  [-6.2495, 106.7935],
  [-6.2365, 106.8085],
];

const TILE_URL =
  process.env.NEXT_PUBLIC_MAP_TILE_URL ||
  "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";

const TILE_ATTRIBUTION =
  process.env.NEXT_PUBLIC_MAP_ATTRIBUTION ||
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors';

interface CorridorMapProps {
  nodes: CorridorNode[];
  origin: LocationId;
  destination: LocationId;
  selectedNodeId: string | null;
  selectedRouteId: "rute-a" | "rute-b";
  colorBlindSafe?: boolean;
  onSelectNode: (id: string | null) => void;
}

/** Custom zoom / recenter controls positioned cleanly above attribution */
function MapControls({ onRecenter }: { onRecenter: () => void }) {
  const map = useMap();
  return (
    <div className="absolute bottom-7 right-3 z-[800] flex flex-col gap-1.5">
      <div className="flex flex-col overflow-hidden rounded-xl border border-[#DCE0D5] bg-white shadow-xs">
        <button
          type="button"
          onClick={() => map.zoomIn()}
          aria-label="Perbesar peta"
          className="flex h-10 w-10 items-center justify-center border-b border-[#EEF0EA] text-[#1C241E] hover:bg-[#F5F6F2]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => map.zoomOut()}
          aria-label="Perkecil peta"
          className="flex h-10 w-10 items-center justify-center text-[#1C241E] hover:bg-[#F5F6F2]"
        >
          <Minus className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      <button
        type="button"
        onClick={() => {
          map.fitBounds(MAP_BOUNDS, { padding: [28, 28] });
          onRecenter();
        }}
        aria-label="Pusatkan peta"
        className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#DCE0D5] bg-white text-[#1C241E] shadow-xs hover:bg-[#F5F6F2]"
      >
        <Crosshair className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}

/** Pan smoothly to a node when selected */
function FlyToSelected({ node }: { node: CorridorNode | null }) {
  const map = useMap();
  useEffect(() => {
    if (node) {
      map.flyTo([node.lat, node.lng], Math.max(map.getZoom(), 18), {
        duration: 0.5,
      });
    }
  }, [node, map]);
  return null;
}

export default function CorridorMap({
  nodes,
  origin,
  destination,
  selectedNodeId,
  selectedRouteId,
  colorBlindSafe = false,
  onSelectNode,
}: CorridorMapProps) {
  const selectedNode = nodes.find((n) => n.id === selectedNodeId) ?? null;

  const orderedRoutes = [...ROUTES].sort(
    (a, b) =>
      Number(a.id === selectedRouteId) - Number(b.id === selectedRouteId)
  );

  return (
    <MapContainer
      center={MAP_CENTER}
      bounds={MAP_BOUNDS}
      boundsOptions={{ padding: [28, 28] }}
      minZoom={15}
      maxZoom={19}
      maxBounds={MAX_PAN_BOUNDS}
      maxBoundsViscosity={0.85}
      zoomControl={false}
      scrollWheelZoom={false}
      attributionControl
      className="h-[320px] w-full sm:h-[380px]"
      style={{ background: "#EAECE2" }}
    >
      <TileLayer
        attribution={TILE_ATTRIBUTION}
        url={TILE_URL}
        maxZoom={19}
        keepBuffer={4}
      />

      {orderedRoutes.map((route) => {
        const isActive = route.id === selectedRouteId;
        return (
          <React.Fragment key={route.id}>
            <Polyline
              positions={route.path}
              pathOptions={{
                color: "#FFFFFF",
                weight: isActive ? 10 : 7,
                opacity: isActive ? 0.92 : 0.65,
                lineCap: "round",
                lineJoin: "round",
              }}
            />
            <Polyline
              positions={route.path}
              pathOptions={{
                color:
                  colorBlindSafe && route.id === "rute-a"
                    ? "#0072B2"
                    : colorBlindSafe && route.id === "rute-b"
                    ? "#D55E00"
                    : route.color,
                weight: isActive ? 6 : 4,
                opacity: isActive ? 1 : 0.55,
                dashArray: route.dashed ? "10 8" : undefined,
                lineCap: "round",
                lineJoin: "round",
              }}
            />
          </React.Fragment>
        );
      })}

      {nodes.map((node) => {
        const isSelected = node.id === selectedNodeId;
        const isOriginNode = node.id === origin;
        const isDestinationNode = node.id === destination;
        const isEndpoint = isOriginNode || isDestinationNode;

        const ringColor = isDestinationNode
          ? "#B91C1C"
          : isOriginNode
          ? "#134E3A"
          : node.routeIds.includes("rute-b") &&
            !node.routeIds.includes("rute-a")
          ? "#5B46C6"
          : "#134E3A";

        const meta = STATUS_META[node.status];
        const fillDot = colorBlindSafe ? meta.cbDotColor : meta.dotColor;
        const symbolPrefix = colorBlindSafe ? `${meta.symbol} ` : "";
        const tooltipBelow = node.id === "taman-literasi";
        const tooltipLabel = isOriginNode
          ? `${symbolPrefix}Awal · ${node.shortName}`
          : isDestinationNode
          ? `${symbolPrefix}Tujuan · ${node.shortName}`
          : `${symbolPrefix}${node.shortName}`;

        return (
          <CircleMarker
            key={node.id}
            center={[node.lat, node.lng]}
            radius={isEndpoint ? 11 : 8.5}
            pathOptions={{
              color: isSelected ? "#0B2E22" : ringColor,
              weight: isSelected ? 4 : 3,
              fillColor: fillDot,
              fillOpacity: 1,
            }}
            eventHandlers={{
              click: () => onSelectNode(isSelected ? null : node.id),
            }}
          >
            <Tooltip
              key={`${node.id}-${origin}-${destination}`}
              direction={tooltipBelow ? "bottom" : "top"}
              offset={tooltipBelow ? [0, 10] : [0, -10]}
              permanent={isEndpoint || isSelected}
              className="aksesruang-tooltip"
            >
              {tooltipLabel}
            </Tooltip>
          </CircleMarker>
        );
      })}

      <FlyToSelected node={selectedNode} />
      <MapControls onRecenter={() => onSelectNode(null)} />
    </MapContainer>
  );
}
