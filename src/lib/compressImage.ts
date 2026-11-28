//This file reduces image size before uploading,
// helping improve performance and reduce storage usage.

export interface CompressionOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
  type?: string;
}

export async function compressImage(
  file: File,
  options: CompressionOptions = {}
): Promise<File> {
  const {
    maxWidth = 800,
    maxHeight = 800,
    quality = 0.75,
    type = "image/jpeg"
  } = options;

  if (!file.type.startsWith("image/")) {
    throw new Error("Please upload a valid image file.");
  }

  const image = new Image();
  const objectUrl = URL.createObjectURL(file);

  try {
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(
        new Error("Failed to load image.")
      );
      image.src = objectUrl;
    });

    const scale = Math.min(
      maxWidth / image.width,
      maxHeight / image.height,
      1
    );

    const canvas = document.createElement("canvas");

    canvas.width = Math.round(image.width * scale);
    canvas.height = Math.round(image.height * scale);

    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error("Could not process image.");
    }

    context.drawImage(
      image,
      0,
      0,
      canvas.width,
      canvas.height
    );

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        result => {
          if (result) resolve(result);
          else reject(new Error("Image compression failed."));
        },
        type,
        quality
      );
    });

    return new File(
      [blob],
      file.name.replace(/\.[^/.]+$/, "") + ".jpg",
      {
        type,
        lastModified: Date.now()
      }
    );
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
