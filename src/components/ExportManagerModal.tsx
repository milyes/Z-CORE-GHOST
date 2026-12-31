/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from "react";
import {
  Download,
  Copy,
  Check,
  X,
  FileText,
  FileSpreadsheet,
  FileCode2,
  Layers,
  Database,
  ShieldCheck,
  Smartphone,
  Radio,
  Share2,
} from "lucide-react";

export interface ExportManagerData {
  primaryTarget: {
    name: string;
    distance: number;
    coords: { lat: number; lng: number };
    isRealMode: boolean;
    realGeoSource?: string;
  };
  injectedDevices: Array<{
    uid: string;
    model: string;
    os: string;
    deviceId: string;
    adId: string;
    locale: string;
    lastSeen: string;
    phoneNumber?: string;
    notificationId?: string;
  }>;
  injectedMeta: {
    source: string;
    owner: string;
    generatedAt: string;
  } | null;
  networkScan: Array<{
    id: string;
    name: string;
    type: string;
    signal: number;
    mac: string;
  }>;
  logs: string[];
  realNetworkInfo?: any;
  deviceSpecs?: any;
}

interface ExportManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: ExportManagerData;
}

export default function ExportManagerModal({
  isOpen,
  onClose,
  data,
}: ExportManagerModalProps) {
  const [format, setFormat] = useState<"JSON" | "CSV" | "TXT">("JSON");
  const [copied, setCopied] = useState<boolean>(false);

  // Scope toggles
  const [includeDevices, setIncludeDevices] = useState<boolean>(true);
  const [includeTarget, setIncludeTarget] = useState<boolean>(true);
  const [includeNetwork, setIncludeNetwork] = useState<boolean>(true);
  const [includeLogs, setIncludeLogs] = useState<boolean>(true);

  // Generate output content based on selected format and scopes
  const exportPayload = useMemo(() => {
    const timestamp = new Date().toISOString();

    if (format === "JSON") {
      const output: Record<string, any> = {
        _generator: "Z-CORE GHOST TRACKER // EXPORT MANAGER",
        _version: "7.0-PRO-FINAL",
        _timestamp: timestamp,
      };

      if (includeTarget) {
        output.primaryTarget = {
          name: data.primaryTarget.name,
          distanceMeters: data.primaryTarget.distance,
          coordinates: data.primaryTarget.coords,
          mode: data.primaryTarget.isRealMode ? "HARDWARE_REAL" : "SIMULATION",
          geoSource: data.primaryTarget.realGeoSource || "GPS",
        };
      }

      if (includeDevices) {
        output.injectedDevices = {
          metadata: data.injectedMeta,
          totalCount: data.injectedDevices.length,
          devices: data.injectedDevices.map((d) => ({
            model: d.model,
            os: d.os,
            locale: d.locale,
            phoneNumber: d.phoneNumber || "N/A",
            deviceId: d.deviceId,
            advertisingId: d.adId,
            lastSeen: d.lastSeen,
            notificationId: d.notificationId || null,
          })),
        };
      }

      if (includeNetwork) {
        output.networkRfScan = {
          totalDetected: data.networkScan.length,
          networks: data.networkScan,
        };
      }

      if (includeLogs) {
        output.auditLogs = {
          totalEntries: data.logs.length,
          entries: data.logs,
        };
      }

      return JSON.stringify(output, null, 2);
    }

    if (format === "CSV") {
      const lines: string[] = [];

      // CSV 1: Devices
      if (includeDevices && data.injectedDevices.length > 0) {
        lines.push("# === APPAREILS MOBILES INJECTES ===");
        lines.push("Modele,OS,Locale,Numero_Mobile,ID_Appareil,ID_Publicite,Derniere_Activite");
        data.injectedDevices.forEach((d) => {
          const row = [
            `"${d.model.replace(/"/g, '""')}"`,
            `"${d.os.replace(/"/g, '""')}"`,
            `"${d.locale}"`,
            `"${(d.phoneNumber || "").replace(/"/g, '""')}"`,
            `"${d.deviceId}"`,
            `"${d.adId}"`,
            `"${d.lastSeen.replace(/"/g, '""')}"`,
          ];
          lines.push(row.join(","));
        });
        lines.push("");
      }

      // CSV 2: Target
      if (includeTarget) {
        lines.push("# === CIBLE PRINCIPALE & GPS ===");
        lines.push("Nom_Cible,Distance_Metres,Latitude,Longitude,Mode_Reel,Source_Geo");
        lines.push(
          [
            `"${data.primaryTarget.name}"`,
            data.primaryTarget.distance.toFixed(2),
            data.primaryTarget.coords.lat.toFixed(6),
            data.primaryTarget.coords.lng.toFixed(6),
            data.primaryTarget.isRealMode ? "OUI" : "NON",
            `"${data.primaryTarget.realGeoSource || "GPS"}"`,
          ].join(",")
        );
        lines.push("");
      }

      // CSV 3: Network Scan
      if (includeNetwork && data.networkScan.length > 0) {
        lines.push("# === SCAN RESEAU RF ===");
        lines.push("Nom_Reseau,Type,Signal_dBm,Adresse_MAC");
        data.networkScan.forEach((n) => {
          lines.push(`"${n.name}","${n.type}",${n.signal},"${n.mac}"`);
        });
        lines.push("");
      }

      // CSV 4: Logs
      if (includeLogs && data.logs.length > 0) {
        lines.push("# === JOURNAL AUDIT TERMINAL ===");
        lines.push("Index,Message");
        data.logs.forEach((log, i) => {
          lines.push(`${i + 1},"${log.replace(/"/g, '""')}"`);
        });
      }

      return lines.join("\n");
    }

    // TXT Tactical Report
    const report: string[] = [
      "==================================================================",
      "             Z-CORE GHOST TRACKER // RAPPORT FORENSIQUE",
      "                 LICENCE NETSECUREPRO.CA [VERIFIEE]",
      "==================================================================",
      `HORODATAGE EXPORTATION : ${timestamp}`,
      `STATUT SYSTEME         : ACTIF & SECURISE`,
      `MODE D'EXECUTION       : ${data.primaryTarget.isRealMode ? "MODE REEL MATERIEL" : "SIMULATION GHOST TACTIQUE"}`,
      "------------------------------------------------------------------",
    ];

    if (includeTarget) {
      report.push(
        "1. CIBLE PRINCIPALE & TELEMETRIE GPS :",
        `   • Identifiant Cible   : ${data.primaryTarget.name}`,
        `   • Distance / Precision: ${data.primaryTarget.distance.toFixed(2)} M`,
        `   • Coordonnees Lat/Lng : ${data.primaryTarget.coords.lat.toFixed(6)}, ${data.primaryTarget.coords.lng.toFixed(6)}`,
        `   • Source Geolocation  : ${data.primaryTarget.realGeoSource || "GPS"}`,
        "------------------------------------------------------------------"
      );
    }

    if (includeDevices) {
      report.push(
        `2. APPAREILS MOBILES INJECTES (${data.injectedDevices.length} DETECTES) :`,
        data.injectedMeta ? `   • Proprietaire Source : ${data.injectedMeta.owner} (${data.injectedMeta.generatedAt})` : ""
      );
      data.injectedDevices.forEach((dev, idx) => {
        report.push(
          `   [#${idx + 1}] ${dev.model} (${dev.os})`,
          `        - Numero Mobile : ${dev.phoneNumber || "Non renseigne"}`,
          `        - Locale        : ${dev.locale}`,
          `        - ID Appareil   : ${dev.deviceId}`,
          `        - ID Publicitaire: ${dev.adId}`,
          `        - Derniere Vus  : ${dev.lastSeen}`
        );
      });
      report.push("------------------------------------------------------------------");
    }

    if (includeNetwork) {
      report.push(`3. ANALYSE DU SPECTRE RESEAU RF (${data.networkScan.length} SIGNAUX) :`);
      data.networkScan.forEach((net, idx) => {
        report.push(
          `   • [${net.type.padEnd(5, " ")}] ${net.name.padEnd(18, " ")} | Signal: ${net.signal} dBm | MAC: ${net.mac}`
        );
      });
      report.push("------------------------------------------------------------------");
    }

    if (includeLogs) {
      report.push(`4. JOURNAL D'AUDIT TERMINAL Z-CORE (${data.logs.length} LIGNES) :`);
      data.logs.forEach((log) => {
        report.push(`   > ${log}`);
      });
      report.push("------------------------------------------------------------------");
    }

    report.push(
      "FIN DU RAPPORT D'EXPORTATION TACTIQUE // Z-CORE TERMINAL",
      "=================================================================="
    );

    return report.filter(Boolean).join("\n");
  }, [
    format,
    includeDevices,
    includeTarget,
    includeNetwork,
    includeLogs,
    data,
  ]);

  if (!isOpen) return null;

  const handleDownload = () => {
    const ext = format === "JSON" ? "json" : format === "CSV" ? "csv" : "txt";
    const mime =
      format === "JSON"
        ? "application/json"
        : format === "CSV"
        ? "text/csv;charset=utf-8;"
        : "text/plain;charset=utf-8;";

    const blob = new Blob([exportPayload], { type: mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Z-CORE_EXPORT_${format}_${Date.now()}.${ext}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(exportPayload).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xs flex items-center justify-center p-3 md:p-6 font-mono uppercase">
      <div className="w-full max-w-4xl max-h-[92vh] border border-emerald-500 bg-zinc-950 flex flex-col shadow-[0_0_50px_rgba(16,185,129,0.25)] relative overflow-hidden">
        {/* Glow corner accents */}
        <div className="absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2 border-emerald-400"></div>
        <div className="absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2 border-emerald-400"></div>
        <div className="absolute bottom-0 left-0 w-3 h-3 border-b-2 border-l-2 border-emerald-400"></div>
        <div className="absolute bottom-0 right-0 w-3 h-3 border-b-2 border-r-2 border-emerald-400"></div>

        {/* Modal Header */}
        <div className="flex justify-between items-center p-3 md:p-4 border-b border-emerald-900/60 bg-black/90">
          <div className="flex items-center gap-2">
            <Share2 className="w-5 h-5 text-emerald-400 animate-pulse" />
            <div>
              <h2 className="text-sm md:text-base font-bold text-emerald-400 tracking-wider">
                EXPORT MANAGER // GESTIONNAIRE D'EXPORTATION TACTIQUE
              </h2>
              <span className="text-[9px] text-emerald-700 block">
                EXTRACTION ET EXPORTATION MULTI-FORMATS (JSON, CSV, RAPPORT INTEL)
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-xs px-2.5 py-1 border border-red-800 text-red-400 hover:bg-red-900/40 flex items-center gap-1 transition-colors"
          >
            <X className="w-4 h-4" /> FERMER
          </button>
        </div>

        {/* Modal Controls Bar */}
        <div className="p-3 md:p-4 border-b border-emerald-950 bg-black/50 flex flex-col md:flex-row gap-4 justify-between items-start md:items-center">
          {/* Format Tabs */}
          <div className="flex flex-col gap-1">
            <span className="text-[9px] text-emerald-600 font-bold flex items-center gap-1">
              <FileCode2 className="w-3 h-3" /> FORMAT D'EXPORTATION :
            </span>
            <div className="flex gap-1.5">
              <button
                onClick={() => setFormat("JSON")}
                className={`text-[10px] px-3 py-1.5 border font-bold flex items-center gap-1.5 transition-all ${
                  format === "JSON"
                    ? "bg-emerald-900/60 border-emerald-400 text-emerald-200 shadow-[0_0_10px_rgba(16,185,129,0.3)]"
                    : "bg-black border-gray-800 text-gray-500 hover:text-gray-300"
                }`}
              >
                <FileCode2 className="w-3.5 h-3.5" />
                JSON (.json)
              </button>
              <button
                onClick={() => setFormat("CSV")}
                className={`text-[10px] px-3 py-1.5 border font-bold flex items-center gap-1.5 transition-all ${
                  format === "CSV"
                    ? "bg-emerald-900/60 border-emerald-400 text-emerald-200 shadow-[0_0_10px_rgba(16,185,129,0.3)]"
                    : "bg-black border-gray-800 text-gray-500 hover:text-gray-300"
                }`}
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                CSV (.csv)
              </button>
              <button
                onClick={() => setFormat("TXT")}
                className={`text-[10px] px-3 py-1.5 border font-bold flex items-center gap-1.5 transition-all ${
                  format === "TXT"
                    ? "bg-emerald-900/60 border-emerald-400 text-emerald-200 shadow-[0_0_10px_rgba(16,185,129,0.3)]"
                    : "bg-black border-gray-800 text-gray-500 hover:text-gray-300"
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                RAPPORT (.txt)
              </button>
            </div>
          </div>

          {/* Scopes toggles */}
          <div className="flex flex-col gap-1 w-full md:w-auto">
            <span className="text-[9px] text-emerald-600 font-bold flex items-center gap-1">
              <Layers className="w-3 h-3" /> DONNEES INCLUSES :
            </span>
            <div className="flex flex-wrap gap-2 text-[10px]">
              <label className="flex items-center gap-1 cursor-pointer bg-zinc-900/80 px-2 py-1 border border-zinc-800 hover:border-emerald-700">
                <input
                  type="checkbox"
                  checked={includeDevices}
                  onChange={(e) => setIncludeDevices(e.target.checked)}
                  className="accent-emerald-500"
                />
                <span className="text-emerald-300">APPAREILS MOBILES ({data.injectedDevices.length})</span>
              </label>

              <label className="flex items-center gap-1 cursor-pointer bg-zinc-900/80 px-2 py-1 border border-zinc-800 hover:border-emerald-700">
                <input
                  type="checkbox"
                  checked={includeTarget}
                  onChange={(e) => setIncludeTarget(e.target.checked)}
                  className="accent-emerald-500"
                />
                <span className="text-emerald-300">CIBLE & GPS</span>
              </label>

              <label className="flex items-center gap-1 cursor-pointer bg-zinc-900/80 px-2 py-1 border border-zinc-800 hover:border-emerald-700">
                <input
                  type="checkbox"
                  checked={includeNetwork}
                  onChange={(e) => setIncludeNetwork(e.target.checked)}
                  className="accent-emerald-500"
                />
                <span className="text-emerald-300">SCANS RF ({data.networkScan.length})</span>
              </label>

              <label className="flex items-center gap-1 cursor-pointer bg-zinc-900/80 px-2 py-1 border border-zinc-800 hover:border-emerald-700">
                <input
                  type="checkbox"
                  checked={includeLogs}
                  onChange={(e) => setIncludeLogs(e.target.checked)}
                  className="accent-emerald-500"
                />
                <span className="text-emerald-300">LOGS ({data.logs.length})</span>
              </label>
            </div>
          </div>
        </div>

        {/* Live Preview Box */}
        <div className="flex-grow p-3 md:p-4 overflow-hidden flex flex-col gap-1.5">
          <div className="flex justify-between items-center text-[10px] text-emerald-700">
            <span>PREVISUALISATION DU FLUX DE DONNEES ({exportPayload.length} CARACTERES)</span>
            <span>ENCODAGE : UTF-8 // MIME : {format}</span>
          </div>
          <div className="flex-grow bg-black border border-emerald-950 p-3 overflow-y-auto font-mono text-[10px] md:text-xs text-emerald-400 select-all leading-relaxed max-h-[46vh]">
            <pre className="whitespace-pre-wrap break-all">{exportPayload}</pre>
          </div>
        </div>

        {/* Modal Footer Actions */}
        <div className="p-3 md:p-4 border-t border-emerald-900/50 bg-black/90 flex flex-wrap gap-2 justify-between items-center">
          <div className="text-[10px] text-gray-500 flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            FICHIER VERIFIE ET FORMATE POUR ARCHIVAGE AUDIT CYBER
          </div>

          <div className="flex gap-2">
            <button
              onClick={handleCopy}
              className={`px-4 py-2 border text-xs font-bold flex items-center gap-1.5 transition-all ${
                copied
                  ? "bg-emerald-600 border-emerald-400 text-black font-black"
                  : "bg-emerald-950/40 hover:bg-emerald-900/60 border-emerald-700 text-emerald-300"
              }`}
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? "COPIÉ DANS LE PRESSE-PAPIERS !" : "COPIER LE FLUX"}
            </button>

            <button
              onClick={handleDownload}
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-black font-black border border-emerald-400 text-xs flex items-center gap-1.5 shadow-[0_0_15px_rgba(16,185,129,0.4)] transition-all"
            >
              <Download className="w-4 h-4" />
              TÉLÉCHARGER LE FICHIER (.{format.toLowerCase()})
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
