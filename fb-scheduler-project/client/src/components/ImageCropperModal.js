import React, { useCallback, useState } from "react";
import Cropper from "react-easy-crop";
import "react-easy-crop/react-easy-crop.css";
import { getCroppedImage } from "../utils/cropImage";

const ImageCropperModal = ({
  image,
  aspect = 1,
  onCancel,
  onComplete,
  title = "Crop image",
}) => {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
  const [error, setError] = useState("");

  const onCropComplete = useCallback((_, croppedArea) => {
    setCroppedAreaPixels(croppedArea);
  }, []);

  const handleDone = useCallback(async () => {
    try {
      const croppedBlob = await getCroppedImage(image, croppedAreaPixels);
      onComplete(croppedBlob);
    } catch (err) {
      setError("Failed to crop image. Please try again.");
    }
  }, [croppedAreaPixels, image, onComplete]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 px-4 py-6">
      <div className="relative h-[480px] w-full max-w-3xl overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-xl">
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b border-slate-700 px-6 py-4">
            <h3 className="text-lg font-semibold text-white">{title}</h3>
            <button
              onClick={onCancel}
              className="text-sm font-medium text-slate-300 hover:text-white"
            >
              Cancel
            </button>
          </div>
          <div className="relative flex-1 bg-slate-950">
            <Cropper
              image={image}
              crop={crop}
              zoom={zoom}
              aspect={aspect}
              onCropChange={setCrop}
              onCropComplete={onCropComplete}
              onZoomChange={setZoom}
              cropShape="rect"
              showGrid
            />
          </div>
          <div className="space-y-2 border-t border-slate-700 bg-slate-900 px-6 py-4">
            {error && (
              <p className="text-xs text-red-400">
                {error} Try reloading the image.
              </p>
            )}
            <div className="flex items-center justify-between gap-4">
              <label className="flex items-center gap-3 text-xs text-slate-400">
                Zoom
                <input
                  type="range"
                  min={1}
                  max={3}
                  step={0.1}
                  value={zoom}
                  onChange={(event) => setZoom(Number(event.target.value))}
                  className="w-40 accent-sky-500"
                />
              </label>
              <button
                onClick={handleDone}
                className="rounded-full bg-sky-600 px-5 py-2 text-sm font-semibold text-white shadow hover:bg-sky-500"
              >
                Apply crop
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ImageCropperModal;

