// import { useEffect, useRef, useState } from "react";

// import CameraModal from "./CameraModal";

// function ImageUpload({ image, onImageChange }) {
//   const fileInputRef = useRef(null);

//   const [cameraOpen, setCameraOpen] = useState(false);
//   const [dragging, setDragging] = useState(false);
//   const [previewUrl, setPreviewUrl] = useState("");

//   useEffect(() => {
//     if (!image) {
//       setPreviewUrl("");
//       return undefined;
//     }

//     const objectUrl = URL.createObjectURL(image);

//     setPreviewUrl(objectUrl);

//     return () => {
//       URL.revokeObjectURL(objectUrl);
//     };
//   }, [image]);

//   function handleFile(file) {
//     if (!file) {
//       return;
//     }

//     if (!file.type.startsWith("image/")) {
//       return;
//     }

//     onImageChange(file);
//   }

//   function handleInputChange(event) {
//     const file = event.target.files?.[0];

//     handleFile(file);

//     event.target.value = "";
//   }

//   function handleDrop(event) {
//     event.preventDefault();

//     setDragging(false);

//     const file = event.dataTransfer.files?.[0];

//     handleFile(file);
//   }

//   function handleDragOver(event) {
//     event.preventDefault();

//     setDragging(true);
//   }

//   function handleDragLeave(event) {
//     event.preventDefault();

//     setDragging(false);
//   }

//   function openCamera() {
//     setCameraOpen(true);
//   }

//   function closeCamera() {
//     setCameraOpen(false);
//   }

//   function handleCameraCapture(file) {
//     if (!file) {
//       return;
//     }

//     handleFile(file);

//     setCameraOpen(false);
//   }

//   if (image) {
//     return (
//       <>
//         <div className="image-upload-preview">
//           <div className="image-preview-wrapper">
//             {previewUrl && <img src={previewUrl} alt="Jewellery preview" />}
//           </div>

//           <div className="image-preview-details">
//             <span>{image.name || "Captured jewellery image"}</span>

//             <button type="button" onClick={() => onImageChange(null)}>
//               Remove
//             </button>
//           </div>

//           <button
//             type="button"
//             className="change-image-button"
//             onClick={() => fileInputRef.current?.click()}
//           >
//             Change Image
//           </button>

//           <input
//             ref={fileInputRef}
//             type="file"
//             accept="image/jpeg,image/png,image/webp,image/bmp"
//             hidden
//             onChange={handleInputChange}
//           />
//         </div>
//       </>
//     );
//   }

//   return (
//     <>
//       <div
//         className={`image-upload-box ${dragging ? "dragging" : ""}`}
//         onDrop={handleDrop}
//         onDragOver={handleDragOver}
//         onDragLeave={handleDragLeave}
//       >
//         <div className="upload-icon">↑</div>

//         <h3>Upload jewellery image</h3>

//         <p>Drag & drop your image here</p>

//         <span className="upload-or">or</span>

//         <div className="upload-actions">
//           <button type="button" onClick={() => fileInputRef.current?.click()}>
//             Browse Image
//           </button>

//           <button type="button" onClick={openCamera}>
//             Take Photo
//           </button>
//         </div>

//         <small>JPG, JPEG, PNG, WEBP or BMP</small>

//         <input
//           ref={fileInputRef}
//           type="file"
//           accept="image/jpeg,image/png,image/webp,image/bmp"
//           hidden
//           onChange={handleInputChange}
//         />
//       </div>

//       {cameraOpen && (
//         <CameraModal onCapture={handleCameraCapture} onClose={closeCamera} />
//       )}
//     </>
//   );
// }

// export default ImageUpload;

// ######################################
// ######################################
// image crop
// ######################################

import { useEffect, useRef, useState } from "react";
import CameraModal from "./CameraModal";

