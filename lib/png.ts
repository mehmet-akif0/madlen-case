/** PDF ve PowerPoint WebP okuyamaz: basılmış resim tarayıcıda çevrilir. Zemini dolu levhalar JPEG olur, dosya küçük kalır. */
export async function pictureOf(name: string): Promise<{ blob: Blob; jpeg: boolean }> {
  const res = await fetch(`/cizim/${name}.webp`);
  if (!res.ok) throw new Error("image");
  const bitmap = await createImageBitmap(await res.blob());
  const jpeg = name.startsWith("levha-");
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const g = canvas.getContext("2d")!;
  if (jpeg) { g.fillStyle = "#ffffff"; g.fillRect(0, 0, canvas.width, canvas.height); }
  g.drawImage(bitmap, 0, 0);
  const blob = await new Promise<Blob>((ok, fail) => canvas.toBlob((b) => (b ? ok(b) : fail(new Error("image"))), jpeg ? "image/jpeg" : "image/png", 0.9));
  return { blob, jpeg };
}

export async function pictureUrl(name: string): Promise<string> {
  const { blob } = await pictureOf(name);
  return new Promise((ok, fail) => {
    const reader = new FileReader();
    reader.onload = () => ok(reader.result as string);
    reader.onerror = () => fail(new Error("image"));
    reader.readAsDataURL(blob);
  });
}
