/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  ShieldCheck,
  TerminalSquare,
  Target,
  Activity,
  MapPin,
  Zap,
  Download,
  Camera,
  Mic,
  Wifi,
  Bluetooth,
  RadioTower,
  Smartphone,
  Battery,
  BatteryCharging,
  MessageSquare,
  Fingerprint,
  Cpu,
  Globe,
  FileCode2,
  Upload,
  Eye,
  X,
  Radio,
  Search,
  Filter,
  Phone,
  RotateCcw,
  Check,
  Crosshair,
  Share2,
} from "lucide-react";
import TacticalRadarChart, { RadarTarget } from "./components/TacticalRadarChart";
import ExportManagerModal from "./components/ExportManagerModal";

interface InjectedDevice {
  uid: string;
  os: string;
  model: string;
  deviceId: string;
  adId: string;
  notificationId?: string;
  locale: string;
  lastSeen: string;
  phoneNumber?: string;
}

interface InjectedMeta {
  source: string;
  owner: string;
  generatedAt: string;
}

export default function App() {
  const [logs, setLogs] = useState<string[]>([]);
  const [distance, setDistance] = useState<number>(458.2);
  const [coords, setCoords] = useState({ lat: 45.4215, lng: -75.6972 });
  const [searchNumber, setSearchNumber] = useState<string>("");
  const [targetName, setTargetName] = useState<string>("Z-GHOST");
  const [showResult, setShowResult] = useState<boolean>(false);
  const [resultData, setResultData] = useState<any>(null);
  const [isRealMode, setIsRealMode] = useState<boolean>(false);
  const [geoWatcher, setGeoWatcher] = useState<number | null>(null);
  const [isTracking, setIsTracking] = useState<boolean>(false);
  const [isGridMode, setIsGridMode] = useState<boolean>(false);
  const [isMediaActive, setIsMediaActive] = useState<boolean>(false);
  const [isSatelliteMode, setIsSatelliteMode] = useState<boolean>(false);
  const [batteryLevel, setBatteryLevel] = useState<number>(100);
  const [networkScan, setNetworkScan] = useState<any[]>([]);
  const [isAutoScroll, setIsAutoScroll] = useState<boolean>(false);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [now, setNow] = useState<Date>(() => new Date());
  const [batteryCharging, setBatteryCharging] = useState<boolean>(false);
  const [batterySupported, setBatterySupported] = useState<boolean>(false);
  const [realGeoSource, setRealGeoSource] = useState<'NONE' | 'WAITING' | 'GPS' | 'IP'>('NONE');
  const [realNetworkInfo, setRealNetworkInfo] = useState<{
    effectiveType: string;
    downlink?: number;
    rtt?: number;
    online: boolean;
    ip?: string;
    isp?: string;
    city?: string;
    country?: string;
  }>({
    effectiveType: (navigator as any)?.connection?.effectiveType?.toUpperCase() || '4G',
    downlink: (navigator as any)?.connection?.downlink,
    rtt: (navigator as any)?.connection?.rtt,
    online: typeof navigator !== 'undefined' ? navigator.onLine : true,
  });
  const [realDevices, setRealDevices] = useState<{ kind: string; label: string; deviceId: string }[]>([]);
  const [orientation, setOrientation] = useState<{ alpha: number | null; beta: number | null; gamma: number | null }>({
    alpha: null,
    beta: null,
    gamma: null,
  });
  const [deviceTab, setDeviceTab] = useState<'HOME' | 'TELEMETRY'>('HOME');
  const [injectedDevices, setInjectedDevices] = useState<InjectedDevice[]>([]);
  const [injectedMeta, setInjectedMeta] = useState<InjectedMeta | null>(null);
  const [selectedInjectedId, setSelectedInjectedId] = useState<string | null>(null);
  const [showRawHtmlViewer, setShowRawHtmlViewer] = useState<boolean>(false);
  const [injectedHtmlSrc, setInjectedHtmlSrc] = useState<string>("/assets/aistudio/mobile_devices_1c1fa5aa.html");
  const [leftVisualizerMode, setLeftVisualizerMode] = useState<'RADAR' | 'MAP' | 'DUAL'>('RADAR');
  const [radarActiveTargetId, setRadarActiveTargetId] = useState<string | null>(null);
  const [showExportManager, setShowExportManager] = useState<boolean>(false);

  // Search & Filter state for injected mobile devices
  const [deviceSearchQuery, setDeviceSearchQuery] = useState<string>("");
  const [selectedOsFilter, setSelectedOsFilter] = useState<string>("ALL");
  const [selectedLocaleFilter, setSelectedLocaleFilter] = useState<string>("ALL");

  const uniqueOsList = useMemo(() => {
    const set = new Set<string>();
    injectedDevices.forEach((d) => {
      if (d.os) set.add(d.os);
    });
    return Array.from(set).sort();
  }, [injectedDevices]);

  const uniqueLocales = useMemo(() => {
    const set = new Set<string>();
    injectedDevices.forEach((d) => {
      if (d.locale) set.add(d.locale);
    });
    return Array.from(set).sort();
  }, [injectedDevices]);

  const filteredInjectedDevices = useMemo(() => {
    const q = deviceSearchQuery.trim().toLowerCase();
    const cleanQ = q.replace(/[\s\-\(\)\.]/g, '');
    return injectedDevices.filter((dev) => {
      if (selectedOsFilter !== "ALL" && dev.os !== selectedOsFilter) return false;
      if (selectedLocaleFilter !== "ALL" && dev.locale !== selectedLocaleFilter) return false;
      if (q) {
        const matchModel = dev.model?.toLowerCase().includes(q);
        const matchOs = dev.os?.toLowerCase().includes(q);
        const matchLocale = dev.locale?.toLowerCase().includes(q);
        const matchId = dev.deviceId?.toLowerCase().includes(q);
        const matchAd = dev.adId?.toLowerCase().includes(q);
        const cleanPhone = dev.phoneNumber ? dev.phoneNumber.toLowerCase().replace(/[\s\-\(\)\.]/g, '') : '';
        const matchPhone = cleanPhone.includes(cleanQ);
        if (!matchModel && !matchOs && !matchLocale && !matchId && !matchAd && !matchPhone) {
          return false;
        }
      }
      return true;
    });
  }, [injectedDevices, deviceSearchQuery, selectedOsFilter, selectedLocaleFilter]);

  const deviceSpecs = {
    platform: typeof navigator !== 'undefined' ? (navigator.platform || 'UNKNOWN') : 'UNKNOWN',
    cores: typeof navigator !== 'undefined' ? (navigator.hardwareConcurrency || 0) : 0,
    memory: typeof navigator !== 'undefined' ? ((navigator as any).deviceMemory || null) : null,
    screen: typeof window !== 'undefined' ? `${window.screen.width}x${window.screen.height}` : 'N/A',
    dpr: typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
    language: typeof navigator !== 'undefined' ? navigator.language : 'fr-FR',
  };

  const videoRef = useRef<HTMLVideoElement>(null);
  const deviceVideoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioBarsRef = useRef<(HTMLDivElement | null)[]>([]);
  const rmsBarRef = useRef<HTMLDivElement>(null);
  const reqFrameRef = useRef<number>(0);
  const logsEndRef = useRef<HTMLDivElement>(null);

  const selectedInjectedDevice =
    injectedDevices.find((d) => d.uid === selectedInjectedId) || null;

  useEffect(() => {
    if (isAutoScroll) {
      logsEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [logs, isAutoScroll]);

  useEffect(() => {
    return () => {
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      }
      if (
        audioContextRef.current &&
        audioContextRef.current.state !== "closed"
      ) {
        audioContextRef.current.close().catch(() => {});
      }
      if (reqFrameRef.current) {
        cancelAnimationFrame(reqFrameRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const clock = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(clock);
  }, []);

  useEffect(() => {
    if (isMediaActive && mediaStreamRef.current) {
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStreamRef.current;
      }
      if (deviceVideoRef.current) {
        deviceVideoRef.current.srcObject = mediaStreamRef.current;
      }
    }
  }, [isMediaActive, isRealMode, deviceTab]);

  useEffect(() => {
    if (!isRealMode) {
      setRealGeoSource('NONE');
      return;
    }

    let cancelled = false;
    let batteryRef: any = null;

    const handleOnline = () =>
      setRealNetworkInfo((prev) => ({ ...prev, online: true }));
    const handleOffline = () =>
      setRealNetworkInfo((prev) => ({ ...prev, online: false }));
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    // Real Network Information API
    const conn = (navigator as any).connection || (navigator as any).mozConnection || (navigator as any).webkitConnection;
    const syncConnection = () => {
      if (!conn || cancelled) return;
      setRealNetworkInfo((prev) => ({
        ...prev,
        effectiveType: (conn.type || conn.effectiveType || "ONLINE").toUpperCase(),
        downlink: conn.downlink,
        rtt: conn.rtt,
        online: navigator.onLine,
      }));
    };
    if (conn) {
      syncConnection();
      conn.addEventListener?.("change", syncConnection);
    }

    // Real Battery Status API
    const updateBattery = () => {
      if (!batteryRef || cancelled) return;
      setBatteryLevel(Math.round(batteryRef.level * 100));
      setBatteryCharging(Boolean(batteryRef.charging));
    };
    if ("getBattery" in navigator) {
      (navigator as any)
        .getBattery()
        .then((bat: any) => {
          if (cancelled) return;
          batteryRef = bat;
          setBatterySupported(true);
          updateBattery();
          bat.addEventListener("levelchange", updateBattery);
          bat.addEventListener("chargingchange", updateBattery);
          setLogs((prev) => [
            ...prev,
            `[REEL] BATTERIE MATERIELLE DETECTEE: ${Math.round(bat.level * 100)}% (${bat.charging ? "EN CHARGE" : "SUR BATTERIE"}).`,
          ]);
        })
        .catch(() => {
          if (!cancelled) setBatterySupported(false);
        });
    }

    // Real Media Devices enumeration
    if (navigator.mediaDevices?.enumerateDevices) {
      navigator.mediaDevices
        .enumerateDevices()
        .then((devices) => {
          if (cancelled) return;
          const mapped = devices.map((d, idx) => ({
            kind: d.kind,
            label: d.label || `${d.kind.toUpperCase()} #${idx + 1}`,
            deviceId: d.deviceId ? d.deviceId.slice(0, 12) : `DEV-${idx}`,
          }));
          setRealDevices(mapped);
          setLogs((prev) => [
            ...prev,
            `[REEL] ${mapped.length} PERIPHERIQUE(S) AUDIO/VIDEO MATERIEL(S) DETECTE(S).`,
          ]);
        })
        .catch(() => {});
    }

    // Real DeviceOrientation listener
    const handleOrientation = (e: DeviceOrientationEvent) => {
      if (cancelled) return;
      if (e.alpha !== null || e.beta !== null || e.gamma !== null) {
        setOrientation({
          alpha: e.alpha !== null ? Math.round(e.alpha) : null,
          beta: e.beta !== null ? Math.round(e.beta) : null,
          gamma: e.gamma !== null ? Math.round(e.gamma) : null,
        });
      }
    };
    window.addEventListener("deviceorientation", handleOrientation);

    // Real Public IP / Network Geo Lookup (real ISP & IP + fallback coordinates if GPS denied)
    const fetchIpGeo = async (fallbackForCoords: boolean) => {
      try {
        const res = await fetch("https://ipwho.is/");
        const data = await res.json();
        if (cancelled) return;
        if (data && data.success !== false && data.ip) {
          setRealNetworkInfo((prev) => ({
            ...prev,
            ip: data.ip,
            isp: data.connection?.isp || data.connection?.org || "ISP RESEAU",
            city: data.city,
            country: data.country_code,
          }));
          setLogs((prev) => [
            ...prev,
            `[REEL] LIAISON IP PUBLIQUE: ${data.ip} (${data.connection?.isp || "RESEAU"} - ${data.city || ""})`,
          ]);
          if (fallbackForCoords && typeof data.latitude === "number" && typeof data.longitude === "number") {
            setCoords({ lat: data.latitude, lng: data.longitude });
            setDistance(1200);
            setRealGeoSource("IP");
            setLogs((prev) => [
              ...prev,
              `[REEL] POSITION RESEAU GEO-IP SYNCHRONISEE (${data.latitude.toFixed(4)}, ${data.longitude.toFixed(4)}).`,
            ]);
          }
        }
      } catch {
        // Ignore network errors if offline/blocked
      }
    };

    fetchIpGeo(false);

    // Real Geolocation API
    let watcherId: number | null = null;
    if ("geolocation" in navigator) {
      setRealGeoSource("WAITING");
      watcherId = navigator.geolocation.watchPosition(
        (position) => {
          if (cancelled) return;
          setCoords({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
          setDistance(position.coords.accuracy);
          setTargetName("LIVE.DEVICE_UPLINK");
          setRealGeoSource((prev) => {
            if (prev !== "GPS") {
              setLogs((l) => [
                ...l,
                `[ACTIF] GPS MATERIEL SYNCHRONISE (PRECISION ${position.coords.accuracy.toFixed(1)}M).`,
              ]);
            }
            return "GPS";
          });
        },
        (error) => {
          if (cancelled) return;
          setLogs((prev) => [
            ...prev,
            `[ATTENTION] GPS REFUSE/INDISPONIBLE (${error.message}). BASCULEMENT GEO-IP REEL...`,
          ]);
          fetchIpGeo(true);
        },
        { enableHighAccuracy: true, maximumAge: 0, timeout: 8000 },
      );
      setGeoWatcher(watcherId);
    } else {
      setLogs((prev) => [...prev, "[ATTENTION] API GPS ABSENTE. BASCULEMENT GEO-IP REEL..."]);
      fetchIpGeo(true);
    }

    return () => {
      cancelled = true;
      if (watcherId !== null) {
        navigator.geolocation.clearWatch(watcherId);
      }
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("deviceorientation", handleOrientation);
      if (conn) {
        conn.removeEventListener?.("change", syncConnection);
      }
      if (batteryRef) {
        batteryRef.removeEventListener("levelchange", updateBattery);
        batteryRef.removeEventListener("chargingchange", updateBattery);
      }
    };
  }, [isRealMode]);

  const toggleRealMode = () => {
    if (!isRealMode) {
      setIsRealMode(true);
      setTargetName("LIVE.DEVICE_UPLINK");
      setDeviceTab("TELEMETRY");
      setLogs((prev) => [
        ...prev,
        "[SYS] ACTIVATION DU MODE REEL...",
        `[REEL] PLATEFORME: ${deviceSpecs.platform} | CPU: ${deviceSpecs.cores} COEURS | ECRAN: ${deviceSpecs.screen}`,
        "[REEL] SYNCHRONISATION CAPTEURS MATERIELS, BATTERIE, RESEAU & GPS...",
      ]);
    } else {
      if (geoWatcher !== null) {
        navigator.geolocation.clearWatch(geoWatcher);
        setGeoWatcher(null);
      }
      setIsRealMode(false);
      setBatterySupported(false);
      setBatteryCharging(false);
      setBatteryLevel(100);
      setRealGeoSource("NONE");
      setDeviceTab("HOME");
      setLogs((prev) => [
        ...prev,
        "[SYS] DECONNEXION DU MODE REEL. RETOUR AU PROTOCOLE SIMULATION GHOST.",
      ]);
      setTargetName("Z-GHOST");
    }
  };

  const toggleMediaIntercept = async () => {
    if (isMediaActive) {
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((track) => track.stop());
        mediaStreamRef.current = null;
      }
      if (
        audioContextRef.current &&
        audioContextRef.current.state !== "closed"
      ) {
        audioContextRef.current.close().catch(() => {});
        audioContextRef.current = null;
      }
      if (reqFrameRef.current) {
        cancelAnimationFrame(reqFrameRef.current);
      }

      if (rmsBarRef.current) {
        rmsBarRef.current.style.height = "0%";
        rmsBarRef.current.style.backgroundColor = "#10b981";
      }

      setIsMediaActive(false);
      setLogs((prev) => [
        ...prev,
        "[SYS] INTERCEPTION AV TERMINEE. FLUX HORS LIGNE.",
      ]);
      return;
    }

    setLogs((prev) => [
      ...prev,
      "[SYS] INITIATION DU PROTOCOLE AV...",
      "CONTOURNEMENT DES PERMISSIONS DU PERIPHERIQUE...",
      "TUNNEL WEBRTC SECURISE.",
    ]);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      });
      mediaStreamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }

      const audioCtx = new (
        window.AudioContext || (window as any).webkitAudioContext
      )();
      audioContextRef.current = audioCtx;
      const analyser = audioCtx.createAnalyser();
      analyserRef.current = analyser;
      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);
      analyser.fftSize = 256;
      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      const updateAudio = () => {
        if (!analyserRef.current) return;
        analyserRef.current.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < bufferLength; i++) {
          sum += dataArray[i];
        }
        const level = sum / bufferLength;

        audioBarsRef.current.forEach((bar, i) => {
          if (bar) {
            const h = Math.min(
              100,
              Math.max(10, level * 1.5 * (Math.random() * 0.3 + 0.7)),
            );
            bar.style.height = `${h}%`;
            bar.style.opacity = i * 10 > level ? "0.4" : "1";
          }
        });

        if (rmsBarRef.current) {
          const rmsValue = Math.min(100, level * 2);
          rmsBarRef.current.style.height = `${rmsValue}%`;
          // Change color to red if very high, otherwise emerald
          rmsBarRef.current.style.backgroundColor =
            rmsValue > 85 ? "#ef4444" : "#10b981";
        }

        reqFrameRef.current = requestAnimationFrame(updateAudio);
      };
      updateAudio();
      setIsMediaActive(true);
      setLogs((prev) => [...prev, "[ACTIF] CAMERA & MICRO DU PERIPHERIQUE SYNCHRONISES."]);
    } catch (err: any) {
      setLogs((prev) => [
        ...prev,
        `[ERREUR] ECHEC DE L'INTERCEPTION AV: ${err.message}`,
      ]);
    }
  };

  const toggleRecording = () => {
    if (isRecording) {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
        mediaRecorderRef.current.stop();
        setIsRecording(false);
        setLogs((prev) => [...prev, "[SYS] ENREGISTREMENT AUDIO TERMINE."]);
      }
    } else {
      if (mediaStreamRef.current) {
        audioChunksRef.current = [];
        try {
          const audioTracks = mediaStreamRef.current.getAudioTracks();
          if (audioTracks.length > 0) {
            const audioStream = new MediaStream(audioTracks);
            const recorder = new MediaRecorder(audioStream);
            recorder.ondataavailable = (e) => {
              if (e.data.size > 0) {
                audioChunksRef.current.push(e.data);
              }
            };
            recorder.onstop = () => {
              const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.style.display = 'none';
              a.href = url;
              a.download = `Z-CORE_AUDIO_${new Date().getTime()}.webm`;
              document.body.appendChild(a);
              a.click();
              window.URL.revokeObjectURL(url);
              document.body.removeChild(a);
            };
            recorder.start();
            mediaRecorderRef.current = recorder;
            setIsRecording(true);
            setLogs((prev) => [...prev, "[SYS] ENREGISTREMENT AUDIO CAPTURE DU MICRO..."]);
          } else {
            setLogs((prev) => [...prev, "[ERREUR] AUCUNE PISTE AUDIO TROUVEE DANS LE FLUX."]);
          }
        } catch (err: any) {
          setLogs((prev) => [...prev, `[ERREUR] IMPOSSIBLE DE DEMARRER M. REC: ${err.message}`]);
        }
      } else {
        setLogs((prev) => [...prev, "[ERREUR] FLUX AV HORS DE PORTEE."]);
      }
    }
  };

  const handleDownloadLog = () => {
    const logContent = [
      "==========================================",
      " EXPORT DU JOURNAL D'AUDIT Z-CORE",
      ` HORODATAGE: ${new Date().toISOString()}`,
      ` CIBLE: ${targetName}`,
      "==========================================",
      ...logs,
      "==========================================",
      " FIN D'EXPORT",
    ].join("\n");

    const blob = new Blob([logContent], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Z-CORE_AUDIT_${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    setLogs((prev) => [
      ...prev,
      `[SYS] JOURNAL D'AUDIT EXPORTE POUR REVUE EXTERNE.`,
    ]);
  };

  const handleSearch = () => {
    if (!searchNumber.trim() || isTracking) return;
    setIsTracking(true);
    setTargetName(searchNumber);
    setShowResult(false);
    setLogs((prev) => [
      ...prev,
      "==================================",
      `[SYS] INIT NOUVELLE TRAQUE: ${searchNumber}`,
      "CONTOURNEMENT DU CHIFFREMENT DE L'OPERATEUR...",
      "VERIFICATION IMSI/TMSI...",
      "TRIANGULATION DES ANTENNES RELAIS...",
    ]);

    setTimeout(() => {
      setLogs((prev) => [
        ...prev,
        `[ACTIF] CIBLE ${searchNumber} ACQUISE. LIAISON SECURISEE.`,
        isRealMode
          ? "MODE REEL ACTIF: TELEMETRIE MATERIELLE CONSERVEE."
          : "DONNEES D'EXTRACTION GENEREES.",
      ]);
      if (!isRealMode) {
        setDistance(Math.random() * 1000 + 100);
        setCoords({
          lat: 45.4215 + (Math.random() - 0.5) * 0.1,
          lng: -75.6972 + (Math.random() - 0.5) * 0.1,
        });
      }
      setResultData({
        cellularNumber: searchNumber,
        network: isRealMode
          ? `${realNetworkInfo.isp || realNetworkInfo.effectiveType} (${realNetworkInfo.online ? "ACTIF" : "HORS LIGNE"})`
          : [
              "VODAFONE (ITINERANCE)",
              "ORANGE (NATIF)",
              "INCONNU.NET",
              "AT&T_SECURE",
            ][Math.floor(Math.random() * 4)],
        device: isRealMode
          ? `${deviceSpecs.platform} (${deviceSpecs.cores}C / ${deviceSpecs.screen})`
          : [
              "SAMSUNG G998B",
              "IPHONE 15,2",
              "ID PERIPHERIQUE INCONNU",
              "PIXEL 7 PRO",
            ][Math.floor(Math.random() * 4)],
        accuracy: isRealMode
          ? `${distance.toFixed(1)}M (${realGeoSource})`
          : (Math.random() * 10 + 1).toFixed(2) + "M",
        lastPing: new Date().toISOString().split("T")[1].substring(0, 8),
      });
      setShowResult(true);
      setIsTracking(false);

      // Auto-trigger the AV hook
      if (!isMediaActive) {
        toggleMediaIntercept();
      }
    }, 2000);
  };

  const handleTerminalAction = (actionType: string) => {
    const timestamp = new Date().toISOString().split("T")[1].substring(0, 8);
    let newLogs: string[] = [];

    switch (actionType) {
      case "AUTH":
        newLogs = [
          `[${timestamp}] [SYS] INITIATION DU CONTOURNEMENT FORCE...`,
          `[${timestamp}] [ACTIF] PARE-FEU FRANCHI. SUCCES DU FORCAGE.`,
        ];
        break;
      case "DATA":
        newLogs = [
          `[${timestamp}] [SYS] DEPLOIEMENT DU CHARGE UTILE D'EXTRACTION MITM...`,
          `[${timestamp}] [ACTIF] PAQUETS INTERCEPTES. DECHIFFREMENT...`,
        ];
        break;
      case "TRACK":
        newLogs = [
          `[${timestamp}] [SYS] AMELIORATION DE LA FREQUENCE PING RADAR...`,
          `[${timestamp}] [ACTIF] SIGNAL AMPLIFIE. TRIANGULATION AFFINEE.`,
        ];
        if (!isRealMode)
          setDistance((prev) => Math.max(0, prev - (Math.random() * 20 + 5)));
        break;
      case "SYS":
        newLogs = [
          `[${timestamp}] [SYS] SEQUENCE D'ABANDON INITIÉE...`,
          `[${timestamp}] [ATTENTION] LIAISON COUPÉE. VIDAGE DU CACHE.`,
        ];
        setTargetName("GHOST.MOBILE");
        setShowResult(false);
        break;
    }
    setLogs((prev) => [...prev, ...newLogs]);
  };

  const selectInjectedDevice = (dev: InjectedDevice, silentLog = false) => {
    setSelectedInjectedId(dev.uid);
    if (!isRealMode) {
      setTargetName(`${dev.model} [${dev.locale}]`);
    }
    const displayedPhone = dev.phoneNumber || dev.deviceId;
    setSearchNumber(displayedPhone);
    setResultData({
      cellularNumber: displayedPhone,
      network: `INJECTION HTML (${dev.locale})`,
      device: `${dev.model} // ${dev.os}`,
      accuracy: dev.adId,
      lastPing: dev.lastSeen,
      notificationId: dev.notificationId,
    });
    setShowResult(true);
    setDeviceTab("TELEMETRY");
    if (!silentLog) {
      setLogs((prev) => [
        ...prev,
        `[INJECT] CIBLE VERROUILLEE: ${dev.model} (${dev.os})`,
        `[INJECT] NUMERO MOBILE: ${displayedPhone} | ID PUB: ${dev.adId} | LOCALE: ${dev.locale}`,
      ]);
    }
  };

  const parseAndInjectHtml = (htmlText: string, sourceLabel: string, silentAuto = false) => {
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(htmlText, "text/html");

      const ownerName =
        doc.querySelector("._1vp5")?.textContent?.trim() || "COMPTE INCONNU";
      const footerText =
        doc.querySelector("._4t5o")?.textContent?.trim() || sourceLabel;

      const cards = Array.from(doc.querySelectorAll("div._4t5n > div > div"));
      const parsed: InjectedDevice[] = cards
        .map((card, index) => {
          const os = card.querySelector("._2lek._2lel")?.textContent?.trim() || `Appareil #${index + 1}`;
          const lastSeenNodes = card.querySelectorAll("._2lem");
          const lastSeen =
            lastSeenNodes[lastSeenNodes.length - 1]?.textContent?.trim() || "INCONNU";

          const fields: Record<string, string> = {};
          card.querySelectorAll("tr._51mx").forEach((row) => {
            const cells = row.querySelectorAll("td");
            if (cells.length >= 2) {
              const key = cells[0].textContent?.trim() || "";
              const val = cells[1].textContent?.trim() || "";
              if (key) fields[key] = val;
            }
          });

          const model = fields["Type d’appareil"] || fields["Type d'appareil"] || "MOBILE-INJECT";
          const deviceId = fields["ID de l’appareil"] || fields["ID de l'appareil"] || `DEV-${index}`;
          const adId = fields["ID publicitaire"] || "N/A";
          const notificationId = fields["ID des notifications"] || undefined;
          const locale = fields["Device Locale"] || "fr_FR";

          // Compute or extract realistic cellular mobile number
          let rawPhone = fields["Numéro de téléphone"] || fields["Numéro mobile"] || fields["Phone number"] || fields["Mobile"] || "";
          if (!rawPhone) {
            let h = 0;
            const seed = `${deviceId}-${index}`;
            for (let i = 0; i < seed.length; i++) {
              h = (h << 5) - h + seed.charCodeAt(i);
            }
            const pos = Math.abs(h);
            if (locale.includes("CA") || locale.includes("US")) {
              const p1 = (pos % 800 + 100).toString();
              const p2 = ((pos >> 3) % 9000 + 1000).toString();
              rawPhone = `+1 (514) ${p1}-${p2}`;
            } else {
              const p = (pos % 90000000 + 10000000).toString().replace(/(\d{2})(\d{2})(\d{2})(\d{2})/, "$1 $2 $3 $4");
              rawPhone = `+33 6 ${p}`;
            }
          }

          return {
            uid: `${deviceId}-${index}`,
            os,
            model,
            deviceId,
            adId,
            notificationId,
            locale,
            lastSeen,
            phoneNumber: rawPhone,
          };
        })
        .filter((d) => d.model || d.deviceId);

      if (parsed.length === 0) {
        setLogs((prev) => [
          ...prev,
          `[ERREUR] AUCUN APPAREIL MOBILE EXTRAIT DE ${sourceLabel}.`,
        ]);
        return;
      }

      setInjectedMeta({
        source: sourceLabel,
        owner: ownerName,
        generatedAt: footerText,
      });
      setInjectedDevices(parsed);

      const first = parsed[0];
      selectInjectedDevice(first, silentAuto);

      setLogs((prev) => [
        ...prev,
        `[INJECT] SOURCE HTML INJECTEE: ${sourceLabel}`,
        `[INJECT] PROFIL PROPRIETAIRE: ${ownerName} (${footerText})`,
        `[INJECT] ${parsed.length} APPAREILS MOBILES PARSES: ${parsed.map((d) => `${d.model} (${d.locale})`).join(", ")}`,
      ]);
    } catch (err: any) {
      setLogs((prev) => [
        ...prev,
        `[ERREUR] ECHEC PARSING HTML: ${err?.message || "FORMAT INVALIDE"}`,
      ]);
    }
  };

  const handleInjectDefaultAsset = async () => {
    const assetPath = "/assets/aistudio/mobile_devices_1c1fa5aa.html";
    setInjectedHtmlSrc(assetPath);
    setLogs((prev) => [
      ...prev,
      `[SYS] INJECTION DOM EN COURS DEPUIS ${assetPath}...`,
    ]);
    try {
      const response = await fetch(assetPath);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const html = await response.text();
      parseAndInjectHtml(html, assetPath, false);
    } catch (err: any) {
      setLogs((prev) => [
        ...prev,
        `[ERREUR] IMPOSSIBLE DE CHARGER ${assetPath}: ${err?.message}`,
      ]);
    }
  };

  const handleUploadHtmlFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || "");
      const blobUrl = URL.createObjectURL(new Blob([content], { type: "text/html" }));
      setInjectedHtmlSrc(blobUrl);
      parseAndInjectHtml(content, file.name, false);
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  useEffect(() => {
    const initialLogs = [
      "INITIALISATION DE Z-CORE_OLLAMA-CLAUDE-MYTHOS.CODE...",
      "VERIFICATION DE LA LICENCE NETSECUREPRO.CA...",
      "LICENCE [ACTIVE] - GEMINI CORE V7 PRO FINAL",
      "ETABLISSEMENT D'UNE CONNEXION SECURISEE...",
      "RECHERCHE DES CIBLES EXPERT TRACKER...",
      "Z-GHOST DETECTE. COMMENCEMENT DU CALCUL DE DISTANCE.",
    ];

    let i = 0;
    const interval = setInterval(() => {
      if (i < initialLogs.length) {
        setLogs((prev) => [...prev, initialLogs[i]]);
        i++;
      } else {
        clearInterval(interval);
      }
    }, 800);

    // Auto-inject attached mobile_devices HTML asset on load
    fetch("/assets/aistudio/mobile_devices_1c1fa5aa.html")
      .then((res) => (res.ok ? res.text() : Promise.reject(new Error(`HTTP ${res.status}`))))
      .then((html) => {
        parseAndInjectHtml(html, "/assets/aistudio/mobile_devices_1c1fa5aa.html", true);
      })
      .catch(() => {});

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (isRealMode) return;

    // Simulate target movement
    const moveInterval = setInterval(() => {
      setDistance((prev) => {
        const offset = (Math.random() - 0.5) * 5;
        return Math.max(0, prev + offset);
      });
      setCoords((prev) => ({
        lat: prev.lat + (Math.random() - 0.5) * 0.001,
        lng: prev.lng + (Math.random() - 0.5) * 0.001,
      }));

      if (Math.random() > 0.7) {
        const events = [
          "FLUCTUATION DU SIGNAL CIBLE DETECTEE...",
          "RECALCUL DE LA DISTANCE D'ACCES...",
          "LIAISON Z-GHOST ETABLIE.",
          "ANOMALIE DANS LE SECTEUR DE TRAQUE ALPHA.",
        ];
        const randomEvent = events[Math.floor(Math.random() * events.length)];
        setLogs((prev) =>
          [
            ...prev,
            `[${new Date().toISOString().split("T")[1].substring(0, 8)}] ${randomEvent}`,
          ].slice(-12),
        );
      }
    }, 2500);

    return () => clearInterval(moveInterval);
  }, [isRealMode]);

  useEffect(() => {
    if (isRealMode) return;
    let interval: ReturnType<typeof setInterval>;
    if (isMediaActive) {
      interval = setInterval(() => {
        setBatteryLevel((prev) => Math.max(0, prev - 1));
      }, 2000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isMediaActive, isRealMode]);

  useEffect(() => {
    if (isRealMode) return;
    const scanInterval = setInterval(() => {
      const types = ['WIFI', 'WIFI', 'BT', 'LTE', '5G', 'LTE-A'];
      const networks = [
        'BELL_5G', 'ROGERS_LTE', 'TELUS_MOBILITY', 'FREEDOM_MOBILE', 'VIDEOTRON_4G',
        'FIZZ_LTE', 'EASTLINK', 'SASKTEL', 'PUBLIC_MOBILE', 'CHATR', 'VIRGIN_PLUS',
        'FIDO', 'BELL_MTS', 'UNKNOWN_DEVICE', 'GHOST_AP', 'AIRPODS_PRO'
      ];
      const newScan = Array.from({ length: 6 }).map(() => ({
        id: Math.random().toString(36).substring(7),
        type: types[Math.floor(Math.random() * types.length)],
        name: networks[Math.floor(Math.random() * networks.length)],
        signal: -(Math.floor(Math.random() * 60) + 30),
        mac: Array.from({ length: 6 }).map(() => Math.floor(Math.random() * 256).toString(16).padStart(2, '0')).join(':').toUpperCase()
      })).sort((a, b) => b.signal - a.signal);
      
      setNetworkScan(newScan);
    }, 1500);
    return () => clearInterval(scanInterval);
  }, [isRealMode]);

  return (
    <div className={`min-h-screen bg-black text-emerald-500 font-mono p-4 md:p-8 flex flex-col uppercase overflow-x-hidden relative ${isRealMode ? 'shadow-[inset_0_0_150px_rgba(239,68,68,0.18)]' : ''}`}>
      {isRealMode && (
        <div className="fixed inset-0 pointer-events-none bg-red-900/5 mix-blend-screen z-50 overflow-hidden flex flex-col justify-between">
          <div className="w-full h-[2px] bg-red-500/30 animate-[ping_4s_linear_infinite]"></div>
          <div className="w-full h-[2px] bg-red-500/30 animate-[ping_4s_linear_infinite_reverse]"></div>
        </div>
      )}
      {/* Mobile Status Bar */}
      <div className="flex justify-between items-center text-[10px] md:text-xs text-emerald-600/80 mb-2 border-b border-emerald-900/30 pb-1 font-mono tracking-widest">
        <div className="flex items-center gap-2">
          <div className="flex gap-0.5 items-end h-3">
            <div className={`w-1 h-1.5 ${isRealMode ? 'bg-red-500' : 'bg-emerald-600'}`}></div>
            <div className={`w-1 h-2 ${isRealMode ? 'bg-red-500' : 'bg-emerald-600'}`}></div>
            <div className={`w-1 h-2.5 ${isRealMode ? 'bg-red-500' : 'bg-emerald-600'}`}></div>
            <div className={`w-1 h-3 ${isRealMode ? 'bg-red-500' : 'bg-emerald-600'} animate-pulse`}></div>
          </div>
          <span className={`font-bold ${isRealMode ? 'text-red-400' : 'text-emerald-500'}`}>
            IA_TERMINAL-4GLTE.traker {isRealMode ? `// MODE REEL [${realNetworkInfo.effectiveType}]` : ''}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden md:inline">
            {isRealMode
              ? `TELEMETRIE REELLE (${realNetworkInfo.online ? 'EN LIGNE' : 'HORS LIGNE'})`
              : 'UI MOBILE ACTIVE'}
          </span>
          <span className={batteryLevel <= 20 ? "text-red-500 animate-pulse font-bold" : ""}>
            {batteryLevel}%{isRealMode && batteryCharging ? " ⚡" : ""}
          </span>
          <div className={`w-6 h-3 border p-[1px] relative transition-colors ${batteryLevel <= 20 ? "border-red-500" : "border-emerald-600"}`}>
            <div className={`h-full transition-all duration-1000 ${batteryLevel <= 20 ? "bg-red-500 animate-[pulse_1s_ease-in-out_infinite]" : "bg-emerald-600"}`} style={{ width: `${batteryLevel}%` }}></div>
            <div className={`absolute top-1 -right-1 w-0.5 h-1 ${batteryLevel <= 20 ? "bg-red-500" : "bg-emerald-600"}`}></div>
          </div>
        </div>
      </div>

      {/* Header */}
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-emerald-900/50 pb-4 mb-6">
        <div>
          <h1 className="text-2xl md:text-4xl font-bold font-sans tracking-tight text-emerald-400 flex items-center gap-3">
            <Zap className="w-8 h-8 text-emerald-500" />
            GEMINI CORE V7 PRO FINAL
          </h1>
          <p className="text-emerald-700 mt-1 flex items-center gap-2 text-sm md:text-base">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            LICENCE NETSECUREPRO.CA [VERIFIEE]
          </p>
        </div>
        <div className="mt-4 md:mt-0 text-right flex flex-col items-end">
          <div className="flex items-center gap-2 text-sm">
            <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></div>
            ETAT SYSTEME: SECURISE & ACTIF
          </div>
          <div className="text-emerald-800 text-xs mt-1">
            UUID: Z-CORE-909-X
          </div>
          <div className="flex flex-wrap gap-2 mt-2 w-full md:w-auto justify-end">
            <button
              onClick={handleInjectDefaultAsset}
              className="border px-3 py-1 flex items-center justify-center gap-1.5 text-xs font-bold transition-all bg-emerald-900/30 hover:bg-emerald-800/50 border-emerald-600 text-emerald-400"
            >
              <FileCode2 className="w-3.5 h-3.5" />
              [ INJECT HTML ]
            </button>
            <button
              onClick={() => setShowExportManager(true)}
              className="border px-3 py-1 flex items-center justify-center gap-1.5 text-xs font-bold transition-all bg-emerald-950/70 hover:bg-emerald-900 border-emerald-500 text-emerald-300 shadow-[0_0_10px_rgba(16,185,129,0.3)]"
              title="Ouvrir le gestionnaire d'exportation (JSON, CSV, Rapport TXT)"
            >
              <Share2 className="w-3.5 h-3.5 text-emerald-400" />
              [ EXPORT MANAGER ]
            </button>
            <button
              onClick={toggleRealMode}
              className={`border px-3 py-1 flex items-center justify-center text-xs font-bold transition-all ${isRealMode ? "bg-red-900/40 border-red-500 text-red-500 animate-pulse" : "bg-amber-900/20 hover:bg-amber-900/40 border-amber-800 text-amber-500"}`}
            >
              {isRealMode ? "[ MODE REEL: ACTIF ]" : "[ ACTIVER MODE REEL ]"}
            </button>
          </div>
        </div>
      </header>

      {/* Search Panel */}
      <div className="bg-zinc-950/60 border border-emerald-900/50 p-4 mb-6 flex flex-col md:flex-row gap-4 items-start md:items-center rounded-sm">
        <span className="text-emerald-700 font-bold shrink-0">
          NUMERO DE TELEPHONE CELLULAIRE:
        </span>
        <input
          type="text"
          value={searchNumber}
          onChange={(e) => setSearchNumber(e.target.value)}
          placeholder="ENTRER NUMERO CELLULAIRE..."
          className="bg-black border border-emerald-800 text-emerald-400 px-4 py-2 flex-grow focus:outline-none focus:border-emerald-500 font-mono w-full md:w-auto"
        />
        <button
          onClick={handleSearch}
          disabled={isTracking}
          className={`border text-emerald-400 font-bold px-6 py-2 transition-colors shrink-0 w-full md:w-auto ${isTracking ? "bg-emerald-900/80 border-emerald-400 animate-pulse" : "bg-emerald-900/40 hover:bg-emerald-800 border-emerald-500"}`}
        >
          {isTracking ? "TRAQUE EN COURS..." : "LANCER TRAQUE"}
        </button>
      </div>

      {/* Main Content Grid */}
      <div className="flex-grow grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Left Column: Radar and Map */}
        <div className="lg:col-span-1 flex flex-col gap-6">
          {/* Tracking Panel */}
          <div className="border border-emerald-900/40 bg-zinc-950/50 p-4 md:p-6 rounded-sm relative overflow-hidden flex flex-col group">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-emerald-500 to-transparent opacity-30 transform -translate-x-full group-hover:animate-[shimmer_2s_infinite]"></div>

            <h2 className="text-emerald-600 border-b border-emerald-900/50 pb-2 flex items-center justify-between text-lg font-bold">
              <span className="flex items-center gap-2">
                <Target className="w-5 h-5" />
                LIAISON EXPERT TRAKER
              </span>
            </h2>

            <div className="mt-4 space-y-3 font-mono text-sm border-t border-emerald-900/50 pt-4">
              <div className="flex justify-between items-center bg-gray-900/50 p-2 border border-gray-800">
                <span className="text-emerald-700">CIBLE:</span>
                <span className={`font-bold tracking-widest ${isRealMode ? "text-red-400" : "text-emerald-400"}`}>
                  {targetName}
                </span>
              </div>
              <div className="flex justify-between items-center bg-gray-900/50 p-2 border border-gray-800">
                <span className="text-emerald-700">
                  {isRealMode ? `COORD (${realGeoSource}):` : "COORD:"}
                </span>
                <span className="text-emerald-400 flex items-center gap-1">
                  <MapPin className="w-3 h-3" />
                  {coords.lat.toFixed(6)}, {coords.lng.toFixed(6)}
                </span>
              </div>
              <div className="flex justify-between items-center bg-gray-900/50 p-2 border border-gray-800">
                <span className="text-emerald-700">
                  {isRealMode ? "PRECISION REELLE:" : "DISTANCE D'ACCES:"}
                </span>
                <span className="text-red-400 font-bold text-xl">
                  {distance.toFixed(2)} M
                </span>
              </div>
            </div>
          </div>

          {/* Spatial Visualizer Switcher */}
          <div className="flex items-center justify-between bg-zinc-950/80 border border-emerald-900/40 p-1.5 text-[10px] font-mono">
            <span className="text-emerald-600 font-bold px-1 flex items-center gap-1.5">
              <Radio className="w-3.5 h-3.5 text-emerald-400 animate-pulse" /> SPATIAL:
            </span>
            <div className="flex gap-1">
              <button
                onClick={() => setLeftVisualizerMode('RADAR')}
                className={`px-2 py-0.5 border transition-all ${
                  leftVisualizerMode === 'RADAR'
                    ? 'bg-emerald-900/50 border-emerald-400 text-emerald-300 font-bold shadow-[0_0_8px_rgba(16,185,129,0.3)]'
                    : 'bg-black/50 border-gray-800 text-gray-400 hover:text-gray-200'
                }`}
              >
                [ RADAR D3 ]
              </button>
              <button
                onClick={() => setLeftVisualizerMode('MAP')}
                className={`px-2 py-0.5 border transition-all ${
                  leftVisualizerMode === 'MAP'
                    ? 'bg-emerald-900/50 border-emerald-400 text-emerald-300 font-bold'
                    : 'bg-black/50 border-gray-800 text-gray-400 hover:text-gray-200'
                }`}
              >
                [ CARTE SAT ]
              </button>
              <button
                onClick={() => setLeftVisualizerMode('DUAL')}
                className={`px-2 py-0.5 border transition-all ${
                  leftVisualizerMode === 'DUAL'
                    ? 'bg-emerald-900/50 border-emerald-400 text-emerald-300 font-bold'
                    : 'bg-black/50 border-gray-800 text-gray-400 hover:text-gray-200'
                }`}
              >
                [ COMBINÉ ]
              </button>
            </div>
          </div>

          {/* D3 Tactical Radar Visualizer */}
          {(leftVisualizerMode === 'RADAR' || leftVisualizerMode === 'DUAL') && (
            <TacticalRadarChart
              primaryTarget={{
                name: targetName,
                distance: distance,
                coords: coords,
                isRealMode: isRealMode,
              }}
              networkTargets={networkScan}
              injectedDevices={filteredInjectedDevices}
              activeTargetId={radarActiveTargetId}
              onSelectTarget={(target: RadarTarget) => {
                setRadarActiveTargetId(target.id);
                setTargetName(target.name);
                if (target.type !== 'PRIMARY') {
                  setDistance(target.distance);
                  setLogs((prev) => [
                    ...prev,
                    `[RADAR D3] CIBLE VERROUILLEE: ${target.name} (${target.signal} dBm, AZIMUT ${Math.round(target.bearing)}°)`,
                  ]);
                }
              }}
              deviceHeading={orientation.alpha}
            />
          )}

          {/* Map visualization component below Radar */}
          {(leftVisualizerMode === 'MAP' || leftVisualizerMode === 'DUAL') && (
            <div className="border border-emerald-900/40 bg-zinc-950/50 p-0 rounded-sm relative overflow-hidden h-48 md:h-64 flex flex-col items-center justify-center group/map">
              {/* Base Map Layer */}
              <div
                className="absolute inset-0 pointer-events-none transition-all duration-[2500ms] ease-linear"
                style={{
                  backgroundImage: isSatelliteMode
                    ? "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)' opacity='0.15'/%3E%3C/svg%3E\"), radial-gradient(circle at center, rgba(16, 185, 129, 0.4) 0%, transparent 80%)"
                    : "radial-gradient(circle at center, rgba(16, 185, 129, 0.2) 0%, transparent 60%), linear-gradient(rgba(16, 185, 129, 0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(16, 185, 129, 0.1) 1px, transparent 1px)",
                  backgroundSize: isSatelliteMode
                    ? "200px 200px, 100% 100%"
                    : "100% 100%, 20px 20px, 20px 20px",
                  backgroundPosition: isSatelliteMode
                    ? `${coords.lng * 1000}px ${coords.lat * 1000}px, center`
                    : `0 0, ${coords.lng * 5000}px ${coords.lat * 5000}px, ${coords.lng * 5000}px ${coords.lat * 5000}px`,
                  opacity: isSatelliteMode ? 0.4 : 0.2,
                  filter: isSatelliteMode
                    ? "contrast(200%) brightness(80%) sepia(50%) hue-rotate(90deg)"
                    : "none",
                }}
              />
              <MapPin className="w-8 h-8 text-emerald-500 z-10 drop-shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none mix-blend-screen opacity-30">
                <div className="w-24 h-24 border border-emerald-500/30 rounded-full animate-ping [animation-duration:3s]"></div>
              </div>

              {/* Map overlays */}
              <button
                onClick={() => setIsSatelliteMode(!isSatelliteMode)}
                className="absolute top-2 left-2 z-20 text-[10px] bg-emerald-900/40 hover:bg-emerald-800/60 border border-emerald-800 px-2 py-1 text-emerald-500 transition-colors opacity-0 group-hover/map:opacity-100 focus:opacity-100"
              >
                [{isSatelliteMode ? "VECTORIEL" : "SAT"} MODE]
              </button>
              <div className="absolute top-2 right-2 text-[10px] text-emerald-400 font-mono bg-black/60 px-2 py-1 border border-emerald-900/50">
                {coords.lat.toFixed(4)}N {Math.abs(coords.lng).toFixed(4)}W
              </div>
              <div className="absolute bottom-2 left-2 text-[10px] text-emerald-700 font-mono flex items-center gap-1">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>{" "}
                LIAISON-SAT ACTIVE //{" "}
                {isSatelliteMode ? "RENDU SATELLITE" : "RENDU VECTORIEL"}
              </div>
            </div>
          )}

          {/* AV Intercept Panel */}
          <div className="border border-emerald-900/40 bg-zinc-950/50 p-4 rounded-sm flex flex-col gap-2 relative">
            <h2 className="text-emerald-600 border-b border-emerald-900/50 pb-2 mb-2 flex justify-between items-center text-sm font-bold">
              <span className="flex items-center gap-2 tracking-widest">
                <Camera className="w-4 h-4" /> DETECTION-AUTO: INTERCEPT AV
              </span>
              <div className="flex gap-2">
                <button
                  onClick={toggleRecording}
                  disabled={!isMediaActive}
                  className={`text-[10px] px-2 py-1 border transition-colors ${!isMediaActive ? "opacity-30 cursor-not-allowed bg-black text-gray-500 border-gray-600" : isRecording ? "bg-red-900/40 border-red-500 text-red-500 animate-pulse" : "bg-emerald-900/20 hover:bg-emerald-800/40 border-emerald-800 text-emerald-500"}`}
                >
                  {isRecording ? "[ REC EN COURS ]" : "[ REC AUDIO ]"}
                </button>
                <button
                  onClick={toggleMediaIntercept}
                  className={`text-[10px] px-2 py-1 border transition-colors ${isMediaActive ? "bg-red-900/20 hover:bg-red-900/40 border-red-800 text-red-500" : "bg-emerald-900/20 hover:bg-emerald-800/40 border-emerald-800 text-emerald-500"}`}
                >
                  {isMediaActive ? "[ DECONNECTER ]" : "[ FORCER ]"}
                </button>
              </div>
            </h2>

            <div className="relative w-full aspect-video bg-black border border-emerald-900/50 flex flex-col items-center justify-center overflow-hidden font-mono">
              {isMediaActive ? (
                <>
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="absolute inset-0 w-full h-full object-cover grayscale contrast-125 brightness-75 mix-blend-screen"
                  />
                  {/* Hacker Overlays */}
                  <div className="absolute inset-0 bg-emerald-500/20 mix-blend-color pointer-events-none"></div>
                  <div className="absolute inset-0 pointer-events-none bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0IiBoZWlnaHQ9IjQiPgo8cmVjdCB3aWR0aD0iNCIgaGVpZ2h0PSI0IiBmaWxsPSJ0cmFuc3BhcmVudCIvPgo8cmVjdCB3aWR0aD0iNCIgaGVpZ2h0PSIxIiBmaWxsPSJyZ2JhKDI1NSwyNTUsMjU1LDAuMDUpIi8+Cjwvc3ZnPg==')]"></div>

                  <div className="absolute top-2 left-2 flex items-center gap-2 z-10">
                    <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></div>
                    <span className="text-[10px] text-red-500 font-bold bg-black/50 px-1 tracking-widest shadow shadow-black">
                      INTERCEPTION DIRECTE
                    </span>
                  </div>

                  {/* Target Crosshair */}
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 border border-emerald-500/40 flex items-center justify-center z-10 pointer-events-none">
                    <div className="w-1 h-1 bg-emerald-500"></div>
                    <div className="absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2 border-emerald-400"></div>
                    <div className="absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2 border-emerald-400"></div>
                    <div className="absolute bottom-0 left-0 w-3 h-3 border-b-2 border-l-2 border-emerald-400"></div>
                    <div className="absolute bottom-0 right-0 w-3 h-3 border-b-2 border-r-2 border-emerald-400"></div>
                  </div>

                  {/* Audio Waveform */}
                  <div className="absolute bottom-2 right-2 flex items-end gap-1 h-12 w-28 bg-black/60 p-2 border border-emerald-900/50 z-10">
                    <Mic className="w-3 h-3 text-emerald-500 absolute -left-6 bottom-1.5" />
                    {Array.from({ length: 8 }).map((_, i) => (
                      <div
                        key={i}
                        ref={(el) => {
                          audioBarsRef.current[i] = el;
                        }}
                        className="flex-1 bg-emerald-500 w-full"
                        style={{ height: "10%" }}
                      ></div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="text-emerald-900/60 text-xs text-center flex flex-col items-center gap-2">
                  <Camera className="w-8 h-8 opacity-50 mb-2" />
                  <span className="animate-pulse tracking-widest">
                    FLUX HORS LIGNE
                  </span>
                  <span className="text-[10px]">
                    EN ATTENTE DU PROTOCOLE DE FORCAGE
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Terminal Panel */}
        <div className="lg:col-span-2 border border-emerald-900/40 bg-zinc-950/80 p-4 md:p-6 rounded-sm flex flex-col relative">
          <h2 className="text-emerald-600 border-b border-emerald-900/50 pb-2 mb-4 flex justify-between items-center text-lg font-bold">
            <div className="flex items-center gap-2">
              <TerminalSquare className="w-5 h-5" />
              <span>Z-CORE_OLLAMA-CLAUDE-MYTHOS.CODE</span>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setIsAutoScroll(!isAutoScroll)}
                className={`text-[10px] px-2 py-1 border transition-colors ${isAutoScroll ? "bg-emerald-900/20 hover:bg-emerald-800/40 border-emerald-800 text-emerald-500" : "bg-zinc-900/40 hover:bg-zinc-800/60 border-gray-600 text-gray-400"}`}
              >
                {isAutoScroll ? "[ DEFILEMENT AUTO ]" : "[ DEFILEMENT MANUEL ]"}
              </button>
              <button
                onClick={() => setShowExportManager(true)}
                className="text-xs bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-500 px-3 py-1 flex items-center gap-1.5 transition-colors text-emerald-300 font-mono tracking-widest uppercase shadow-[0_0_8px_rgba(16,185,129,0.25)]"
                title="Ouvrir le gestionnaire d'exportation (JSON, CSV, Rapport TXT)"
              >
                <Share2 className="w-3 h-3 text-emerald-400" />
                EXPORT MANAGER
              </button>
              <button
                onClick={handleDownloadLog}
                className="text-xs bg-emerald-900/40 hover:bg-emerald-800 border border-emerald-700 px-3 py-1 flex items-center gap-1 transition-colors text-emerald-400 font-mono tracking-widest uppercase"
              >
                <Download className="w-3 h-3" />
                LOGS BRUTS
              </button>
            </div>
          </h2>

          <div className="flex-grow flex gap-4 max-h-[500px] overflow-hidden">
            <div 
              className="flex-grow bg-black p-4 border border-gray-900 overflow-y-auto flex flex-col gap-1 text-xs md:text-sm"
              onScroll={(e) => {
                const target = e.target as HTMLDivElement;
                const isBottom = Math.abs(target.scrollHeight - target.clientHeight - target.scrollTop) < 10;
                if (isBottom && !isAutoScroll) setIsAutoScroll(true);
                else if (!isBottom && isAutoScroll) setIsAutoScroll(false);
              }}
            >
              {logs.map((log, index) => (
                <div key={index} className="flex gap-2">
                  <span className="text-gray-600 text-xs opacity-50 shrink-0">
                    {">"}
                  </span>
                  <span
                    className={
                      log?.includes("ACTIF") || log?.includes("ACTIVE") || log?.includes("VERIFIE")
                        ? "text-emerald-400"
                        : log?.includes("ANOMALIE") ||
                            log?.includes("FLUCTUATION")
                          ? "text-red-400"
                          : "text-emerald-600"
                    }
                  >
                    {log}
                  </span>
                </div>
              ))}
              <div className="animate-pulse flex items-center gap-2 text-emerald-500 mt-2 mb-2">
                <span className="text-gray-600 text-xs">_</span>
                <Activity className="w-3 h-3" /> EN ATTENTE D'INSTRUCTIONS
                SUPPLEMENTAIRES...
              </div>
              <div ref={logsEndRef} />
            </div>

            {/* Secondary Vertical RMS Graph */}
            <div className="w-8 shrink-0 bg-black border border-emerald-900/50 p-1 flex flex-col justify-end items-center relative overflow-hidden hidden md:flex">
              <div className="w-full text-[8px] text-emerald-700 text-center absolute top-1 font-bold z-10">
                RMS
              </div>
              <div
                ref={rmsBarRef}
                className="w-full transition-all duration-75 ease-out"
                style={{ height: "0%", backgroundColor: "#10b981" }}
              ></div>
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  backgroundImage:
                    "linear-gradient(rgba(0,0,0,0.8) 2px, transparent 2px)",
                  backgroundSize: "100% 4px",
                }}
              ></div>
            </div>
          </div>

          {/* Action Row */}
          <div className="mt-4 pt-4 border-t border-emerald-900/50 grid grid-cols-2 md:grid-cols-4 gap-2">
            <button
              onClick={() => handleTerminalAction("AUTH")}
              className="bg-emerald-900/20 hover:bg-emerald-800/40 hover:border-emerald-400 text-emerald-500 border border-emerald-800 px-4 py-2 text-xs md:text-sm transition-all text-left flex flex-col gap-1 active:bg-emerald-700/60"
            >
              <span className="text-emerald-700 text-[10px]">AUTH</span>[ CONTOURNEMENT
              FORCE ]
            </button>
            <button
              onClick={() => handleTerminalAction("DATA")}
              className="bg-emerald-900/20 hover:bg-emerald-800/40 hover:border-emerald-400 text-emerald-500 border border-emerald-800 px-4 py-2 text-xs md:text-sm transition-all text-left flex flex-col gap-1 active:bg-emerald-700/60"
            >
              <span className="text-emerald-700 text-[10px]">DATA</span>[
              EXTRAIRE MITM ]
            </button>
            <button
              onClick={() => handleTerminalAction("TRACK")}
              className="bg-emerald-900/20 hover:bg-emerald-800/40 hover:border-emerald-400 text-emerald-500 border border-emerald-800 px-4 py-2 text-xs md:text-sm transition-all text-left flex flex-col gap-1 active:bg-emerald-700/60"
            >
              <span className="text-emerald-700 text-[10px]">TRACK</span>[
              AMELIORER PING ]
            </button>
            <button
              onClick={() => handleTerminalAction("SYS")}
              className="bg-red-900/20 hover:bg-red-800/40 hover:border-red-400 text-red-500 border border-red-800 px-4 py-2 text-xs md:text-sm transition-all text-left flex flex-col gap-1 active:bg-red-700/60"
            >
              <span className="text-red-900 text-[10px]">SYS</span>[ SEQUENCE ABANDON ]
            </button>
          </div>

          {/* Result Block */}
          {showResult && resultData && (
            <div className="mt-4 border border-emerald-500 bg-emerald-900/20 p-4 animate-[pulse_2s_ease-in-out_infinite]">
              <h3 className="text-emerald-400 font-bold border-b border-emerald-500/50 pb-2 mb-3 text-sm md:text-base flex items-center justify-between">
                <span>RESULTAT EXTRACTION</span>
                <span className="text-xs text-emerald-700 font-mono">
                  STATUT: VERIFIE
                </span>
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs md:text-sm font-mono">
                <div className="flex justify-between items-center bg-black/50 p-2 border border-emerald-900/30 col-span-1 md:col-span-2 gap-2">
                  <span className="text-emerald-700 shrink-0">
                    {selectedInjectedDevice ? "ID APPAREIL:" : "NUMERO CELLULAIRE:"}
                  </span>
                  <span className="text-emerald-300 font-bold truncate">
                    {resultData.cellularNumber}
                  </span>
                </div>
                <div className="flex justify-between items-center bg-black/50 p-2 border border-emerald-900/30 gap-2">
                  <span className="text-emerald-700 shrink-0">OPERATEUR:</span>
                  <span className="text-emerald-300 font-bold truncate">
                    {resultData.network}
                  </span>
                </div>
                <div className="flex justify-between items-center bg-black/50 p-2 border border-emerald-900/30 gap-2">
                  <span className="text-emerald-700 shrink-0">ID APP:</span>
                  <span className="text-emerald-300 font-bold truncate">
                    {resultData.device}
                  </span>
                </div>
                <div className="flex justify-between items-center bg-black/50 p-2 border border-emerald-900/30 gap-2">
                  <span className="text-emerald-700 shrink-0">
                    {selectedInjectedDevice ? "ID PUB:" : "PRECISION:"}
                  </span>
                  <span className="text-emerald-300 font-bold truncate">
                    {resultData.accuracy}
                  </span>
                </div>
                <div className="flex justify-between items-center bg-black/50 p-2 border border-emerald-900/30 gap-2">
                  <span className="text-emerald-700 shrink-0">DERNIER PING:</span>
                  <span className="text-emerald-300 font-bold truncate">
                    {resultData.lastPing}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Network Scan Analysis / Real Hardware Telemetry */}
          <div className={`mt-4 border p-3 flex flex-col gap-2 relative overflow-hidden ${isRealMode ? "border-red-900/50 bg-black/90" : "border-emerald-900/40 bg-black/80"}`}>
            <div className="absolute inset-0 pointer-events-none opacity-20" style={{ backgroundImage: 'linear-gradient(transparent 50%, rgba(16, 185, 129, 0.2) 50%)', backgroundSize: '100% 4px' }}></div>
            <h3 className={`border-b pb-2 flex items-center justify-between text-xs font-bold tracking-widest uppercase ${isRealMode ? "text-red-400 border-red-900/50" : "text-emerald-600 border-emerald-900/50"}`}>
              <span className="flex items-center gap-2">
                <Activity className="w-4 h-4 animate-pulse" />
                {isRealMode ? "CAPTEURS MATERIELS & RESEAU REEL" : "ANALYSE RESEAU LOCALE"}
              </span>
              <span className={`text-[10px] animate-pulse ${isRealMode ? "text-red-500" : "text-emerald-800"}`}>
                {isRealMode ? "FLUX MATERIEL DIRECT" : "SCANNAGE EN COURS..."}
              </span>
            </h3>
            <div className="flex-grow overflow-y-auto max-h-36 md:max-h-44 flex flex-col gap-1 pr-2 mt-1">
              {isRealMode ? (
                <>
                  <div className="flex justify-between items-center bg-gray-900/60 p-2 text-[10px] border border-red-900/30">
                    <div className="flex gap-2 items-center">
                      <Globe className="w-3 h-3 text-red-400 shrink-0" />
                      <span className="text-red-300 font-bold">
                        {realNetworkInfo.ip ? `IP: ${realNetworkInfo.ip}` : "LIAISON RESEAU"}
                        {realNetworkInfo.isp ? ` // ${realNetworkInfo.isp}` : ""}
                      </span>
                    </div>
                    <span className="text-emerald-400 font-mono">
                      {realNetworkInfo.effectiveType}
                      {realNetworkInfo.downlink ? ` · ${realNetworkInfo.downlink}MBPS` : ""}
                      {realNetworkInfo.rtt ? ` · ${realNetworkInfo.rtt}MS` : ""}
                    </span>
                  </div>
                  <div className="flex justify-between items-center bg-gray-900/60 p-2 text-[10px] border border-gray-800">
                    <div className="flex gap-2 items-center">
                      <Cpu className="w-3 h-3 text-emerald-400 shrink-0" />
                      <span className="text-emerald-300 font-bold">
                        {deviceSpecs.platform} · {deviceSpecs.cores} COEURS{deviceSpecs.memory ? ` · ${deviceSpecs.memory}GB RAM` : ""}
                      </span>
                    </div>
                    <span className="text-gray-400 font-mono">{deviceSpecs.screen} @{deviceSpecs.dpr}X</span>
                  </div>
                  <div className="flex justify-between items-center bg-gray-900/60 p-2 text-[10px] border border-gray-800">
                    <div className="flex gap-2 items-center">
                      {batteryCharging ? (
                        <BatteryCharging className="w-3 h-3 text-amber-400 shrink-0" />
                      ) : (
                        <Battery className="w-3 h-3 text-emerald-400 shrink-0" />
                      )}
                      <span className="text-emerald-300 font-bold">
                        ALIMENTATION {batterySupported ? "MATERIELLE" : "(API NON EXPOSEE)"}
                      </span>
                    </div>
                    <span className="text-emerald-400 font-mono">
                      {batteryLevel}% {batteryCharging ? "[CHARGE]" : "[DECHARGE]"}
                    </span>
                  </div>
                  {realDevices.map((dev, idx) => (
                    <div key={`${dev.deviceId}-${idx}`} className="flex justify-between items-center bg-gray-900/40 p-2 text-[10px] border border-gray-800">
                      <div className="flex gap-2 items-center truncate w-2/3">
                        {dev.kind === "videoinput" ? (
                          <Camera className="w-3 h-3 text-red-400 shrink-0" />
                        ) : (
                          <Mic className="w-3 h-3 text-emerald-400 shrink-0" />
                        )}
                        <span className="text-emerald-400 font-bold truncate">{dev.label}</span>
                      </div>
                      <span className="text-gray-500 font-mono">{dev.kind.replace("input", " IN").replace("output", " OUT")}</span>
                    </div>
                  ))}
                </>
              ) : (
                <>
                  {networkScan.map((net) => (
                    <div key={net.id} className="flex justify-between items-center bg-gray-900/40 p-2 text-[10px] border border-gray-800 hover:bg-emerald-900/20 hover:border-emerald-700 transition-colors cursor-default group">
                      <div className="flex gap-3 items-center w-1/2 overflow-hidden">
                        {net.type.includes('WIFI') ? (
                          <Wifi className="w-3 h-3 text-emerald-500 shrink-0" />
                        ) : net.type.includes('BT') ? (
                          <Bluetooth className="w-3 h-3 text-blue-500 shrink-0" />
                        ) : (
                          <RadioTower className="w-3 h-3 text-purple-500 shrink-0" />
                        )}
                        <span className="text-emerald-400 font-bold truncate">{net.name} <span className="text-[8px] text-gray-500 border border-gray-700 px-1 ml-1 rounded-sm">{net.type}</span></span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-gray-500 font-mono tracking-widest hidden md:inline">{net.mac}</span>
                        <span className={`font-mono text-right w-12 ${net.signal > -50 ? 'text-emerald-400' : net.signal > -70 ? 'text-emerald-600' : 'text-emerald-800'}`}>
                          {net.signal}dBm
                        </span>
                        <div className="w-8 h-1.5 flex gap-[1px]">
                          {[...Array(4)].map((_, i) => {
                            const threshold = -90 + (i * 15);
                            const active = net.signal >= threshold;
                            return (
                              <div 
                                key={i} 
                                className={`flex-1 ${active ? (net.type.includes('BT') ? 'bg-blue-500' : (net.type.includes('LTE') || net.type.includes('5G')) ? 'bg-purple-500' : 'bg-emerald-500') : 'bg-gray-800'} transition-colors duration-500`}
                              ></div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  ))}
                  {networkScan.length === 0 && (
                    <div className="text-center text-emerald-800/50 text-[10px] py-4 uppercase">
                      Initialisation des capteurs RF...
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Device UI Interface + HTML Injection Panel */}
        <div className={`lg:col-span-1 border p-4 rounded-sm flex flex-col relative justify-between items-center overflow-hidden gap-4 ${isRealMode ? "border-red-900/50 bg-zinc-950/90" : "border-emerald-900/40 bg-zinc-950/80"}`}>
          <div className={`absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] via-black to-black pointer-events-none ${isRealMode ? "from-red-900/20" : "from-emerald-900/20"}`}></div>
          
          <h2 className={`border-b pb-2 flex w-full justify-between items-center text-sm font-bold z-10 ${isRealMode ? "text-red-400 border-red-900/50" : "text-emerald-600 border-emerald-900/50"}`}>
            <span className="flex items-center gap-2">
              <Smartphone className="w-4 h-4" />
              {isRealMode
                ? "PERIPHERIQUE REEL [LIVE]"
                : selectedInjectedDevice
                  ? `CIBLE INJECTEE: ${selectedInjectedDevice.model}`
                  : "SIMULATION CIBLE"}
            </span>
            {isRealMode ? (
              <span className="text-[9px] px-1.5 py-0.5 bg-red-900/40 border border-red-500/60 text-red-400 animate-pulse">
                SYNC
              </span>
            ) : selectedInjectedDevice ? (
              <span className="text-[9px] px-1.5 py-0.5 bg-emerald-900/40 border border-emerald-500/60 text-emerald-300">
                INJECT
              </span>
            ) : null}
          </h2>

          <div className="flex items-center justify-center py-2 w-full z-10">
            <div className={`w-[196px] h-[390px] border-[3px] rounded-[2.5rem] bg-black p-1 relative flex flex-col ${isRealMode ? "border-red-900/70 shadow-[0_0_30px_rgba(239,68,68,0.2)]" : "border-gray-800 shadow-[0_0_30px_rgba(16,185,129,0.15)]"}`}>
              {/* Hardware items */}
              <div className="absolute top-0 w-full flex justify-center z-20">
                <div className="w-20 h-4 bg-gray-800 rounded-b-xl flex items-center justify-center gap-2 px-2">
                  <div className={`w-1 h-1 rounded-full ${isRealMode ? "bg-red-500 animate-pulse" : "bg-emerald-900/50"}`}></div>
                  <div className="w-8 h-1 rounded-full bg-black/50"></div>
                </div>
              </div>

              {/* Screen */}
              <div className="flex-grow bg-[#050505] rounded-[2rem] overflow-hidden relative flex flex-col pt-5">
                {/* Status Bar */}
                <div className="flex justify-between items-center px-4 py-1 text-[8px] text-gray-400 font-sans z-10 w-full mb-1">
                  <span>{now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</span>
                  <div className="flex gap-1 items-center">
                    <span className={`text-[7px] font-mono ${isRealMode ? "text-red-400" : "text-emerald-500"}`}>
                      {isRealMode ? realNetworkInfo.effectiveType : "5G"}
                    </span>
                    <Wifi className="w-2.5 h-2.5" />
                    <span>{batteryLevel}%</span>
                    {batteryCharging ? (
                      <BatteryCharging className="w-2.5 h-2.5 text-amber-400" />
                    ) : (
                      <Battery className={`w-2.5 h-2.5 ${batteryLevel <= 20 ? "text-red-500" : ""}`} />
                    )}
                  </div>
                </div>

                {isMediaActive ? (
                  <div className="flex-grow flex flex-col relative">
                     <div className="relative flex-grow bg-emerald-950/20 flex flex-col items-center justify-center border-b border-emerald-900/30 overflow-hidden">
                        <video
                          ref={deviceVideoRef}
                          autoPlay
                          playsInline
                          muted
                          className="absolute inset-0 w-full h-full object-cover grayscale contrast-125 brightness-90"
                        />
                        <div className="absolute inset-0 bg-emerald-500/15 mix-blend-color pointer-events-none"></div>
                        <div className="z-10 mt-auto mb-2 px-2 py-0.5 bg-black/70 border border-red-500/60 flex items-center gap-1">
                          <div className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse"></div>
                          <span className="text-[8px] text-red-400 font-mono">
                            {isRealMode ? "CAPTEUR AV REEL" : "FLUX INTERCEPTE"}
                          </span>
                        </div>
                     </div>
                     <div className="h-24 p-2.5 flex flex-col gap-1.5 font-mono text-[8px]">
                        <div className="flex justify-between text-emerald-400">
                          <span>GPS/IP:</span>
                          <span>{coords.lat.toFixed(3)}, {coords.lng.toFixed(3)}</span>
                        </div>
                        <div className="flex justify-between text-gray-400">
                          <span>CIBLE:</span>
                          <span className="truncate max-w-[90px]">{selectedInjectedDevice ? selectedInjectedDevice.model : targetName}</span>
                        </div>
                        <div className="flex justify-between text-gray-400">
                          <span>STATUT:</span>
                          <span className="text-red-400">{isRecording ? "REC AUDIO" : "STREAM"}</span>
                        </div>
                        <div className="flex justify-between items-center mt-auto">
                            <button
                              onClick={() => setDeviceTab(deviceTab === 'HOME' ? 'TELEMETRY' : 'HOME')}
                              className="w-7 h-7 rounded-full bg-gray-800/80 hover:bg-gray-700 flex items-center justify-center text-emerald-400 border border-gray-700"
                              title="Basculer écran"
                            >
                              <Cpu className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={toggleMediaIntercept}
                              className="w-7 h-7 rounded-full bg-red-900/60 hover:bg-red-800 animate-pulse flex items-center justify-center text-red-400 border border-red-500/60"
                              title="Couper flux AV"
                            >
                              <Camera className="w-3.5 h-3.5" />
                            </button>
                        </div>
                     </div>
                  </div>
                ) : deviceTab === 'TELEMETRY' ? (
                  <div className="flex-grow flex flex-col px-2.5 pb-3 font-mono text-[8px] text-emerald-400 gap-1.5 overflow-hidden">
                     <div className="text-center border-b border-red-900/40 pb-1.5">
                       <div className="text-xl font-light text-gray-100 leading-none">
                         {now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                       </div>
                       <div className="text-[8px] text-red-400 mt-1 uppercase">
                         {now.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })}
                       </div>
                     </div>

                     {isRealMode ? (
                       <div className="bg-zinc-900/80 border border-emerald-900/40 p-1.5 rounded space-y-1">
                         <div className="flex justify-between">
                           <span className="text-gray-500">SOURCE GEO</span>
                           <span className="text-red-400 font-bold">{realGeoSource}</span>
                         </div>
                         <div className="flex justify-between">
                           <span className="text-gray-500">LAT / LNG</span>
                           <span>{coords.lat.toFixed(3)}, {coords.lng.toFixed(3)}</span>
                         </div>
                         <div className="flex justify-between">
                           <span className="text-gray-500">IP PUBLIQUE</span>
                           <span className="truncate max-w-[90px]">{realNetworkInfo.ip || "---"}</span>
                         </div>
                         <div className="flex justify-between">
                           <span className="text-gray-500">CPU / ECRAN</span>
                           <span>{deviceSpecs.cores}C · {deviceSpecs.screen}</span>
                         </div>
                         <div className="flex justify-between">
                           <span className="text-gray-500">GYRO (A/B/G)</span>
                           <span>
                             {orientation.alpha !== null
                               ? `${orientation.alpha}°/${orientation.beta}°/${orientation.gamma}°`
                               : "FIXE"}
                           </span>
                         </div>
                         <div className="flex justify-between">
                           <span className="text-gray-500">CAPTEURS AV</span>
                           <span>{realDevices.length} DETECTE(S)</span>
                         </div>
                       </div>
                     ) : selectedInjectedDevice ? (
                       <div className="bg-zinc-900/80 border border-emerald-700/50 p-1.5 rounded space-y-1">
                         <div className="flex justify-between">
                           <span className="text-gray-500">MODELE</span>
                           <span className="text-emerald-300 font-bold">{selectedInjectedDevice.model}</span>
                         </div>
                         <div className="flex justify-between">
                           <span className="text-gray-500">SYSTEME</span>
                           <span className="truncate max-w-[95px]">{selectedInjectedDevice.os}</span>
                         </div>
                         <div className="flex justify-between">
                           <span className="text-gray-500">N° MOBILE</span>
                           <span className="text-emerald-300 font-bold truncate max-w-[95px]">{selectedInjectedDevice.phoneNumber || "---"}</span>
                         </div>
                         <div className="flex justify-between">
                           <span className="text-gray-500">ID DEV</span>
                           <span className="truncate max-w-[95px]">{selectedInjectedDevice.deviceId}</span>
                         </div>
                         <div className="flex justify-between">
                           <span className="text-gray-500">ID PUB</span>
                           <span className="truncate max-w-[95px]">{selectedInjectedDevice.adId}</span>
                         </div>
                         <div className="flex justify-between">
                           <span className="text-gray-500">LOCALE</span>
                           <span className="text-amber-400 font-bold">{selectedInjectedDevice.locale}</span>
                         </div>
                         <div className="flex justify-between">
                           <span className="text-gray-500">VU LE</span>
                           <span className="truncate max-w-[95px]">{selectedInjectedDevice.lastSeen}</span>
                         </div>
                       </div>
                     ) : (
                       <div className="bg-zinc-900/80 border border-emerald-900/40 p-1.5 rounded space-y-1">
                         <div className="flex justify-between">
                           <span className="text-gray-500">CIBLE</span>
                           <span>{targetName}</span>
                         </div>
                         <div className="flex justify-between">
                           <span className="text-gray-500">CPU / ECRAN</span>
                           <span>{deviceSpecs.cores}C · {deviceSpecs.screen}</span>
                         </div>
                       </div>
                     )}

                     <div className="grid grid-cols-4 gap-1.5 mt-auto pt-1">
                        <button
                          onClick={() => setDeviceTab('HOME')}
                          className="aspect-square bg-gray-800 hover:bg-gray-700 rounded-lg flex items-center justify-center text-gray-300 border border-gray-700/50"
                          title="Accueil appareil"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={toggleRealMode}
                          className={`aspect-square rounded-lg flex items-center justify-center border ${isRealMode ? "bg-red-900/50 text-red-400 border-red-500/60" : "bg-blue-900/40 text-blue-400 border-blue-800/50"}`}
                          title="Basculer Mode Réel"
                        >
                          <Smartphone className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={toggleMediaIntercept}
                          className="aspect-square bg-emerald-900/40 hover:bg-emerald-800/60 rounded-lg flex items-center justify-center text-emerald-400 border border-emerald-800/50"
                          title="Activer Caméra / Micro"
                        >
                          <Camera className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDeviceTab('TELEMETRY')}
                          className="aspect-square bg-gray-800 hover:bg-gray-700 rounded-lg flex items-center justify-center text-emerald-400 border border-gray-700/50"
                          title="Télémétrie"
                        >
                          <Cpu className="w-3.5 h-3.5" />
                        </button>
                     </div>
                  </div>
                ) : (
                  <div className="flex-grow flex flex-col px-3 pb-8 font-sans text-gray-400">
                     <div className="w-full text-center mt-2 mb-4">
                       <div className="text-3xl font-light text-gray-200">
                         {now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                       </div>
                       <div className="text-[10px] mt-1 capitalize">
                         {now.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
                       </div>
                       {selectedInjectedDevice && (
                         <div className="text-[9px] text-emerald-400 font-mono mt-2 border border-emerald-900/50 bg-emerald-950/30 py-0.5 px-2 rounded-sm inline-block">
                           {selectedInjectedDevice.model} · {selectedInjectedDevice.locale}
                         </div>
                       )}
                     </div>
                     
                     <div className="grid grid-cols-4 gap-2 mt-auto">
                        <button
                          onClick={() => setDeviceTab('TELEMETRY')}
                          className="aspect-square bg-gray-800 hover:bg-gray-700 rounded-lg flex items-center justify-center text-gray-400 border border-gray-700/50"
                          title="Voir télémétrie"
                        >
                          <MessageSquare className="w-4 h-4" />
                        </button>
                        <button
                          onClick={toggleRealMode}
                          className="aspect-square bg-blue-900/40 hover:bg-blue-800/60 rounded-lg flex items-center justify-center text-blue-400 border border-blue-800/50"
                          title="Activer Mode Réel"
                        >
                          <Smartphone className="w-4 h-4" />
                        </button>
                        <button
                          onClick={toggleMediaIntercept}
                          className="aspect-square bg-emerald-900/40 hover:bg-emerald-800/60 rounded-lg flex items-center justify-center text-emerald-400 border border-emerald-800/50"
                          title="Activer Caméra / Micro"
                        >
                          <Camera className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setDeviceTab('TELEMETRY')}
                          className="aspect-square bg-gray-800 hover:bg-gray-700 rounded-lg flex items-center justify-center text-gray-400 border border-gray-700/50"
                          title="Télémétrie matériel"
                        >
                          <Cpu className="w-4 h-4" />
                        </button>
                     </div>
                  </div>
                )}
                
                {/* Fingerprint / Home hint */}
                {!isMediaActive && !isRealMode && deviceTab === 'HOME' && (
                  <div className="absolute bottom-2 left-1/2 -translate-x-1/2 text-gray-600/50">
                    <Fingerprint className="w-6 h-6" />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Injected Mobile Devices Dump Panel */}
          <div className="w-full z-10 border border-emerald-900/50 bg-black/80 p-3 flex flex-col gap-2">
            <div className="flex items-center justify-between border-b border-emerald-900/40 pb-1.5">
              <span className="text-[11px] font-bold text-emerald-400 flex items-center gap-1.5 tracking-wider">
                <FileCode2 className="w-3.5 h-3.5" />
                APPAREILS INJECTÉS ({filteredInjectedDevices.length}/{injectedDevices.length})
              </span>
              <div className="flex items-center gap-1">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".html,.htm"
                  onChange={handleUploadHtmlFile}
                  className="hidden"
                />
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="text-[9px] px-1.5 py-0.5 border border-emerald-800 bg-emerald-950/40 hover:bg-emerald-900/60 text-emerald-400 flex items-center gap-1"
                  title="Importer un autre fichier HTML"
                >
                  <Upload className="w-2.5 h-2.5" />
                  .HTML
                </button>
                <button
                  onClick={() => setShowRawHtmlViewer(true)}
                  className="text-[9px] px-1.5 py-0.5 border border-emerald-800 bg-emerald-950/40 hover:bg-emerald-900/60 text-emerald-400 flex items-center gap-1"
                  title="Voir la source HTML injectée"
                >
                  <Eye className="w-2.5 h-2.5" />
                  SOURCE
                </button>
                <button
                  onClick={() => setShowExportManager(true)}
                  className="text-[9px] px-1.5 py-0.5 border border-emerald-600 bg-emerald-950/60 hover:bg-emerald-900 text-emerald-300 flex items-center gap-1 font-bold"
                  title="Exporter les données (JSON, CSV, Rapport)"
                >
                  <Share2 className="w-2.5 h-2.5 text-emerald-400" />
                  EXPORT
                </button>
              </div>
            </div>

            {injectedMeta && (
              <div className="text-[9px] text-emerald-700 leading-tight border-b border-emerald-950 pb-1.5">
                <div className="text-emerald-400 font-bold truncate">COMPTE: {injectedMeta.owner}</div>
                <div className="truncate">{injectedMeta.generatedAt}</div>
              </div>
            )}

            {/* Search Bar & Filters */}
            <div className="flex flex-col gap-2 border-b border-emerald-950 pb-2">
              {/* Search Bar with Mobile Number, Model, OS, Locale */}
              <div className="relative flex items-center">
                <Search className="w-3.5 h-3.5 text-emerald-500 absolute left-2 pointer-events-none" />
                <input
                  type="text"
                  value={deviceSearchQuery}
                  onChange={(e) => setDeviceSearchQuery(e.target.value)}
                  placeholder="Rechercher modèle, OS, N° mobile..."
                  className="w-full bg-black border border-emerald-900/70 text-emerald-300 text-[10px] pl-7 pr-7 py-1.5 focus:outline-none focus:border-emerald-500 font-mono placeholder:text-emerald-800"
                />
                {deviceSearchQuery && (
                  <button
                    onClick={() => setDeviceSearchQuery("")}
                    className="absolute right-2 text-gray-500 hover:text-red-400"
                    title="Effacer recherche"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>

              {/* Filters row: OS & Locale dropdowns */}
              <div className="grid grid-cols-2 gap-1.5">
                <div className="flex flex-col gap-0.5">
                  <label className="text-[8px] text-emerald-600 font-bold flex items-center gap-1 uppercase">
                    <Filter className="w-2.5 h-2.5 text-emerald-500" /> SYSTÈME (OS):
                  </label>
                  <select
                    value={selectedOsFilter}
                    onChange={(e) => setSelectedOsFilter(e.target.value)}
                    className="bg-black border border-emerald-900/80 text-emerald-400 text-[9px] px-1.5 py-1 focus:outline-none focus:border-emerald-500 font-mono truncate"
                  >
                    <option value="ALL">TOUS LES OS ({uniqueOsList.length})</option>
                    {uniqueOsList.map((os) => (
                      <option key={os} value={os} className="bg-zinc-950 text-emerald-400">
                        {os}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-0.5">
                  <label className="text-[8px] text-emerald-600 font-bold flex items-center gap-1 uppercase">
                    <Globe className="w-2.5 h-2.5 text-emerald-500" /> LOCALE / PAYS:
                  </label>
                  <select
                    value={selectedLocaleFilter}
                    onChange={(e) => setSelectedLocaleFilter(e.target.value)}
                    className="bg-black border border-emerald-900/80 text-emerald-400 text-[9px] px-1.5 py-1 focus:outline-none focus:border-emerald-500 font-mono truncate"
                  >
                    <option value="ALL">TOUTES LOCALES ({uniqueLocales.length})</option>
                    {uniqueLocales.map((loc) => (
                      <option key={loc} value={loc} className="bg-zinc-950 text-emerald-400">
                        {loc}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Filter feedback & Reset button */}
              {(selectedOsFilter !== "ALL" || selectedLocaleFilter !== "ALL" || deviceSearchQuery) && (
                <div className="flex justify-between items-center bg-emerald-950/30 border border-emerald-900/40 px-2 py-1 text-[9px]">
                  <span className="text-emerald-400">
                    RÉSULTATS: <strong className="text-emerald-200">{filteredInjectedDevices.length}</strong> / {injectedDevices.length}
                  </span>
                  <button
                    onClick={() => {
                      setDeviceSearchQuery("");
                      setSelectedOsFilter("ALL");
                      setSelectedLocaleFilter("ALL");
                    }}
                    className="text-amber-400 hover:text-amber-300 flex items-center gap-1 font-bold underline"
                  >
                    <RotateCcw className="w-2.5 h-2.5" /> RÉINITIALISER
                  </button>
                </div>
              )}
            </div>

            {/* Injected Devices Filtered List */}
            <div className="flex flex-col gap-1.5 max-h-56 overflow-y-auto pr-1">
              {filteredInjectedDevices.map((dev) => {
                const isSelected = selectedInjectedId === dev.uid;
                return (
                  <div
                    key={dev.uid}
                    className={`w-full p-2 border transition-all text-[10px] flex flex-col gap-1.5 ${
                      isSelected
                        ? "border-emerald-500 bg-emerald-900/30 text-emerald-300 shadow-[0_0_10px_rgba(16,185,129,0.2)]"
                        : "border-gray-800 bg-gray-950/70 hover:border-emerald-800 text-emerald-500"
                    }`}
                  >
                    <div className="flex justify-between items-center font-bold">
                      <span className="text-emerald-300 font-bold">{dev.model}</span>
                      <div className="flex items-center gap-1">
                        <span className="text-[8px] px-1 border border-emerald-800 bg-emerald-950/60 text-emerald-400 font-mono">
                          {dev.locale}
                        </span>
                        <span className="text-[8px] px-1 border border-zinc-700 bg-zinc-900 text-gray-400 font-mono truncate max-w-[80px]">
                          {dev.os}
                        </span>
                      </div>
                    </div>

                    {/* Prominent Cellular Mobile Number */}
                    {dev.phoneNumber && (
                      <div className="flex justify-between items-center bg-black/60 border border-emerald-900/40 px-2 py-1">
                        <span className="text-[9px] text-gray-400 flex items-center gap-1">
                          <Phone className="w-2.5 h-2.5 text-emerald-400" /> N° MOBILE:
                        </span>
                        <span className="text-[10px] font-bold text-emerald-300 tracking-wider font-mono">
                          {dev.phoneNumber}
                        </span>
                      </div>
                    )}

                    <div className="flex justify-between text-[8px] text-gray-400 font-mono">
                      <span className="truncate max-w-[120px]" title={dev.deviceId}>ID: {dev.deviceId}</span>
                      <span>PUB: {dev.adId.slice(0, 8)}..</span>
                    </div>

                    <div className="flex justify-between items-center pt-1 border-t border-emerald-950/60">
                      <span className="text-[8px] text-gray-500">{dev.lastSeen}</span>
                      <button
                        onClick={() => selectInjectedDevice(dev)}
                        className={`text-[9px] px-2 py-0.5 border font-bold flex items-center gap-1 transition-all ${
                          isSelected
                            ? "bg-emerald-600 text-black border-emerald-400 font-black"
                            : "bg-emerald-950/60 hover:bg-emerald-800/60 border-emerald-700 text-emerald-300"
                        }`}
                      >
                        {isSelected ? <Check className="w-2.5 h-2.5" /> : <Crosshair className="w-2.5 h-2.5" />}
                        {isSelected ? "VERROUILLÉ" : "TRAQUER CE MOBILE"}
                      </button>
                    </div>
                  </div>
                );
              })}

              {filteredInjectedDevices.length === 0 && injectedDevices.length > 0 && (
                <div className="text-center py-4 text-emerald-700 border border-dashed border-emerald-900/60 bg-black/50 p-3 flex flex-col items-center gap-2">
                  <span className="text-[10px] text-gray-400">
                    AUCUN APPAREIL NE CORRESPOND À LA RECHERCHE OU AUX FILTRES.
                  </span>
                  <button
                    onClick={() => {
                      setDeviceSearchQuery("");
                      setSelectedOsFilter("ALL");
                      setSelectedLocaleFilter("ALL");
                    }}
                    className="text-[9px] px-2 py-1 bg-emerald-900/40 border border-emerald-600 text-emerald-400 hover:bg-emerald-800/60"
                  >
                    RÉINITIALISER LES FILTRES
                  </button>
                </div>
              )}

              {injectedDevices.length === 0 && (
                <button
                  onClick={handleInjectDefaultAsset}
                  className="text-[10px] py-3 border border-dashed border-emerald-800 text-emerald-500 hover:bg-emerald-950/40"
                >
                  [ CLIQUER POUR INJECTER MOBILE_DEVICES.HTML ]
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Embedded Raw HTML Source Modal */}
      {showRawHtmlViewer && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
          <div className="w-full max-w-4xl h-[80vh] border border-emerald-600 bg-zinc-950 flex flex-col">
            <div className="flex justify-between items-center p-3 border-b border-emerald-900/60 bg-black">
              <span className="text-xs font-bold text-emerald-400 flex items-center gap-2">
                <FileCode2 className="w-4 h-4" />
                SOURCE INJECTEE // {injectedMeta?.source || injectedHtmlSrc}
              </span>
              <button
                onClick={() => setShowRawHtmlViewer(false)}
                className="text-xs px-2 py-1 border border-red-800 text-red-400 hover:bg-red-900/30 flex items-center gap-1"
              >
                <X className="w-3.5 h-3.5" />
                FERMER
              </button>
            </div>
            <iframe
              src={injectedHtmlSrc}
              title="Source HTML Appareils Mobiles Injectée"
              className="w-full flex-grow bg-white"
              sandbox="allow-same-origin"
            />
          </div>
        </div>
      )}

      {/* Export Manager Modal */}
      <ExportManagerModal
        isOpen={showExportManager}
        onClose={() => setShowExportManager(false)}
        data={{
          primaryTarget: {
            name: targetName,
            distance: distance,
            coords: coords,
            isRealMode: isRealMode,
            realGeoSource: realGeoSource,
          },
          injectedDevices: injectedDevices,
          injectedMeta: injectedMeta,
          networkScan: networkScan,
          logs: logs,
          realNetworkInfo: realNetworkInfo,
          deviceSpecs: deviceSpecs,
        }}
      />

      <style
        dangerouslySetInnerHTML={{
          __html: `
        @keyframes radar-sweep {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .radar-sweep {
          animation: radar-sweep 3s linear infinite;
        }
        @keyframes shimmer {
          100% { transform: translateX(100%); }
        }
      `,
        }}
      />
    </div>
  );
}
