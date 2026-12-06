
/**
 * STREZLESS Education
 * Text translation, image OCR and PDF scanning
 * API: /api/education-translate
 */

const TEXT_MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
const VISION_MODEL = "@cf/google/gemma-4-26b-a4b-it";

const MAX_FILE_SIZE = 4 * 1024 * 1024;
const MAX_PAGES = 5;
const MAX_TEXT_LENGTH = 8000;

function reply(data, status = 200) {
  return Response.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff"
    }
  });
}



function outputText(result) {
  if (typeof result === "string") {
    return result.trim();
  }

  if (Array.isArray(result)) {
    return result
      .map(item => outputText(item))
      .filter(Boolean)
      .join("\n");
  }

  if (!result || typeof result !== "object") {
    return "";
  }

  const candidates = [
    result.choices?.[0]?.message?.content,
    result.choices?.[0]?.text,
    result.response,
    result.output_text,
    result.result,
    result.content,
    result.text
  ];

  for (const candidate of candidates) {
    if (
      candidate !== undefined &&
      candidate !== null &&
      candidate !== ""
    ) {
      const extracted = outputText(candidate);

      if (extracted) {
        return extracted;
      }
    }
  }

  return "";
}


  

function clean(value, max = 8000) {
  return String(value || "")
    .replace(/\u0000/g, "")
    .trim()
    .slice(0, max);
}

function toBase64(bytes) {
  let binary = "";

  for (let i = 0; i < bytes.length; i += 32768) {
    binary += String.fromCharCode(
      ...bytes.subarray(i, i + 32768)
    );
  }

  return btoa(binary);
}

/* OPTIONAL DAILY RATE LIMIT */
async function checkLimit(request, env) {
  if (!env.CHAT_LIMITS) return null;

  const ip = request.headers.get("CF-Connecting-IP") || "unknown";

  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(ip)
  );

  const hash = Array.from(new Uint8Array(digest))
    .map(byte => byte.toString(16).padStart(2, "0"))
    .join("");

  const key = "education-translator:" + hash;
  const now = Date.now();

  let record = {};
  const saved = await env.CHAT_LIMITS.get(key);

  if (saved) {
    try {
      record = JSON.parse(saved);
    } catch {
      record = {};
    }
  }

  if (record.lastRequest && now - record.lastRequest < 3000) {
    return reply({
      success: false,
      error: "Please wait a few seconds before trying again."
    }, 429);
  }

  if (!record.windowStart || now - record.windowStart >= 86400000) {
    record = {
      windowStart: now,
      count: 0,
      lastRequest: 0
    };
  }

  if (record.count >= 15) {
    return reply({
      success: false,
      error: "The daily usage limit has been reached. Please try again tomorrow."
    }, 429);
  }

  record.count++;
  record.lastRequest = now;

  await env.CHAT_LIMITS.put(
    key,
    JSON.stringify(record),
    { expirationTtl: 86400 }
  );

  return null;
}

/* EXTRACT TEXT FROM AN IMAGE */
async function scanImage(file, env, pageNumber) {
  const bytes = new Uint8Array(await file.arrayBuffer());

  const imageData =
    "data:" + file.type + ";base64," + toBase64(bytes);

  const result = await env.AI.run(VISION_MODEL, {
    messages: [
      {
        role: "system",
        content:
          "You are a precise multilingual OCR engine. " +
          "Transcribe only text visible in the image. " +
          "Do not translate, summarize, correct or invent text. " +
          "Preserve the original language, spelling, punctuation " +
          "and paragraph order. Preserve Arabic script and visible " +
          "vowel marks. Write [unclear] when a word cannot be read."
      },
      {
        role: "user",
        content: [
          {
            type: "text",
            text:
              "Extract all readable text from page " +
              pageNumber +
              ". Return only the original text in reading order."
          },
          {
            type: "image_url",
            image_url: { url: imageData }
          }
        ]
      }
    ],
    max_tokens: 4000,
    temperature: 0.1,
    chat_template_kwargs: {
      enable_thinking: false
    }
  });

  return clean(outputText(result), 12000);
}

