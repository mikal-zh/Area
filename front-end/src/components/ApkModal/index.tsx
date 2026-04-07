import { FaFileDownload, FaWrench } from "react-icons/fa";
import { FiAlertTriangle } from "react-icons/fi";
import QRCode from "react-qr-code";
import "./style.css";

interface ApkModalProps {
    isOpen: boolean;
    onClose: () => void;
}

const FRONTEND_BASE_URL = `${import.meta.env.VITE_FRONTEND_URL}`;
const DOWNLOAD_PATH = "/apk/Area.apk";

export default function ApkModal({ isOpen, onClose }: ApkModalProps) {
    if (!isOpen) return null;

    const downloadUrl = `${FRONTEND_BASE_URL}${DOWNLOAD_PATH}`;
    const qrCodeUrl = downloadUrl;

    const downloadApk = () => {
        window.open(downloadUrl, "_blank");
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h3>Install Application</h3>
                    <button className="close-button" onClick={onClose}>×</button>
                </div>

                <div className="modal-body">
                    <div className="download-content">
                        <div className="qr-section">
                            <h4>Scan QR Code</h4>
                            <div className="qr-code-wrapper">
                                <QRCode
                                    value={qrCodeUrl}
                                    size={180}
                                    style={{ height: "auto", maxWidth: "100%", width: "100%" }}
                                />
                            </div>
                            <p className="qr-instruction">
                                Scan with your Android device to download
                            </p>
                        </div>

                        <div className="download-section">
                            <button
                                className="download-button"
                                onClick={downloadApk}
                            >
                                <FaFileDownload /> Download APK
                            </button>

                            <div className="download-info">
                                <p><FaWrench size={30} /><span>For Android devices only</span></p>
                                <p><FiAlertTriangle size={50} /><span>Enable "Install from unknown sources"</span></p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
