export interface AIResponse {
  type: 'text' | 'image' | 'spss' | 'media';
  content: string;
  imageUrl?: string;
  spssData?: {
    n: number;
    mean: number;
    median: number;
    stdDev: number;
    variance: number;
    min: number;
    max: number;
    interpretation: string;
  };
  mediaData?: {
    title: string;
    format: 'mp4' | 'mp3';
    downloadUrl: string;
  };
}

// Preset visual khas Fahmzy: Warm dark brown tones with glowing amber accents
const FAHMZY_STYLE_PROMPT =
  'warm dark brown color palette, glowing amber and golden rim lighting, rich cinematic shadows, ultra-detailed realistic texture, 8k resolution, masterpiece';

export function buildFahmzyImageUrl(userPrompt: string): string {
  const cleanPrompt = userPrompt
    .replace(/^(buatkan gambar|gambar|generate image|foto)\s*/i, '')
    .trim();
  const fullPrompt = `${cleanPrompt}, ${FAHMZY_STYLE_PROMPT}`;
  const encoded = encodeURIComponent(fullPrompt);
  const seed = Math.floor(Math.random() * 100000);
  return `https://image.pollinations.ai/prompt/${encoded}?width=1024&height=1024&seed=${seed}&nologo=true&enhance=true`;
}

export function analyzeSPSSData(numbers: number[]): AIResponse['spssData'] {
  const n = numbers.length;
  if (n === 0) {
    throw new Error('Data numerik tidak ditemukan untuk analisis SPSS.');
  }

  const sorted = [...numbers].sort((a, b) => a - b);
  const sum = numbers.reduce((acc, val) => acc + val, 0);
  const mean = sum / n;

  const mid = Math.floor(n / 2);
  const median =
    n % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;

  const variance =
    n > 1
      ? numbers.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0) / (n - 1)
      : 0;
  const stdDev = Math.sqrt(variance);

  const cv = mean !== 0 ? (stdDev / Math.abs(mean)) * 100 : 0;
  const distributionNote =
    cv < 15
      ? 'Distribusi data sangat homogen (variasi rendah).'
      : cv < 30
      ? 'Distribusi data cukup moderat dan stabil.'
      : 'Distribusi data heterogen (variansi tinggi antar sampel).';

  return {
    n,
    mean: Number(mean.toFixed(4)),
    median: Number(median.toFixed(4)),
    stdDev: Number(stdDev.toFixed(4)),
    variance: Number(variance.toFixed(4)),
    min: sorted[0],
    max: sorted[n - 1],
    interpretation: `Berdasarkan uji statistik deskriptif (N = ${n}), nilai rata-rata (Mean) adalah ${mean.toFixed(2)} dengan simpangan baku (Std. Deviation) sebesar ${stdDev.toFixed(2)}. ${distributionNote}`,
  };
}

export async function processAIPrompt(prompt: string): Promise<AIResponse> {
  const lower = prompt.toLowerCase().trim();

  // 1. Deteksi Permintaan Gambar (Fahmzy Visual Style)
  if (
    lower.startsWith('gambar ') ||
    lower.startsWith('buatkan gambar') ||
    lower.startsWith('/img') ||
    lower.includes('generate image')
  ) {
    const cleaned = prompt.replace(/^\/img\s*/i, '');
    const imageUrl = buildFahmzyImageUrl(cleaned);
    return {
      type: 'image',
      content: `Gambar berhasil dibuat dengan estetika **Fahmzy Warm Amber**: "${cleaned}"`,
      imageUrl,
    };
  }

  // 2. Deteksi Perhitungan Matematika / Statistik SPSS
  if (
    lower.startsWith('/spss') ||
    lower.includes('hitung spss') ||
    lower.includes('uji statistik') ||
    lower.includes('standar deviasi')
  ) {
    const extractedNumbers = prompt
      .match(/-?\d+(\.\d+)?/g)
      ?.map((num) => parseFloat(num));

    if (extractedNumbers && extractedNumbers.length >= 2) {
      const spssData = analyzeSPSSData(extractedNumbers);
      return {
        type: 'spss',
        content: `### Output Analisis Statistik Deskriptif (Logika SPSS)\n${spssData?.interpretation}`,
        spssData,
      };
    }
  }

  // 3. Deteksi Media Downloader (MP4 / MP3)
  if (
    lower.startsWith('/mp4') ||
    lower.startsWith('/mp3') ||
    lower.includes('download video') ||
    lower.includes('download lagu')
  ) {
    const isMp3 = lower.startsWith('/mp3') || lower.includes('mp3') || lower.includes('lagu');
    const urlMatch = prompt.match(/https?:\/\/[^\s]+/);
    const targetUrl = urlMatch ? urlMatch[0] : 'https://example.com/media';

    return {
      type: 'media',
      content: `Media siap diunduh dalam format **${isMp3 ? 'MP3 (Audio 320kbps)' : 'MP4 (Video HD 1080p)'}**.`,
      mediaData: {
        title: `Fahmzy_Media_${Date.now()}.${isMp3 ? 'mp3' : 'mp4'}`,
        format: isMp3 ? 'mp3' : 'mp4',
        downloadUrl: `https://co.wuk.sh/api/json?url=${encodeURIComponent(targetUrl)}`,
      },
    };
  }

  // 4. Respons AI & Pembuat Kode Umum
  return {
    type: 'text',
    content: `Berikut analisis Fahmzy AI untuk: **"${prompt}"**\n\nGunakan perintah cepat di bawah jika ingin mengakses fitur spesifik:\n- Ketik \`/img [deskripsi]\` untuk membuat gambar bergaya *Fahmzy Warm Amber*\n- Ketik \`/spss 12, 15, 18, 22, 25\` untuk analisis data statistik & matematika\n- Ketik \`/mp4 [link]\` atau \`/mp3 [link]\` untuk mengunduh media`,
  };
}