const INITIAL_CROP = { x: 0.1, y: 0.1, width: 0.8, height: 0.8 };
const CROP_HANDLES = ["nw", "n", "ne", "e", "se", "s", "sw", "w"];

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function createCroppedImage(imageUrl, cropPixels, fileName) {
  return new Promise((resolve, reject) => {
    const image = new Image();

    image.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d");

        if (!context) {
          reject(new Error("Unable to prepare the cropped image."));
          return;
        }

        canvas.width = Math.round(cropPixels.width);
        canvas.height = Math.round(cropPixels.height);

        context.drawImage(
          image,
          cropPixels.x,
          cropPixels.y,
          cropPixels.width,
          cropPixels.height,
          0,
          0,
          canvas.width,
          canvas.height,
        );

        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error("Unable to create the cropped image."));
              return;
            }

            const safeName = (fileName || "jewellery-image")
              .replace(/\.[^.]+$/, "")
              .replace(/[^\w-]+/g, "_");

            resolve(
              new File([blob], `${safeName}_cropped.jpg`, {
                type: "image/jpeg",
                lastModified: Date.now(),
              }),
            );
          },
          "image/jpeg",
          0.95,
        );
      } catch (error) {
        reject(error);
      }
    };

    image.onerror = () => {
      reject(new Error("Unable to load this image for cropping."));
    };

    image.src = imageUrl;
  });
}

