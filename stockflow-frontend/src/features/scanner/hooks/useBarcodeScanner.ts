
import {
    useEffect,
    useRef,
    useState,
} from "react";

import {
    BrowserMultiFormatReader,
    type IScannerControls,
} from "@zxing/browser";

import {
    normalizeBarcode,
    isValidBarcode,
} from "../utils/barcodeUtils";

export function useBarcodeScanner(
    enabled: boolean,
    onDetected: (barcode: string) => void
) {
    const videoRef = useRef<HTMLVideoElement>(null);

    const callbackRef = useRef(onDetected);

    const [starting, setStarting] = useState(false);
    const [scanning, setScanning] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        callbackRef.current = onDetected;
    }, [onDetected]);

    useEffect(() => {
        if (!enabled) {
            setStarting(false);
            setScanning(false);
            return;
        }

        let cancelled = false;
        let detected = false;

        let controls: IScannerControls | undefined;

        const reader = new BrowserMultiFormatReader();

        const video = videoRef.current;

        function stopVideo() {
            controls?.stop();

            const stream = video?.srcObject;

            if (stream instanceof MediaStream) {
                stream.getTracks().forEach(
                    (track) => track.stop()
                );
            }

            if (video) {
                video.srcObject = null;
            }
        }

        async function start() {
            setError(null);
            setStarting(true);

            try {
                if (!navigator.mediaDevices?.getUserMedia) {
                    throw new Error(
                        "Camera access requires HTTPS or localhost."
                    );
                }

                if (!video) {
                    throw new Error(
                        "Camera preview is unavailable."
                    );
                }

                controls = await reader.decodeFromConstraints(
                    {
                        audio: false,
                        video: {
                            facingMode: {
                                ideal: "environment",
                            },
                        },
                    },
                    video,
                    (result, _error, scannerControls) => {
                        if (
                            cancelled ||
                            detected ||
                            !result
                        ) {
                            return;
                        }

                        const barcode = normalizeBarcode(
                            result.getText()
                        );

                        if (!isValidBarcode(barcode)) {
                            return;
                        }

                        detected = true;

                        scannerControls.stop();

                        setScanning(false);
                        setStarting(false);

                        callbackRef.current(barcode);
                    }
                );

                if (cancelled || detected) {
                    controls.stop();
                    return;
                }

                setScanning(true);
            } catch (err) {
                if (cancelled) return;

                stopVideo();

                setError(
                    err instanceof Error
                        ? err.message
                        : "Unable to access camera."
                );

                setScanning(false);
            } finally {
                if (!cancelled) {
                    setStarting(false);
                }
            }
        }

        void start();

        return () => {
            cancelled = true;
            stopVideo();
        };
    }, [enabled]);

    return {
        videoRef,
        starting,
        scanning,
        error,
    };
}