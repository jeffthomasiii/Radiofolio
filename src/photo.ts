export async function photo(file: File) {
  if (file.size > 15000000 || !/^image\/(jpeg|png|webp)$/.test(file.type))
    throw Error();
  const image = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 960 / Math.max(image.width, image.height));
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    if (file.type === "image/jpeg") return canvas.toDataURL("image/jpeg", 0.84);

    // Ignore faint edge noise when finding bounds. Retain soft edges with a small inset.
    const { width, height } = canvas;
    const pixels = ctx.getImageData(0, 0, width, height);
    let left = width,
      right = -1,
      top = height,
      bottom = -1;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (pixels.data[4 * (y * width + x) + 3] < 10) continue;
        left = Math.min(left, x);
        right = Math.max(right, x);
        top = Math.min(top, y);
        bottom = Math.max(bottom, y);
      }
    }
    if (right < 0) return canvas.toDataURL("image/png");
    left = Math.max(0, left - 3);
    top = Math.max(0, top - 3);
    right = Math.min(width - 1, right + 3);
    bottom = Math.min(height - 1, bottom + 3);
    if (left || top || right < width - 1 || bottom < height - 1) {
      canvas.width = right - left + 1;
      canvas.height = bottom - top + 1;
      ctx.putImageData(pixels, -left, -top);
    }
    return canvas.toDataURL("image/png");
  } finally {
    image.close();
  }
}
