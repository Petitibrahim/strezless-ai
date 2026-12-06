
/**
 * STREZLESS EDUCATION — ADVANCED TRANSLATOR
 * Text translation, image OCR, PDF scanning,
 * Arabic roots, gender, grammar and full Arabic harakat.
 * API: /api/education-translate
 */

const TEXT_MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
const VISION_MODEL = "@cf/google/gemma-4-26b-a4b-it";

const MAX_FILE_SIZE = 4 * 1024 * 1024;
const MAX_PAGES = 5;
const MAX_TEXT_LENGTH = 8000;

/* STANDARD API RESPONSE */
function reply(data, status = 200) {
  return Response.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff"
    }
  });
}

/* EXTRACT GENERATED TEXT FROM AI RESPONSE */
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
    result.choices?.[0]?.delta?.content,
    result.choices?.[0]?.text,
    result.response,
    result.output_text,
    result.generated_text,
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

      if (extracted) return extracted;
    }
  }

  return "";
}

/* SAFE TEXT CLEANING */
function clean(value, max = 8000) {
  return String(value ?? "")
    .replace(/\u0000/g, "")
    .trim()
    .slice(0, max);
}

/* CONVERT FILE BYTES TO BASE64 */
function toBase64(bytes) {
  let binary = "";

  for (let i = 0; i < bytes.length; i += 32768) {
    binary += String.fromCharCode(
      ...bytes.subarray(i, i + 32768)
    );
  }

  return btoa(binary);
}

