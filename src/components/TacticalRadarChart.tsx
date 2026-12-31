/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState, useMemo } from "react";
import * as d3 from "d3";
import {
  Radio,
  Compass,
  Crosshair,
  Maximize2,
  Minimize2,
  Layers,
  ZoomIn,
  ZoomOut,
  Navigation,
  Activity,
  Wifi,
  Bluetooth,
  RadioTower,
  Smartphone,
  Eye,
} from "lucide-react";

export interface RadarTarget {
  id: string;
  name: string;
  type: "PRIMARY" | "WIFI" | "BT" | "CELLULAR" | "INJECTED";
  signal: number; // in dBm, e.g. -30 (very strong) to -95 (very weak)
  distance: number; // in meters
  bearing: number; // 0 to 359 degrees
  mac?: string;
  subLabel?: string;
  isLocked?: boolean;
}

interface TacticalRadarChartProps {
  primaryTarget: {
    name: string;
    distance: number;
    coords?: { lat: number; lng: number };
    isRealMode: boolean;
  };
  networkTargets?: Array<{
    id: string;
    name: string;
    type: string;
    signal: number;
    mac: string;
  }>;
  injectedDevices?: Array<{
    uid: string;
    model: string;
    deviceId: string;
    locale: string;
    phoneNumber?: string;
  }>;
  activeTargetId?: string | null;
  onSelectTarget?: (target: RadarTarget) => void;
  deviceHeading?: number | null; // Gyro alpha
}