function ImageUpload({ image, onImageChange }) {
  const fileInputRef = useRef(null);
  const cropAreaRef = useRef(null);
  const cropImageRef = useRef(null);
  const cropDragRef = useRef(null);

  const [cameraOpen, setCameraOpen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [previewUrl, setPreviewUrl] = useState("");

  const [cropSourceFile, setCropSourceFile] = useState(null);
  const [cropImageUrl, setCropImageUrl] = useState("");
  const [cropOpen, setCropOpen] = useState(false);
  const [cropSelection, setCropSelection] = useState(INITIAL_CROP);
  const [cropImageSize, setCropImageSize] = useState(null);
  const [cropDisplaySize, setCropDisplaySize] = useState(null);
  const [cropLoading, setCropLoading] = useState(false);
  const [cropError, setCropError] = useState("");

  // Preview of the image already confirmed by the user.
  useEffect(() => {
    if (!image) {
      setPreviewUrl("");
      return undefined;
    }

    const objectUrl = URL.createObjectURL(image);
    setPreviewUrl(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [image]);

  // Temporary URL for the image currently being cropped.
  useEffect(() => {
    if (!cropSourceFile) {
      setCropImageUrl("");
      return undefined;
    }

    const objectUrl = URL.createObjectURL(cropSourceFile);
    setCropImageUrl(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [cropSourceFile]);

  useEffect(() => {
    if (!cropImageUrl) return undefined;

    const imageLoader = new Image();
    imageLoader.onload = () =>
      setCropImageSize({
        width: imageLoader.naturalWidth,
        height: imageLoader.naturalHeight,
      });
    imageLoader.src = cropImageUrl;

    return () => {
      imageLoader.onload = null;
    };
  }, [cropImageUrl]);

  useEffect(() => {
    const editor = cropAreaRef.current;
    if (!cropOpen || !editor || !cropImageSize) return undefined;

    const updateDisplaySize = () => {
      const bounds = editor.getBoundingClientRect();
      const scale = Math.min(
        bounds.width / cropImageSize.width,
        bounds.height / cropImageSize.height,
      );
      setCropDisplaySize({
        width: cropImageSize.width * scale,
        height: cropImageSize.height * scale,
      });
    };

    if (!window.ResizeObserver) {
      updateDisplaySize();
      return undefined;
    }

    const observer = new ResizeObserver(updateDisplaySize);
    observer.observe(editor);
    updateDisplaySize();
    return () => observer.disconnect();
  }, [cropOpen, cropImageSize]);

  function handleFile(file) {
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setCropError("Please select a valid image file.");
      return;
    }

    setCropError("");
    setCropSourceFile(file);
    setCropImageSize(null);
    setCropDisplaySize(null);
    setCropSelection(INITIAL_CROP);
    setCropOpen(true);
  }

  function handleInputChange(event) {
    const file = event.target.files?.[0];
    handleFile(file);

    // Allows selecting the same file again.
    event.target.value = "";
  }

  function handleDrop(event) {
    event.preventDefault();
    setDragging(false);

    handleFile(event.dataTransfer.files?.[0]);
  }

  function handleDragOver(event) {
    event.preventDefault();
    setDragging(true);
  }

  function handleDragLeave(event) {
    event.preventDefault();
    setDragging(false);
  }

  function startCropAdjust(event, mode) {
    event.preventDefault();
    event.stopPropagation();

    const imageBounds = cropImageRef.current?.getBoundingClientRect();
    if (!imageBounds) return;

    event.currentTarget.setPointerCapture(event.pointerId);
    cropDragRef.current = {
      mode,
      startX: event.clientX,
      startY: event.clientY,
      imageWidth: imageBounds.width,
      imageHeight: imageBounds.height,
      selection: cropSelection,
    };
  }

  function moveCropAdjust(event) {
    const drag = cropDragRef.current;
    if (!drag) return;

    const dx = (event.clientX - drag.startX) / drag.imageWidth;
    const dy = (event.clientY - drag.startY) / drag.imageHeight;
    const initial = drag.selection;

    if (drag.mode === "move") {
      setCropSelection({
        ...initial,
        x: clamp(initial.x + dx, 0, 1 - initial.width),
        y: clamp(initial.y + dy, 0, 1 - initial.height),
      });
      return;
    }

    const minWidth = Math.min(0.04, 24 / drag.imageWidth);
    const minHeight = Math.min(0.04, 24 / drag.imageHeight);
    let left = initial.x;
    let right = initial.x + initial.width;
    let top = initial.y;
    let bottom = initial.y + initial.height;

    if (drag.mode.includes("w")) left = clamp(left + dx, 0, right - minWidth);
    if (drag.mode.includes("e")) right = clamp(right + dx, left + minWidth, 1);
    if (drag.mode.includes("n")) top = clamp(top + dy, 0, bottom - minHeight);
    if (drag.mode.includes("s")) bottom = clamp(bottom + dy, top + minHeight, 1);

    setCropSelection({
      x: left,
      y: top,
      width: right - left,
      height: bottom - top,
    });
  }

  function endCropAdjust() {
    cropDragRef.current = null;
  }

  function cancelCrop() {
    if (cropLoading) return;

    setCropOpen(false);
    setCropSourceFile(null);
    setCropImageSize(null);
    setCropDisplaySize(null);
    setCropError("");
  }

  async function applyCrop() {
    if (!cropImageUrl || !cropImageSize || cropLoading) {
      setCropError("Adjust the crop area before continuing.");
      return;
    }

    setCropLoading(true);
    setCropError("");

    try {
      const cropPixels = {
        x: cropSelection.x * cropImageSize.width,
        y: cropSelection.y * cropImageSize.height,
        width: cropSelection.width * cropImageSize.width,
        height: cropSelection.height * cropImageSize.height,
      };
      const croppedFile = await createCroppedImage(
        cropImageUrl,
        cropPixels,
        cropSourceFile?.name,
      );

      // Pass the cropped JPEG File to the existing SearchPage.
      onImageChange(croppedFile);

      setCropOpen(false);
      setCropSourceFile(null);
      setCropImageSize(null);
      setCropDisplaySize(null);
    } catch (error) {
      console.error("Image cropping error:", error);
      setCropError(
        error.message || "Unable to crop the image. Please try again.",
      );
    } finally {
      setCropLoading(false);
    }
  }

  function openCamera() {
    setCameraOpen(true);
  }

  function closeCamera() {
    setCameraOpen(false);
  }

  function handleCameraCapture(file) {
    if (file) {
      handleFile(file);
      setCameraOpen(false);
    }
  }

  return (
    <>
      {image ? (
        <div className="image-upload-preview">
          <div className="image-preview-wrapper">
            {previewUrl && (
              <img src={previewUrl} alt="Cropped jewellery preview" />
            )}
          </div>

          <div className="image-preview-details">
            <span title={image.name}>
              {image.name || "Cropped jewellery image"}
            </span>

            <button
              type="button"
              onClick={() => {
                onImageChange(null);
                setCropError("");
              }}
            >
              Remove
            </button>
          </div>

          <div className="image-preview-actions">
            <button
              type="button"
              className="change-image-button"
              onClick={() => fileInputRef.current?.click()}
            >
              Change Image
            </button>

            <button
              type="button"
              className="recrop-image-button"
              onClick={() => {
                setCropError("");
                setCropSourceFile(image);
                setCropImageSize(null);
                setCropDisplaySize(null);
                setCropSelection(INITIAL_CROP);
                setCropOpen(true);
              }}
            >
              Adjust Crop
            </button>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/bmp"
            hidden
            onChange={handleInputChange}
          />
        </div>
      ) : (
        <div
          className={`image-upload-box ${dragging ? "dragging" : ""}`}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
        >
          <div className="upload-icon">↑</div>

          <h3>Upload jewellery image</h3>
          <p>Drag &amp; drop your image here</p>

          <span className="upload-or">or</span>

          <div className="upload-actions">
            <button type="button" onClick={() => fileInputRef.current?.click()}>
              Browse Image
            </button>

            <button type="button" onClick={openCamera}>
              Take Photo
            </button>
          </div>

          <small>JPG, JPEG, PNG, WEBP or BMP</small>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/bmp"
            hidden
            onChange={handleInputChange}
          />

          {cropError && (
            <p className="crop-inline-error" role="alert">
              {cropError}
            </p>
          )}
        </div>
      )}

      {cameraOpen && (
        <CameraModal onCapture={handleCameraCapture} onClose={closeCamera} />
      )}

      {cropOpen && cropImageUrl && (
        <div
          className="crop-modal-overlay"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              cancelCrop();
            }
          }}
        >
          <section
            className="crop-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="crop-modal-title"
          >
            <header className="crop-modal-header">
              <div>
                <span className="crop-eyebrow">IMAGE EDITOR</span>
                <h2 id="crop-modal-title">Crop your jewellery</h2>
                <p>Drag the box to move it. Drag any handle to resize it.</p>
              </div>

              <button
                type="button"
                className="crop-close-button"
                aria-label="Cancel cropping"
                onClick={cancelCrop}
                disabled={cropLoading}
              >
                ×
              </button>
            </header>

            <div
              className="crop-editor"
              ref={cropAreaRef}
              onPointerMove={moveCropAdjust}
              onPointerUp={endCropAdjust}
              onPointerCancel={endCropAdjust}
            >
              {cropDisplaySize && (
                <div
                  className="crop-image-stage"
                  style={{
                    width: `${cropDisplaySize.width}px`,
                    height: `${cropDisplaySize.height}px`,
                  }}
                >
                  <img
                    ref={cropImageRef}
                    className="crop-source-image"
                    src={cropImageUrl}
                    alt="Select the jewellery crop area"
                    draggable="false"
                    onLoad={(event) =>
                      setCropImageSize({
                        width: event.currentTarget.naturalWidth,
                        height: event.currentTarget.naturalHeight,
                      })
                    }
                  />
                  <div
                    className="crop-selection"
                    style={{
                      left: `${cropSelection.x * 100}%`,
                      top: `${cropSelection.y * 100}%`,
                      width: `${cropSelection.width * 100}%`,
                      height: `${cropSelection.height * 100}%`,
                    }}
                    onPointerDown={(event) => startCropAdjust(event, "move")}
                  >
                    <span className="crop-grid-line crop-grid-line-vertical crop-grid-line-one" />
                    <span className="crop-grid-line crop-grid-line-vertical crop-grid-line-two" />
                    <span className="crop-grid-line crop-grid-line-horizontal crop-grid-line-one" />
                    <span className="crop-grid-line crop-grid-line-horizontal crop-grid-line-two" />
                    {CROP_HANDLES.map((handle) => (
                    <span
                      key={handle}
                      className={`crop-resize-handle crop-resize-handle-${handle}`}
                      onPointerDown={(event) => startCropAdjust(event, handle)}
                    />
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="crop-controls">
              <label>
                Crop area
                <span>
                  {cropImageSize
                    ? `${Math.round(cropSelection.width * cropImageSize.width)} × ${Math.round(cropSelection.height * cropImageSize.height)} px`
                    : "Loading image…"}
                </span>
              </label>
              <p>
                Move the box anywhere on the image. Drag its sides or corners to make it any size.
              </p>
            </div>

            {cropError && (
              <p className="crop-error" role="alert">
                {cropError}
              </p>
            )}

            <footer className="crop-modal-actions">
              <button
                type="button"
                className="crop-cancel-button"
                onClick={cancelCrop}
                disabled={cropLoading}
              >
                Cancel
              </button>

              <button
                type="button"
                className="crop-apply-button"
                onClick={applyCrop}
                disabled={cropLoading || !cropImageSize || !cropDisplaySize}
              >
                {cropLoading ? "Preparing Image..." : "Apply Crop"}
              </button>
            </footer>
          </section>
        </div>
      )}
    </>
  );
}

export default ImageUpload;