/* DAILY RATE LIMIT */
async function checkLimit(request, env) {
  if (!env.CHAT_LIMITS) return null;

  const ip =
    request.headers.get("CF-Connecting-IP") || "unknown";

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

  if (
    record.lastRequest &&
    now - record.lastRequest < 3000
  ) {
    return reply({
      success: false,
      error: "Please wait a few seconds before trying again."
    }, 429);
  }

  if (
    !record.windowStart ||
    now - record.windowStart >= 86400000
  ) {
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

/* IMAGE OCR */
async function scanImage(file, env, pageNumber) {
  const bytes = new Uint8Array(
    await file.arrayBuffer()
  );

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
          "Preserve spelling, punctuation, paragraph order, " +
          "Arabic script and visible vowel marks. " +
          "Do not add Arabic vowel marks that are not visible " +
          "in the original image. " +
          "Write [unclear] when a word cannot be read."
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

/* PDF TEXT EXTRACTION */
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

  const document = Array.isArray(result)
    ? result[0]
    : result;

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

/* PARSE AI JSON */
function parseAIJson(raw) {
  let text = String(raw || "").trim();

  text = text
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "");

  try {
    return JSON.parse(text);
  } catch {}

  const first = text.indexOf("{");
  const last = text.lastIndexOf("}");

  if (first !== -1 && last > first) {
    return JSON.parse(text.slice(first, last + 1));
  }

  throw new Error(
    "The AI returned a response that could not be formatted."
  );
}

/* ADVANCED TRANSLATION AND LANGUAGE ANALYSIS */
async function translateText(text, targetLanguage, env) {
  const languages = {
    ar: "Arabic",
    en: "English",
    fr: "French"
  };

  const target = languages[targetLanguage];

  if (!target) {
    throw new Error(
      "Choose Arabic, English or French."
    );
  }

  const prompt = `
You are STREZLESS Education's advanced multilingual translator and Arabic language teacher.

TASK:
Translate the complete input into ${target}.
Automatically detect the original language.
Do not require the user to identify the source language.

Return ONLY valid JSON using this exact structure:

{
  "detected_language": "full language name",
  "detected_language_code": "ar, en, fr or other",
  "translation": "complete natural translation",
  "word_by_word": [
    {
      "original": "original word or phrase",
      "transliteration": "Latin transliteration where useful",
      "meaning": "meaning in the target language",
      "grammar_note": "short grammar explanation",
      "root": "Arabic root letters where applicable",
      "root_meaning": "meaning of the Arabic root",
      "gender": "masculine, feminine, not applicable or uncertain",
      "masculine_form": "masculine form where applicable",
      "feminine_form": "feminine form where applicable",
      "word_type": "noun, verb, adjective, particle or other"
    }
  ],
  "learning_notes": [
    "useful language-learning explanations"
  ]
}

IMPORTANT RULES:

LANGUAGE DETECTION:
- Identify the actual language of the supplied text.
- Support Arabic, English, French and other languages.
- Return the detected language even if it is the same as the target.
- Never confuse the source language with the target language.

TRANSLATION:
- Translate the entire text.
- Preserve meaning, names, numbers, dates and context.
- Never omit sentences.
- Do not invent missing words.
- If the source is already in the target language, say so clearly.

MANDATORY ARABIC HARAKAT — VERY IMPORTANT:
- Whenever you generate Arabic text, write it with full Arabic vowel marks (التشكيل الكامل).
- This is a permanent default requirement for STREZLESS Education.
- Apply it especially to the Arabic translation whenever the target language is Arabic.
- Include appropriate fatha, kasra, damma, sukun, shadda and tanwin wherever linguistically required.
- Include grammatical case endings (الإعراب) when the sentence context allows them to be determined.
- Apply vowel marks to Arabic words in generated examples, vocabulary explanations, masculine forms, feminine forms and learning notes.
- Do not return ordinary unvowelled Arabic when you are generating Arabic content.
- Use correct Modern Standard Arabic spelling and grammar.
- Place the vowel marks on the correct letters.
- Do not add random or guessed vowel marks when the correct reading cannot be established.
- If a word has multiple possible readings, use the reading appropriate to the sentence context.
- If the original source is Arabic, preserve it exactly in the extracted text and original-word fields. Do not pretend that OCR has found vowel marks that were not visible.
- If the target is Arabic and the source is already Arabic, the translation field should still present a properly vocalized version where the intended reading is clear.
- Keep Arabic root letters in their conventional root notation, such as ك-ت-ب, so the root remains easy to identify. Generated Arabic words and examples around the root should have appropriate vowel marks.

WORD ANALYSIS:
- Explain important words and phrases in their original reading order.
- Give natural meanings, not misleading literal translations.
- Provide transliteration where useful.
- Keep explanations concise and educational.
- If the target language is Arabic, ensure Arabic meanings and generated Arabic forms contain full appropriate vowel marks.

ARABIC ROOT ANALYSIS:
- For Arabic words, identify the root letters when they can be established reliably.
- Give the root in Arabic script, for example ك-ت-ب.
- Explain the basic meaning of the root.
- Distinguish the root from the word's grammatical pattern.
- Give a related word or form when useful.
- Do not invent a three-letter root for a word that does not have one.
- If the root is uncertain, return an empty root and explain the uncertainty in grammar_note.
- Do not force Arabic root analysis onto English or French words.

MASCULINE AND FEMININE:
- Identify grammatical gender for Arabic nouns and adjectives where applicable.
- Return masculine_form and feminine_form when a meaningful pair exists.
- Write generated Arabic masculine and feminine forms with appropriate harakat.
- Explain relevant adjective agreement when useful.
- Do not assume that every feminine word is formed by simply adding ة.
- Distinguish grammatical gender from biological sex.
- For verbs, explain gender agreement only where relevant.
- Use "not applicable" for words without grammatical gender.

OUTPUT:
- Keep JSON valid.
- Use empty strings for unavailable individual fields.
- Use concise explanations to reduce unnecessary processing.
- Do not include Markdown fences or text outside the JSON.
- Before returning the JSON, check every generated Arabic passage and add the appropriate harakat.
- Never remove vowel marks from Arabic output.

TEXT TO ANALYSE:

${text}
`;

  const result = await env.AI.run(TEXT_MODEL, {
    messages: [
      {
        role: "system",
        content:
          "You are an accurate multilingual translator and expert Arabic language teacher. " +
          "Whenever you generate Arabic text, you MUST use full appropriate Arabic harakat. " +
          "This requirement applies to translations, examples, vocabulary, masculine and feminine forms, and learning notes. " +
          "Follow the requested JSON structure exactly."
      },
      {
        role: "user",
        content: prompt
      }
    ],
    max_tokens: 5000,
    temperature: 0.1
  });

  const raw = outputText(result).trim();

  if (!raw) {
    const fields =
      result && typeof result === "object"
        ? Object.keys(result).join(", ")
        : typeof result;

    throw new Error(
      "AI returned no readable text. Response fields: " +
      (fields || "none")
    );
  }

  let data;

  try {
    data = parseAIJson(raw);
  } catch {
    return {
      detected_language: "Not identified",
      detected_language_code: "other",
      translation: raw,
      word_by_word: [],
      learning_notes: [
        "The translation was returned, but structured word analysis was unavailable."
      ]
    };
  }

  const words = Array.isArray(data.word_by_word)
    ? data.word_by_word.slice(0, 200).map(item => ({
        original: clean(item.original, 160),
        transliteration: clean(item.transliteration, 160),
        meaning: clean(item.meaning, 300),
        grammar_note: clean(item.grammar_note, 500),
        root: clean(item.root, 80),
        root_meaning: clean(item.root_meaning, 200),
        gender: clean(item.gender, 40),
        masculine_form: clean(item.masculine_form, 120),
        feminine_form: clean(item.feminine_form, 120),
        word_type: clean(item.word_type, 60)
      }))
    : [];

  return {
    detected_language: clean(
      data.detected_language || "Not identified",
      80
    ),
    detected_language_code: clean(
      data.detected_language_code || "other",
      8
    ),
    translation: clean(data.translation, 24000),
    word_by_word: words,
    learning_notes: Array.isArray(data.learning_notes)
      ? data.learning_notes
          .slice(0, 12)
          .map(note => clean(note, 500))
      : []
  };
}

/* MAIN API HANDLER */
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

    const contentType =
      request.headers.get("Content-Type") || "";

    let sourceText = "";
    let targetLanguage = "en";
    let inputType = "text";
    const filesUsed = [];

    /* IMAGE OR PDF UPLOAD */
    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();

      targetLanguage = clean(
        form.get("target_language") || "en",
        8
      );

      const files = form.getAll("files").filter(file =>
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
        String(file.name || "")
          .toLowerCase()
          .endsWith(".pdf")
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

        filesUsed.push(
          clean(file.name || "document.pdf", 120)
        );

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

          filesUsed.push(
            clean(file.name || "Page " + (i + 1), 120)
          );

          const extracted = await scanImage(
            file,
            env,
            i + 1
          );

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

      sourceText = clean(
        body.text,
        MAX_TEXT_LENGTH
      );

      targetLanguage = clean(
        body.target_language || "en",
        8
      );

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