export default function TacticalRadarChart({
  primaryTarget,
  networkTargets = [],
  injectedDevices = [],
  activeTargetId,
  onSelectTarget,
  deviceHeading = null,
}: TacticalRadarChartProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [mode, setMode] = useState<"POLAR" | "SPIDER">("POLAR");
  const [rangeZoom, setRangeZoom] = useState<number>(500); // Max distance shown (meters)
  const [useHeadingLock, setUseHeadingLock] = useState<boolean>(false);
  const [sweepActive, setSweepActive] = useState<boolean>(true);
  const [sweepAngle, setSweepAngle] = useState<number>(0);
  const [hoveredTarget, setHoveredTarget] = useState<RadarTarget | null>(null);
  const [selectedTarget, setSelectedTarget] = useState<RadarTarget | null>(null);
  const [isExpanded, setIsExpanded] = useState<boolean>(false);

  // Generate deterministic bearings & distances for secondary and injected targets
  const allTargets: RadarTarget[] = useMemo(() => {
    const list: RadarTarget[] = [];

    // 1. Primary target
    const primBearing = 35; // Default 35 degrees or dynamic
    list.push({
      id: "PRIMARY_TARGET",
      name: primaryTarget.name,
      type: "PRIMARY",
      signal: -Math.min(95, Math.max(30, Math.round(primaryTarget.distance * 0.08 + 42))),
      distance: primaryTarget.distance,
      bearing: primBearing,
      subLabel: primaryTarget.isRealMode ? "MODE REEL MATERIEL" : "LIAISON EXPERT",
      isLocked: !activeTargetId || activeTargetId === "PRIMARY_TARGET",
    });

    // 2. Network scan targets
    networkTargets.forEach((net, idx) => {
      // Deterministic angle based on string hash
      let hash = 0;
      for (let i = 0; i < net.name.length; i++) {
        hash = (hash << 5) - hash + net.name.charCodeAt(i);
      }
      const angle = (Math.abs(hash * 37 + idx * 53)) % 360;
      // Distance derived from signal strength (-30 dBm ~ 15m, -90 dBm ~ 450m)
      const distFromSignal = Math.pow(10, (-net.signal - 30) / 25) * 12;
      const dist = Math.min(rangeZoom * 0.95, Math.max(20, Math.round(distFromSignal)));

      const targetType = net.type.includes("WIFI")
        ? "WIFI"
        : net.type.includes("BT")
          ? "BT"
          : "CELLULAR";

      list.push({
        id: `net-${net.id}`,
        name: net.name,
        type: targetType,
        signal: net.signal,
        distance: dist,
        bearing: angle,
        mac: net.mac,
        subLabel: `${net.type} • ${net.mac}`,
        isLocked: activeTargetId === `net-${net.id}`,
      });
    });

    // 3. Injected mobile devices
    injectedDevices.forEach((dev, idx) => {
      const angle = (140 + idx * 75) % 360;
      const dist = 75 + idx * 90;
      list.push({
        id: `inject-${dev.uid}`,
        name: dev.model,
        type: "INJECTED",
        signal: -48 - idx * 12,
        distance: dist,
        bearing: angle,
        subLabel: dev.phoneNumber ? `N° ${dev.phoneNumber} • ${dev.locale}` : `INJECTÉ • ${dev.locale}`,
        isLocked: activeTargetId === `inject-${dev.uid}`,
      });
    });

    return list;
  }, [primaryTarget, networkTargets, injectedDevices, activeTargetId, rangeZoom]);

  // Handle continuous radar beam sweep rotation
  useEffect(() => {
    if (!sweepActive) return;
    let animId: number;
    let lastTime = performance.now();

    const animate = (currentTime: number) => {
      const delta = currentTime - lastTime;
      lastTime = currentTime;
      // 360 degrees in ~4 seconds
      setSweepAngle((prev) => (prev + (delta * 0.09)) % 360);
      animId = requestAnimationFrame(animate);
    };

    animId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animId);
  }, [sweepActive]);

  // Sync internal selected target
  useEffect(() => {
    const found = allTargets.find((t) => t.isLocked);
    if (found) {
      setSelectedTarget(found);
    }
  }, [allTargets]);

  // Main D3 Rendering Effect
  useEffect(() => {
    if (!svgRef.current) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove(); // Clean slate

    const width = 360;
    const height = 360;
    const radius = Math.min(width, height) / 2 - 28;
    const center = { x: width / 2, y: height / 2 };

    const defs = svg.append("defs");

    // Glow filter
    const filter = defs.append("filter").attr("id", "radar-glow").attr("x", "-50%").attr("y", "-50%").attr("width", "200%").attr("height", "200%");
    filter.append("feGaussianBlur").attr("stdDeviation", "3").attr("result", "coloredBlur");
    const feMerge = filter.append("feMerge");
    feMerge.append("feMergeNode").attr("in", "coloredBlur");
    feMerge.append("feMergeNode").attr("in", "SourceGraphic");

    // Intense blip pulse filter
    const blipFilter = defs.append("filter").attr("id", "blip-glow").attr("x", "-100%").attr("y", "-100%").attr("width", "300%").attr("height", "300%");
    blipFilter.append("feGaussianBlur").attr("stdDeviation", "5").attr("result", "blur");
    const blipMerge = blipFilter.append("feMerge");
    blipMerge.append("feMergeNode").attr("in", "blur");
    blipMerge.append("feMergeNode").attr("in", "SourceGraphic");

    // Radial gradient for radar background
    const bgGradient = defs.append("radialGradient")
      .attr("id", "radar-bg")
      .attr("cx", "50%")
      .attr("cy", "50%")
      .attr("r", "50%");
    bgGradient.append("stop").attr("offset", "0%").attr("stop-color", primaryTarget.isRealMode ? "#350808" : "#022415").attr("stop-opacity", 0.6);
    bgGradient.append("stop").attr("offset", "80%").attr("stop-color", "#000000").attr("stop-opacity", 0.95);
    bgGradient.append("stop").attr("offset", "100%").attr("stop-color", "#000000").attr("stop-opacity", 1);

    // Radar Sweep Beam Conic-like gradient wedge
    const sweepGradient = defs.append("linearGradient")
      .attr("id", "sweep-beam-gradient")
      .attr("x1", "0%")
      .attr("y1", "0%")
      .attr("x2", "100%")
      .attr("y2", "0%");
    sweepGradient.append("stop").attr("offset", "0%").attr("stop-color", primaryTarget.isRealMode ? "#ef4444" : "#10b981").attr("stop-opacity", 0);
    sweepGradient.append("stop").attr("offset", "70%").attr("stop-color", primaryTarget.isRealMode ? "#ef4444" : "#10b981").attr("stop-opacity", 0.15);
    sweepGradient.append("stop").attr("offset", "100%").attr("stop-color", primaryTarget.isRealMode ? "#f87171" : "#34d399").attr("stop-opacity", 0.5);

    const g = svg.append("g")
      .attr("transform", `translate(${center.x}, ${center.y})`);

    // Heading rotation offset (if gyro heading lock is active)
    const rotationOffset = useHeadingLock && deviceHeading !== null ? -deviceHeading : 0;
    const polarGroup = g.append("g")
      .attr("transform", `rotate(${rotationOffset})`)
      .attr("class", "transition-transform duration-300");

    // Draw Background Circle
    polarGroup.append("circle")
      .attr("r", radius)
      .attr("fill", "url(#radar-bg)")
      .attr("stroke", primaryTarget.isRealMode ? "#991b1b" : "#065f46")
      .attr("stroke-width", 1.5);

    // ==========================================
    // MODE 1: POLAR PPI (360° PLAN POSITION INDICATOR)
    // ==========================================
    if (mode === "POLAR") {
      // Distance range rings
      const ringSteps = [0.25, 0.5, 0.75, 1.0];
      const rScale = d3.scaleLinear().domain([0, rangeZoom]).range([0, radius]);

      ringSteps.forEach((step) => {
        const ringR = radius * step;
        const ringDist = Math.round(rangeZoom * step);

        // Circular ring
        polarGroup.append("circle")
          .attr("r", ringR)
          .attr("fill", "none")
          .attr("stroke", primaryTarget.isRealMode ? "#7f1d1d" : "#047857")
          .attr("stroke-width", step === 1.0 ? 1.5 : 0.75)
          .attr("stroke-dasharray", step === 1.0 ? "none" : "3,3")
          .attr("opacity", step === 1.0 ? 0.9 : 0.45);

        // Ring distance text label (displayed on North-East radial)
        polarGroup.append("text")
          .attr("x", ringR * 0.707 + 3)
          .attr("y", -ringR * 0.707 - 3)
          .attr("font-size", "7px")
          .attr("font-family", "JetBrains Mono, monospace")
          .attr("fill", primaryTarget.isRealMode ? "#f87171" : "#10b981")
          .attr("opacity", 0.7)
          .text(`${ringDist}m`);
      });

      // Cardinal axes & tick marks
      const angles = [0, 30, 45, 60, 90, 120, 135, 150, 180, 210, 225, 240, 270, 300, 315, 330];
      angles.forEach((deg) => {
        const isMain = deg % 90 === 0;
        const isSub = deg % 45 === 0;
        const rad = (deg - 90) * (Math.PI / 180);
        const innerR = isMain ? 0 : isSub ? radius * 0.15 : radius * 0.85;

        polarGroup.append("line")
          .attr("x1", Math.cos(rad) * innerR)
          .attr("y1", Math.sin(rad) * innerR)
          .attr("x2", Math.cos(rad) * radius)
          .attr("y2", Math.sin(rad) * radius)
          .attr("stroke", primaryTarget.isRealMode ? "#7f1d1d" : "#065f46")
          .attr("stroke-width", isMain ? 1 : 0.5)
          .attr("stroke-dasharray", isMain ? "none" : "2,4")
          .attr("opacity", isMain ? 0.7 : 0.35);

        // Cardinal and ordinal labels
        if (isSub) {
          const labelDist = radius + 14;
          const labelMap: Record<number, string> = {
            0: "N 000°",
            45: "NE",
            90: "E 090°",
            135: "SE",
            180: "S 180°",
            225: "SW",
            270: "W 270°",
            315: "NW",
          };
          const label = labelMap[deg];
          polarGroup.append("text")
            .attr("x", Math.cos(rad) * labelDist)
            .attr("y", Math.sin(rad) * labelDist + 3)
            .attr("text-anchor", "middle")
            .attr("font-size", isMain ? "8px" : "7px")
            .attr("font-weight", isMain ? "bold" : "normal")
            .attr("font-family", "JetBrains Mono, monospace")
            .attr("fill", isMain ? (primaryTarget.isRealMode ? "#ef4444" : "#34d399") : "#059669")
            .attr("opacity", 0.85)
            .text(label);
        }
      });

      // Center crosshair and inner core
      polarGroup.append("circle")
        .attr("r", 3)
        .attr("fill", primaryTarget.isRealMode ? "#ef4444" : "#10b981")
        .attr("filter", "url(#radar-glow)");

      // Radar Sweep Beam Wedge (Phosphor Trail)
      if (sweepActive) {
        const sweepG = polarGroup.append("g")
          .attr("transform", `rotate(${sweepAngle})`);

        // Wedge sector (trailing 40 degrees)
        const arcGenerator = d3.arc<any>()
          .innerRadius(0)
          .outerRadius(radius)
          .startAngle(-40 * (Math.PI / 180))
          .endAngle(0);

        sweepG.append("path")
          .attr("d", arcGenerator({} as any))
          .attr("fill", "url(#sweep-beam-gradient)")
          .attr("pointer-events", "none");

        // Leading crisp line
        sweepG.append("line")
          .attr("x1", 0)
          .attr("y1", 0)
          .attr("x2", 0)
          .attr("y2", -radius)
          .attr("stroke", primaryTarget.isRealMode ? "#fca5a5" : "#6ee7b7")
          .attr("stroke-width", 1.5)
          .attr("filter", "url(#radar-glow)")
          .attr("pointer-events", "none");
      }

      // Render Target Blips
      const targetsGroup = polarGroup.append("g").attr("class", "targets");

      allTargets.forEach((target) => {
        // Clamp distance to radius for rendering
        const clampedDist = Math.min(rangeZoom, target.distance);
        const rPos = rScale(clampedDist);
        const rad = (target.bearing - 90) * (Math.PI / 180);
        const cx = Math.cos(rad) * rPos;
        const cy = Math.sin(rad) * rPos;

        // Calculate proximity of sweep beam to target angle for sweep illumination
        const angleDiff = Math.abs(((sweepAngle - target.bearing + 540) % 360) - 180);
        const isSweptRecently = angleDiff < 30;

        const isPrimary = target.type === "PRIMARY";
        const isSelected = selectedTarget?.id === target.id;
        const isHovered = hoveredTarget?.id === target.id;

        const targetG = targetsGroup.append("g")
          .attr("transform", `translate(${cx}, ${cy})`)
          .attr("class", "cursor-pointer group/blip")
          .on("click", (e) => {
            e.stopPropagation();
            setSelectedTarget(target);
            onSelectTarget?.(target);
          })
          .on("mouseenter", () => setHoveredTarget(target))
          .on("mouseleave", () => setHoveredTarget(null));

        // Colors per type
        let color = "#10b981"; // Primary / default emerald
        let glowColor = "rgba(16, 185, 129, 0.4)";
        if (isPrimary) {
          color = primaryTarget.isRealMode ? "#ef4444" : "#10b981";
          glowColor = primaryTarget.isRealMode ? "rgba(239, 68, 68, 0.6)" : "rgba(16, 185, 129, 0.6)";
        } else if (target.type === "WIFI") {
          color = "#06b6d4"; // cyan
          glowColor = "rgba(6, 182, 212, 0.4)";
        } else if (target.type === "BT") {
          color = "#3b82f6"; // blue
          glowColor = "rgba(59, 130, 246, 0.4)";
        } else if (target.type === "CELLULAR") {
          color = "#a855f7"; // purple
          glowColor = "rgba(168, 85, 247, 0.4)";
        } else if (target.type === "INJECTED") {
          color = "#f59e0b"; // amber
          glowColor = "rgba(245, 158, 11, 0.5)";
        }

        // Pulse ring if selected or primary
        if (isPrimary || isSelected) {
          targetG.append("circle")
            .attr("r", 9)
            .attr("fill", "none")
            .attr("stroke", color)
            .attr("stroke-width", 1)
            .attr("stroke-dasharray", "2,2")
            .attr("opacity", 0.8)
            .attr("class", "animate-ping");
        }

        // Tactical Target Box / Crosshair
        if (isSelected || isHovered) {
          targetG.append("rect")
            .attr("x", -10)
            .attr("y", -10)
            .attr("width", 20)
            .attr("height", 20)
            .attr("fill", "none")
            .attr("stroke", color)
            .attr("stroke-width", 1.2)
            .attr("stroke-dasharray", "4,2");
        }

        // Main Blip Circle
        targetG.append("circle")
          .attr("r", isPrimary ? 5 : isSelected ? 4.5 : 3.5)
          .attr("fill", color)
          .attr("stroke", "#ffffff")
          .attr("stroke-width", isSelected || isPrimary ? 1.5 : 0.8)
          .attr("filter", isSweptRecently || isSelected ? "url(#blip-glow)" : "url(#radar-glow)")
          .attr("opacity", isSweptRecently ? 1 : 0.85);

        // Blip label (short)
        const labelText = target.name.length > 9 ? target.name.slice(0, 8) + ".." : target.name;
        targetG.append("text")
          .attr("x", 7)
          .attr("y", -6)
          .attr("font-size", "7.5px")
          .attr("font-weight", isPrimary || isSelected ? "bold" : "normal")
          .attr("font-family", "JetBrains Mono, monospace")
          .attr("fill", color)
          .attr("text-shadow", "0 0 4px #000")
          .text(labelText);
      });
    }

    // ==========================================
    // MODE 2: SPIDER MULTI-AXES RADAR CHART
    // ==========================================
    else {
      // 6 tactical metrics: Signal, Stability, Bandwidth, Density, Accuracy, Frequency
      const axes = [
        { key: "signal", label: "FORCE SIGNAL", max: 100 },
        { key: "stability", label: "STABILITE", max: 100 },
        { key: "bandwidth", label: "BANDE PASSANTE", max: 100 },
        { key: "density", label: "DENSITE PAQUETS", max: 100 },
        { key: "accuracy", label: "PRECISION GPS", max: 100 },
        { key: "frequency", label: "FREQ. PING", max: 100 },
      ];

      const numAxes = axes.length;
      const angleStep = (Math.PI * 2) / numAxes;
      const spiderRadius = radius * 0.9;

      // Concentric polygon web
      const levels = [0.25, 0.5, 0.75, 1.0];
      levels.forEach((level) => {
        const polyPoints: [number, number][] = axes.map((_, i) => {
          const a = i * angleStep - Math.PI / 2;
          const r = spiderRadius * level;
          return [Math.cos(a) * r, Math.sin(a) * r];
        });

        polarGroup.append("polygon")
          .attr("points", polyPoints.map((p) => p.join(",")).join(" "))
          .attr("fill", primaryTarget.isRealMode ? "#350808" : "#022415")
          .attr("fill-opacity", level === 1.0 ? 0.2 : 0.08)
          .attr("stroke", primaryTarget.isRealMode ? "#991b1b" : "#047857")
          .attr("stroke-width", level === 1.0 ? 1.2 : 0.7)
          .attr("stroke-dasharray", level === 1.0 ? "none" : "2,3");
      });

      // Axis lines and labels
      axes.forEach((axis, i) => {
        const a = i * angleStep - Math.PI / 2;
        const x = Math.cos(a) * spiderRadius;
        const y = Math.sin(a) * spiderRadius;

        // Line
        polarGroup.append("line")
          .attr("x1", 0)
          .attr("y1", 0)
          .attr("x2", x)
          .attr("y2", y)
          .attr("stroke", primaryTarget.isRealMode ? "#7f1d1d" : "#065f46")
          .attr("stroke-width", 1);

        // Label
        const labelR = spiderRadius + 18;
        const lx = Math.cos(a) * labelR;
        const ly = Math.sin(a) * labelR;
        polarGroup.append("text")
          .attr("x", lx)
          .attr("y", ly + 3)
          .attr("text-anchor", "middle")
          .attr("font-size", "7px")
          .attr("font-weight", "bold")
          .attr("font-family", "JetBrains Mono, monospace")
          .attr("fill", primaryTarget.isRealMode ? "#f87171" : "#34d399")
          .text(axis.label);
      });

      // Calculate polygons for:
      // (a) Primary Target
      const primSignalPct = Math.min(100, Math.max(25, 100 - (primaryTarget.distance * 0.1)));
      const primAccuracyPct = Math.min(100, Math.max(30, 100 - (primaryTarget.distance * 0.05)));
      const primMetrics = [
        primSignalPct,
        85, // Stability
        primaryTarget.isRealMode ? 90 : 75, // Bandwidth
        primaryTarget.isRealMode ? 82 : 68, // Density
        primAccuracyPct,
        92, // Ping Frequency
      ];

      const primPolygonPoints: [number, number][] = primMetrics.map((val, i) => {
        const a = i * angleStep - Math.PI / 2;
        const r = (val / 100) * spiderRadius;
        return [Math.cos(a) * r, Math.sin(a) * r];
      });

      polarGroup.append("polygon")
        .attr("points", primPolygonPoints.map((p) => p.join(",")).join(" "))
        .attr("fill", primaryTarget.isRealMode ? "rgba(239, 68, 68, 0.35)" : "rgba(16, 185, 129, 0.35)")
        .attr("stroke", primaryTarget.isRealMode ? "#ef4444" : "#10b981")
        .attr("stroke-width", 2)
        .attr("filter", "url(#radar-glow)");

      primPolygonPoints.forEach(([px, py]) => {
        polarGroup.append("circle")
          .attr("cx", px)
          .attr("cy", py)
          .attr("r", 3)
          .attr("fill", primaryTarget.isRealMode ? "#f87171" : "#34d399")
          .attr("stroke", "#ffffff")
          .attr("stroke-width", 1);
      });

      // (b) Selected secondary target polygon (if not primary)
      if (selectedTarget && selectedTarget.type !== "PRIMARY") {
        const secSignalPct = Math.min(100, Math.max(20, (selectedTarget.signal + 100) * 1.4));
        const secMetrics = [
          secSignalPct,
          65,
          50,
          70,
          60,
          75,
        ];

        const secPolygonPoints: [number, number][] = secMetrics.map((val, i) => {
          const a = i * angleStep - Math.PI / 2;
          const r = (val / 100) * spiderRadius;
          return [Math.cos(a) * r, Math.sin(a) * r];
        });

        polarGroup.append("polygon")
          .attr("points", secPolygonPoints.map((p) => p.join(",")).join(" "))
          .attr("fill", "rgba(59, 130, 246, 0.25)")
          .attr("stroke", "#3b82f6")
          .attr("stroke-width", 1.5)
          .attr("stroke-dasharray", "4,2");

        secPolygonPoints.forEach(([px, py]) => {
          polarGroup.append("circle")
            .attr("cx", px)
            .attr("cy", py)
            .attr("r", 2.5)
            .attr("fill", "#60a5fa");
        });
      }
    }
  }, [
    allTargets,
    mode,
    rangeZoom,
    useHeadingLock,
    deviceHeading,
    sweepActive,
    sweepAngle,
    selectedTarget,
    hoveredTarget,
    primaryTarget.isRealMode,
    onSelectTarget,
  ]);

  // Display target for the HUD
  const activeDisplayTarget = hoveredTarget || selectedTarget || allTargets[0];

  return (
    <div
      ref={containerRef}
      className={`border rounded-sm p-3 relative flex flex-col transition-all overflow-hidden font-mono ${
        primaryTarget.isRealMode
          ? "border-red-900/50 bg-zinc-950/90 shadow-[0_0_20px_rgba(239,68,68,0.15)]"
          : "border-emerald-900/50 bg-zinc-950/80 shadow-[0_0_20px_rgba(16,185,129,0.1)]"
      } ${isExpanded ? "col-span-full z-40" : ""}`}
    >
      {/* Header with Mode Toggle & Stats */}
      <div className="flex justify-between items-center border-b pb-2 mb-3 border-emerald-900/40">
        <div className="flex items-center gap-2">
          <Radio className={`w-4 h-4 ${primaryTarget.isRealMode ? "text-red-400" : "text-emerald-400"} animate-pulse`} />
          <span className={`text-xs md:text-sm font-bold tracking-wider ${primaryTarget.isRealMode ? "text-red-400" : "text-emerald-400"}`}>
            RADAR TACTIQUE D3 {mode === "POLAR" ? "360° PPI" : "SPIDER MULTI-AXES"}
          </span>
          <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-950/60 border border-emerald-800/60 text-emerald-300">
            {allTargets.length} CIBLES
          </span>
        </div>

        {/* View mode buttons */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setMode(mode === "POLAR" ? "SPIDER" : "POLAR")}
            className={`text-[9px] px-2 py-0.5 border transition-all ${
              mode === "POLAR"
                ? "bg-emerald-900/40 border-emerald-500 text-emerald-300"
                : "bg-blue-900/40 border-blue-500 text-blue-300"
            }`}
            title="Basculer vue radar polaire / araignée multi-axes"
          >
            [ {mode} ]
          </button>

          <button
            onClick={() => setSweepActive(!sweepActive)}
            className={`text-[9px] px-1.5 py-0.5 border ${
              sweepActive
                ? "bg-emerald-900/30 border-emerald-700 text-emerald-400"
                : "bg-gray-900 border-gray-700 text-gray-500"
            }`}
            title={sweepActive ? "Mettre en pause le balayage" : "Relancer le balayage"}
          >
            {sweepActive ? "BALAYAGE ON" : "BALAYAGE OFF"}
          </button>

          {deviceHeading !== null && (
            <button
              onClick={() => setUseHeadingLock(!useHeadingLock)}
              className={`text-[9px] px-1.5 py-0.5 border flex items-center gap-1 ${
                useHeadingLock
                  ? "bg-amber-900/40 border-amber-500 text-amber-300"
                  : "bg-gray-900 border-gray-700 text-gray-500"
              }`}
              title="Aligner le cap radar avec le gyroscope réel de l'appareil"
            >
              <Compass className="w-2.5 h-2.5" />
              {useHeadingLock ? `${Math.round(deviceHeading)}°` : "CAP FIXE"}
            </button>
          )}

          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="text-[9px] p-1 border border-gray-800 hover:border-emerald-700 text-gray-400 hover:text-emerald-300"
            title={isExpanded ? "Réduire" : "Agrandir le radar"}
          >
            {isExpanded ? <Minimize2 className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
          </button>
        </div>
      </div>

      {/* Main Radar Screen & Tactical Telemetry */}
      <div className={`flex flex-col ${isExpanded ? "lg:flex-row items-center justify-around" : "items-center"} gap-3 w-full`}>
        {/* SVG D3 Canvas */}
        <div className={`relative flex items-center justify-center shrink-0 w-full ${isExpanded ? "max-w-[340px]" : "max-w-[280px]"} aspect-square`}>
          <svg
            ref={svgRef}
            viewBox="0 0 360 360"
            className="w-full h-full select-none"
          />

          {/* Quick Range Zoom Overlay Controls */}
          {mode === "POLAR" && (
            <div className="absolute bottom-2 left-2 flex gap-1 z-10">
              {[100, 250, 500, 1000].map((zoom) => (
                <button
                  key={zoom}
                  onClick={() => setRangeZoom(zoom)}
                  className={`text-[8px] px-1.5 py-0.5 border transition-all ${
                    rangeZoom === zoom
                      ? "bg-emerald-700/60 border-emerald-400 text-white font-bold"
                      : "bg-black/80 border-emerald-900/60 text-emerald-500 hover:border-emerald-600"
                  }`}
                >
                  {zoom}M
                </button>
              ))}
            </div>
          )}

          {/* Sweep Angle readout */}
          {mode === "POLAR" && (
            <div className="absolute top-2 left-2 text-[8px] text-emerald-600 bg-black/60 px-1.5 py-0.5 border border-emerald-950">
              BALAYEUR: {Math.round(sweepAngle).toString().padStart(3, "0")}°
            </div>
          )}

          {/* Compass / Heading lock status */}
          <div className="absolute top-2 right-2 text-[8px] text-emerald-600 bg-black/60 px-1.5 py-0.5 border border-emerald-950 flex items-center gap-1">
            <Crosshair className="w-2.5 h-2.5" />
            RADAR-PPI // {rangeZoom}M
          </div>
        </div>

        {/* Tactical Target HUD Panel */}
        <div className="w-full flex-grow flex flex-col justify-between self-stretch bg-black/70 border border-emerald-900/40 p-3 rounded-sm text-xs">
          <div>
            <div className="flex items-center justify-between border-b border-emerald-900/40 pb-1.5 mb-2">
              <span className="text-[10px] text-emerald-600 uppercase font-bold flex items-center gap-1.5">
                <Crosshair className="w-3.5 h-3.5 text-emerald-400" />
                VERROUILLAGE TELEMETRIE
              </span>
              <span className={`text-[9px] px-1.5 py-0.2 rounded border font-mono ${
                activeDisplayTarget.type === "PRIMARY"
                  ? "bg-emerald-950 border-emerald-500 text-emerald-300"
                  : activeDisplayTarget.type === "INJECTED"
                    ? "bg-amber-950 border-amber-500 text-amber-300"
                    : "bg-blue-950 border-blue-500 text-blue-300"
              }`}>
                {activeDisplayTarget.type}
              </span>
            </div>

            {/* Target Details Grid */}
            <div className="space-y-1.5 font-mono text-[11px]">
              <div className="flex justify-between items-center bg-zinc-900/60 px-2 py-1 border border-zinc-800">
                <span className="text-gray-500 text-[10px]">CIBLE:</span>
                <span className="text-emerald-300 font-bold truncate max-w-[150px]">
                  {activeDisplayTarget.name}
                </span>
              </div>

              <div className="flex justify-between items-center bg-zinc-900/60 px-2 py-1 border border-zinc-800">
                <span className="text-gray-500 text-[10px]">AZIMUT / CAP:</span>
                <span className="text-emerald-400 font-bold">
                  {Math.round(activeDisplayTarget.bearing).toString().padStart(3, "0")}° (
                  {activeDisplayTarget.bearing >= 337.5 || activeDisplayTarget.bearing < 22.5
                    ? "N"
                    : activeDisplayTarget.bearing < 67.5
                      ? "NE"
                      : activeDisplayTarget.bearing < 112.5
                        ? "E"
                        : activeDisplayTarget.bearing < 157.5
                          ? "SE"
                          : activeDisplayTarget.bearing < 202.5
                            ? "S"
                            : activeDisplayTarget.bearing < 247.5
                              ? "SW"
                              : activeDisplayTarget.bearing < 292.5
                                ? "W"
                                : "NW"}
                  )
                </span>
              </div>

              <div className="flex justify-between items-center bg-zinc-900/60 px-2 py-1 border border-zinc-800">
                <span className="text-gray-500 text-[10px]">DISTANCE ESTIMEE:</span>
                <span className="text-red-400 font-bold">
                  {activeDisplayTarget.distance.toFixed(1)} M
                </span>
              </div>

              <div className="flex justify-between items-center bg-zinc-900/60 px-2 py-1 border border-zinc-800">
                <span className="text-gray-500 text-[10px]">FORCE DU SIGNAL:</span>
                <div className="flex items-center gap-2">
                  <span className={`${activeDisplayTarget.signal > -60 ? "text-emerald-400" : activeDisplayTarget.signal > -75 ? "text-amber-400" : "text-red-400"} font-bold`}>
                    {activeDisplayTarget.signal} dBm
                  </span>
                  <div className="w-12 h-1.5 bg-gray-900 border border-gray-700 flex">
                    <div
                      className={`h-full ${
                        activeDisplayTarget.signal > -60
                          ? "bg-emerald-500"
                          : activeDisplayTarget.signal > -75
                            ? "bg-amber-500"
                            : "bg-red-500"
                      }`}
                      style={{
                        width: `${Math.min(100, Math.max(10, (activeDisplayTarget.signal + 100) * 1.4))}%`,
                      }}
                    ></div>
                  </div>
                </div>
              </div>

              {activeDisplayTarget.mac && (
                <div className="flex justify-between items-center bg-zinc-900/60 px-2 py-1 border border-zinc-800">
                  <span className="text-gray-500 text-[10px]">ADRESSE MAC:</span>
                  <span className="text-gray-400 font-mono text-[10px]">
                    {activeDisplayTarget.mac}
                  </span>
                </div>
              )}

              {activeDisplayTarget.subLabel && (
                <div className="text-[10px] text-emerald-700 italic border-t border-emerald-950 pt-1">
                  {activeDisplayTarget.subLabel}
                </div>
              )}
            </div>
          </div>

          {/* Quick Target Select List Chips */}
          <div className="mt-3 pt-2 border-t border-emerald-950">
            <span className="text-[9px] text-gray-500 block mb-1">CIBLES DETECTEES SUR LE RADAR:</span>
            <div className="flex flex-wrap gap-1 max-h-20 overflow-y-auto">
              {allTargets.map((t) => {
                const isSel = (selectedTarget?.id || allTargets[0].id) === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => {
                      setSelectedTarget(t);
                      onSelectTarget?.(t);
                    }}
                    className={`text-[8px] px-1.5 py-0.5 border transition-all truncate max-w-[110px] ${
                      isSel
                        ? "bg-emerald-900/60 border-emerald-400 text-emerald-200 font-bold"
                        : "bg-black/60 border-gray-800 text-gray-400 hover:border-gray-600"
                    }`}
                  >
                    {t.name} ({t.signal}dBm)
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