/* EXTRACT TEXT FROM A PDF */
async function scanPdf(file, env) {
  if (typeof env.AI.toMarkdown !== "function") {
    throw new Error(
      "PDF scanning is not enabled on this AI binding. Please try page images instead."
    );
  }

  const result = await env.AI.toMarkdown({
    name: file.name || "document.pdf",
    blob: new Blob(
      [await file.arrayBuffer()],
      { type: "application/pdf" }
    )
  });

  const document = Array.isArray(result) ? result[0] : result;

  if (
    !document ||
    document.format === "error" ||
    !document.data
  ) {
    throw new Error(
      document?.error ||
      "The PDF could not be read. Try a clearer PDF or upload page images."
    );
  }

  return clean(document.data, 24000);
}

/* TRANSLATE AND EXPLAIN */
async function translateText(text, targetLanguage, env) {
  const languages = {
    ar: "Arabic",
    en: "English",
    fr: "French"
  };

  const target = languages[targetLanguage];

  if (!target) {
    throw new Error("Choose Arabic, English or French.");
  }

  const prompt = `
Translate the supplied text into ${target}.
Automatically identify the original language.

Return ONLY valid JSON in this format:

{
  "detected_language": "language name",
  "detected_language_code": "ar, en, fr or other",
  "translation": "complete natural translation",
  "word_by_word": [
    {
      "original": "original word or phrase",
      "transliteration": "Latin transliteration if useful",
      "meaning": "meaning in ${target}",
      "grammar_note": "short grammar explanation or empty string"
    }
  ],
  "learning_notes": [
    "short useful learning notes"
  ]
}

IMPORTANT RULES:

- Translate the complete text without omitting sentences.
- Preserve the original meaning and context.
- Do not invent missing words.
- Keep names, numbers and dates accurate.
- Give word-by-word meanings in original reading order.
- Group words into phrases when a literal one-word translation would be misleading.
- For Arabic, provide transliteration where useful.
- Explain useful Arabic grammar where appropriate.
- If the original text is already in the target language, identify that clearly.
- Return valid JSON only. Do not use Markdown fences.

TEXT:

${text}
`;

  const result = await env.AI.run(TEXT_MODEL, {
    messages: [
      {
        role: "system",
        content:
          "You are STREZLESS Education's accurate multilingual translator and language teacher."
      },
      {
        role: "user",
        content: prompt
      }
    ],
    max_tokens: 5000,
    temperature: 0.2
  });



const raw = outputText(result).trim();

if (!raw) {
  const responseFields =
    result && typeof result === "object"
      ? Object.keys(result).join(", ")
      : typeof result;

  throw new Error(
    "AI returned no readable text. Response fields: " +
    (responseFields || "none")
  );
}

  let data;

  try {
    const match = raw.match(/\{[\s\S]*\}/);
    data = JSON.parse(match ? match[0] : raw);
  } catch {
    return {
      detected_language: "Not identified",
      detected_language_code: "other",
      translation: raw,
      word_by_word: [],
      learning_notes: [
        "Word-by-word formatting was unavailable for this response."
      ]
    };
  }

  return {
    detected_language: clean(data.detected_language, 80),
    detected_language_code: clean(data.detected_language_code, 8),
    translation: clean(data.translation, 16000),

    word_by_word: Array.isArray(data.word_by_word)
      ? data.word_by_word.slice(0, 250).map(item => ({
          original: clean(item.original, 160),
          transliteration: clean(item.transliteration, 160),
          meaning: clean(item.meaning, 300),
          grammar_note: clean(item.grammar_note, 400)
        }))
      : [],

    learning_notes: Array.isArray(data.learning_notes)
      ? data.learning_notes.slice(0, 12).map(note => clean(note, 500))
      : []
  };
}

