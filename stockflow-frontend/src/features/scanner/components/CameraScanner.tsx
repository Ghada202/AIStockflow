
import {
    Camera,
    CameraOff,
    ScanBarcode,
    LoaderCircle,
} from "lucide-react";

import {
    useBarcodeScanner,
} from "../hooks/useBarcodeScanner";

interface Props {
    active: boolean;
    disabled?: boolean;
    onStart: () => void;
    onStop: () => void;
    onDetected: (barcode: string) => void;
}

export default function CameraScanner({
                                          active,
                                          disabled = false,
                                          onStart,
                                          onStop,
                                          onDetected,
                                      }: Props) {
    const {
        videoRef,
        starting,
        scanning,
        error,
    } = useBarcodeScanner(active, onDetected);

    return (
        <section className="sc-panel">
            <div className="sc-section-header">
                <Camera size={21} />
                <h2>Camera scanner</h2>
            </div>

            <div className="sc-camera">
                <video
                    ref={videoRef}
                    autoPlay
                    muted
                    playsInline
                    className="sc-video"
                />

                {active && !error && (
                    <div
                        className="sc-camera-overlay"
                        aria-hidden="true"
                    >
                        <div className="sc-scan-frame">
                            <span className="sc-scan-line" />
                        </div>
                    </div>
                )}

                {!active && (
                    <div className="sc-camera-placeholder">
                        <ScanBarcode size={58} />

                        <strong>Ready to scan</strong>

                        <span>
                            Start the camera and position
                            the barcode inside the frame.
                        </span>
                    </div>
                )}
            </div>

            {starting && (
                <div className="sc-camera-status">
                    <LoaderCircle
                        size={17}
                        className="sc-spin"
                    />
                    Starting camera...
                </div>
            )}

            {scanning && (
                <div className="sc-camera-status">
                    <span className="sc-live-dot" />
                    Scanner active
                </div>
            )}

            {error && active && (
                <div role="alert" className="sc-error">
                    {error}
                </div>
            )}

            <div className="sc-actions">
                {!active ? (
                    <button
                        type="button"
                        className="sc-primary"
                        disabled={disabled}
                        onClick={onStart}
                    >
                        <Camera size={18} />
                        Start camera
                    </button>
                ) : (
                    <button
                        type="button"
                        className="sc-secondary"
                        onClick={onStop}
                    >
                        <CameraOff size={18} />
                        Stop camera
                    </button>
                )}
            </div>
        </section>
    );
}