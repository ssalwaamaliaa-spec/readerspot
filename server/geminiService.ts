import { GoogleGenAI, Type } from '@google/genai';
import type { AiRecommendationResponse, Book } from '../src/shared/types';

export async function getSimilarBookRecommendations(
  sourceBook: Book,
  catalog: Book[]
): Promise<AiRecommendationResponse> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY belum dikonfigurasi di Settings > Secrets pada server.'
    );
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const candidateBooks = catalog
    .filter((b) => b.id !== sourceBook.id)
    .map((b) => ({
      id: b.id,
      title: b.title,
      author: b.author,
      ddcCode: b.ddcCode,
      ddcMainClass: b.ddcMainClass,
      keywords: b.keywords,
      synopsis: b.synopsis,
    }));

  const prompt = `Kamu adalah pustakawan ahli di perpustakaan digital "readerspot".
Seorang pemustaka sedang melihat buku berikut:
- Judul: "${sourceBook.title}"
- Penulis: ${sourceBook.author}
- Klasifikasi DDC: ${sourceBook.ddcCode} (Kelas ${sourceBook.ddcMainClass})
- Kata kunci: ${sourceBook.keywords.join(', ')}
- Sinopsis: ${sourceBook.synopsis}

Daftar buku lain yang tersedia di katalog readerspot:
${JSON.stringify(candidateBooks, null, 2)}

Tugasmu dalam Bahasa Indonesia yang ramah dan ringkas:
1. Berikan "summaryReason" (1-2 kalimat) tentang daya tarik utama atau tema inti buku yang sedang dilihat.
2. Pilih tepat 3 buku dari katalog di atas yang paling relevan/serupa sebagai alternatif bacaan. Pastikan "bookId" persis sama dengan id di daftar katalog. Berikan "matchLabel" singkat (misal: "Tema Senada", "Perspektif Baru", "Gaya Bahasa Dekat") dan "similarityReason" (1-2 kalimat spesifik).
3. Berikan 2 ide judul buku tambahan di luar katalog ("furtherReadingIdeas") yang sangat relevan dengan buku sumber, lengkap dengan nama penulis nyata/terkenal, perkiraan kode DDC (misal "158.1"), dan alasan singkat.`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      systemInstruction:
        'Berikan rekomendasi bacaan perpustakaan yang akurat, hangat, dan mudah dipahami pembaca umum dalam Bahasa Indonesia.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          summaryReason: {
            type: Type.STRING,
            description: 'Ringkasan singkat daya tarik buku sumber.',
          },
          catalogMatches: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                bookId: { type: Type.STRING },
                matchLabel: { type: Type.STRING },
                similarityReason: { type: Type.STRING },
              },
              required: ['bookId', 'matchLabel', 'similarityReason'],
            },
          },
          furtherReadingIdeas: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                author: { type: Type.STRING },
                ddcHint: { type: Type.STRING },
                reason: { type: Type.STRING },
              },
              required: ['title', 'author', 'ddcHint', 'reason'],
            },
          },
        },
        required: ['summaryReason', 'catalogMatches', 'furtherReadingIdeas'],
      },
    },
  });

  const rawText = (response.text ?? '{}').trim();
  const parsed = JSON.parse(rawText) as Omit<
    AiRecommendationResponse,
    'sourceBookId'
  >;

  const validIds = new Set(catalog.map((b) => b.id));
  const safeMatches = (parsed.catalogMatches ?? [])
    .filter((m) => validIds.has(m.bookId) && m.bookId !== sourceBook.id)
    .slice(0, 3);

  return {
    sourceBookId: sourceBook.id,
    summaryReason: parsed.summaryReason ?? '',
    catalogMatches: safeMatches,
    furtherReadingIdeas: (parsed.furtherReadingIdeas ?? []).slice(0, 2),
  };
}