/* MAIN API */
export async function onRequestPost({ request, env }) {
  try {
    if (!env.AI || typeof env.AI.run !== "function") {
      return reply({
        success: false,
        error: "STREZLESS AI is not configured."
      }, 503);
    }

    const limited = await checkLimit(request, env);
    if (limited) return limited;

    const contentType = request.headers.get("Content-Type") || "";

    let sourceText = "";
    let targetLanguage = "en";
    let inputType = "text";
    let filesUsed = [];

    /* IMAGE OR PDF UPLOAD */
    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();

      targetLanguage = clean(
        form.get("target_language") || "en",
        8
      );

      const files = form.getAll("files")
        .filter(file =>
          file && typeof file.arrayBuffer === "function"
        );

      if (!files.length) {
        return reply({
          success: false,
          error: "Please choose an image or PDF."
        }, 400);
      }

      if (files.length > MAX_PAGES) {
        return reply({
          success: false,
          error: "Upload no more than five page images at a time."
        }, 400);
      }

      const hasPdf = files.some(file =>
        file.type === "application/pdf" ||
        String(file.name || "").toLowerCase().endsWith(".pdf")
      );

      if (hasPdf && files.length !== 1) {
        return reply({
          success: false,
          error: "Upload one PDF at a time. Multiple page images can be uploaded together."
        }, 400);
      }

      if (hasPdf) {
        const file = files[0];

        if (file.size > MAX_FILE_SIZE) {
          return reply({
            success: false,
            error: "The PDF must be 4 MB or smaller."
          }, 413);
        }

        inputType = "pdf";
        filesUsed.push(clean(file.name || "document.pdf", 120));
        sourceText = await scanPdf(file, env);

      } else {
        inputType = "image";

        const pages = [];

        for (let i = 0; i < files.length; i++) {
          const file = files[i];

          const allowed = [
            "image/jpeg",
            "image/png",
            "image/webp"
          ];

          if (!allowed.includes(file.type)) {
            return reply({
              success: false,
              error: "Use JPG, PNG or WebP images, or one PDF."
            }, 400);
          }

          if (file.size > MAX_FILE_SIZE) {
            return reply({
              success: false,
              error: "Each image must be 4 MB or smaller."
            }, 413);
          }

          filesUsed.push(clean(file.name || "Page " + (i + 1), 120));

          const extracted = await scanImage(file, env, i + 1);

          if (extracted) {
            pages.push(
              "PAGE " + (i + 1) + "\n" + extracted
            );
          }
        }

        sourceText = pages.join("\n\n");
      }

    /* PASTED TEXT */
    } else if (contentType.includes("application/json")) {
      const body = await request.json();

      sourceText = clean(body.text, MAX_TEXT_LENGTH);
      targetLanguage = clean(body.target_language || "en", 8);

    } else {
      return reply({
        success: false,
        error: "Send text or upload images/PDF documents."
      }, 415);
    }

    sourceText = clean(
      sourceText,
      inputType === "pdf" ? 24000 : 40000
    );

    if (!sourceText) {
      return reply({
        success: false,
        error: "No readable text was found. Try a clearer image or PDF."
      }, 422);
    }

    const result = await translateText(
      sourceText,
      targetLanguage,
      env
    );

    return reply({
      success: true,
      input_type: inputType,
      files: filesUsed,
      extracted_text: sourceText,
      detected_language: result.detected_language,
      detected_language_code: result.detected_language_code,
      target_language: targetLanguage,
      translation: result.translation,
      word_by_word: result.word_by_word,
      learning_notes: result.learning_notes
    });

  } catch (error) {
    console.error(
      "STREZLESS EDUCATION TRANSLATOR ERROR:",
      error
    );

    return reply({
      success: false,
      error: (
        error?.message ||
        "The translation could not be completed."
      ).slice(0, 400)
    }, 500);
  }
}
