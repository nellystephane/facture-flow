// Réduit une photo (reçu, facture fournisseur) avant envoi : côté max 1280 px, JPEG, ~750 Ko maximum.
const MAX_CHARS = 950_000;

export async function compressImage(file: File, maxSide = 1280): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Choisissez une image (photo du reçu).');
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Impossible de traiter cette image.');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  for (const quality of [0.75, 0.6, 0.45, 0.3]) {
    const data = canvas.toDataURL('image/jpeg', quality);
    if (data.length <= MAX_CHARS) return data;
  }
  throw new Error('Image trop lourde : prenez une photo plus proche ou moins détaillée.');
}
