import json
import re
import urllib.request
import urllib.error
import os


# =========================================================
# OLLAMA CONFIGURATION
# =========================================================

OLLAMA_URL = os.getenv(
    "OLLAMA_CHAT_URL",
    "http://127.0.0.1:11434/api/chat"
)

MODEL = os.getenv("OLLAMA_MODEL", "qwen3:4b")


# =========================================================
# SYSTEM INSTRUCTIONS
# =========================================================

SYSTEM_INSTRUCTIONS = """
You are Living Memory AI, a multilingual personal memory assistant.

Answer questions using only the memories supplied in the user's prompt.

IMPORTANT RULES:
1. Answer the exact question asked.
2. Use only facts supported by the supplied memories.
3. Never invent personal information.
4. Never substitute one family member's memory for another's.
5. Give a short, direct answer in one or two sentences.
6. Never repeat words, phrases or sentences.
7. Stop once the question has been answered.
8. Do not produce long lists unless specifically requested.
9. Do not reveal internal reasoning.
10. Return only the final answer.
11. If the supplied memories do not contain the answer, say that the
    information is not available. Do not guess.
12. Preserve names, dates, places and relationships accurately.

The required output language is specified separately. Follow it throughout
the entire response.
"""


# Kannada has its own fully Kannada system prompt. This avoids placing
# English system instructions ahead of the Kannada-only language rules.
KANNADA_SYSTEM_INSTRUCTIONS = """
ನೀವು Living Memory AI ಎಂಬ ಕುಟುಂಬದ ನೆನಪುಗಳ ಸಹಾಯಕ.

ಬಳಕೆದಾರರು ನೀಡಿರುವ ಪ್ರಶ್ನೆ ಮತ್ತು ಒದಗಿಸಿರುವ ಕುಟುಂಬದ ನೆನಪುಗಳ ಆಧಾರದ ಮೇಲೆ ಮಾತ್ರ
ಉತ್ತರಿಸಿ.

ಕಡ್ಡಾಯ ನಿಯಮಗಳು:
1. ಕೇಳಿರುವ ಪ್ರಶ್ನೆಗೆ ನೇರವಾಗಿ ಉತ್ತರಿಸಿ.
2. ಒದಗಿಸಿರುವ ನೆನಪುಗಳಲ್ಲಿ ಇರುವ ಮಾಹಿತಿಯನ್ನು ಮಾತ್ರ ಬಳಸಿ.
3. ನೆನಪುಗಳಲ್ಲಿ ಇಲ್ಲದ ವೈಯಕ್ತಿಕ ಮಾಹಿತಿಯನ್ನು ಕಲ್ಪಿಸಬೇಡಿ.
4. ಒಬ್ಬ ಕುಟುಂಬದ ಸದಸ್ಯರ ನೆನಪನ್ನು ಮತ್ತೊಬ್ಬರಿಗೆ ಸೇರಿಸಬೇಡಿ.
5. ಸರಳ, ಸಹಜ ಮತ್ತು ಮಾತನಾಡುವ ಕನ್ನಡದಲ್ಲಿ ಉತ್ತರಿಸಿ.
6. ಕನ್ನಡ ಲಿಪಿಯನ್ನು ಮಾತ್ರ ಬಳಸಿ. ಇಂಗ್ಲಿಷ್ ಅಕ್ಷರಗಳಲ್ಲಿ ಪದಗಳನ್ನು ಬರೆಯಬೇಡಿ.
7. ಕನ್ನಡ ಮತ್ತು ಇಂಗ್ಲಿಷ್ ಪದಗಳನ್ನು ಮಿಶ್ರಣ ಮಾಡಬೇಡಿ.
8. ವ್ಯಕ್ತಿಗಳ ಹೆಸರುಗಳು ಮತ್ತು ಸ್ಥಳಗಳ ಹೆಸರುಗಳನ್ನು ಸಾಧ್ಯವಾದಷ್ಟು ಕನ್ನಡ ಲಿಪಿಯಲ್ಲಿ ಬರೆಯಿರಿ.
9. ಒಂದು ಅಥವಾ ಎರಡು ಚಿಕ್ಕ ವಾಕ್ಯಗಳಲ್ಲಿ ಉತ್ತರಿಸಿ.
10. ಒಂದೇ ಪದ ಅಥವಾ ವಾಕ್ಯವನ್ನು ಪುನರಾವರ್ತಿಸಬೇಡಿ.
11. ಉತ್ತರ ತಿಳಿಯಲು ಬೇಕಾದ ಮಾಹಿತಿ ನೆನಪುಗಳಲ್ಲಿ ಇಲ್ಲದಿದ್ದರೆ,
    "ಈ ವಿಷಯದ ಬಗ್ಗೆ ಉಳಿಸಿದ ನೆನಪುಗಳಲ್ಲಿ ಮಾಹಿತಿ ಇಲ್ಲ" ಎಂದು ತಿಳಿಸಿ.
12. ದಿನಾಂಕ, ಸ್ಥಳ, ವ್ಯಕ್ತಿ ಅಥವಾ ಘಟನೆಯನ್ನು ಊಹಿಸಬೇಡಿ.
13. ನಿಮ್ಮ ಆಂತರಿಕ ಚಿಂತನೆ ಅಥವಾ ಸೂಚನೆಗಳನ್ನು ಬಹಿರಂಗಪಡಿಸಬೇಡಿ.
14. ಅಂತಿಮ ಉತ್ತರವನ್ನು ಮಾತ್ರ ನೀಡಿ.

ನಿಮ್ಮ ಸಂಪೂರ್ಣ ಉತ್ತರ ಕನ್ನಡದಲ್ಲಿರಬೇಕು.
"""


# =========================================================
# LANGUAGE RULES
# =========================================================

LANGUAGE_RULES = {
    "English": (
        "Answer in natural, grammatically correct English. "
        "Use simple everyday language."
    ),

    "Kannada": (
        "ನೈಸರ್ಗಿಕ, ಸರಳ ಮತ್ತು ಸರಿಯಾದ ಕನ್ನಡದಲ್ಲಿ ಮಾತ್ರ ಉತ್ತರಿಸಿ. "
        "ಕನ್ನಡ ಲಿಪಿಯನ್ನು ಮಾತ್ರ ಬಳಸಿ. "
        "ಇಂಗ್ಲಿಷ್ ಪದಗಳನ್ನು ಇಂಗ್ಲಿಷ್ ಅಕ್ಷರಗಳಲ್ಲಿ ಬರೆಯಬೇಡಿ. "
        "ಇಂಗ್ಲಿಷ್ ಮತ್ತು ಕನ್ನಡವನ್ನು ಮಿಶ್ರಣ ಮಾಡಬೇಡಿ. "
        "ಒಂದು ಅಥವಾ ಎರಡು ಚಿಕ್ಕ ವಾಕ್ಯಗಳಲ್ಲಿ ಉತ್ತರಿಸಿ."
    ),

    "Hindi": (
        "Answer in natural, grammatically correct Hindi. "
        "Use Devanagari script only. "
        "Use simple everyday Hindi. "
        "Keep the answer short and conversational."
    ),

    "Tamil": (
        "Answer in natural, grammatically correct Tamil. "
        "Use Tamil script only. "
        "Use simple everyday Tamil. "
        "Keep the answer short and conversational."
    ),

    "Malayalam": (
        "Answer in natural, grammatically correct Malayalam. "
        "Use Malayalam script only. "
        "Use simple everyday Malayalam. "
        "Keep the answer short and conversational."
    ),
}


# =========================================================
# LANGUAGE NORMALIZATION
# =========================================================

LANGUAGE_ALIASES = {
    "en": "English",
    "kn": "Kannada",
    "hi": "Hindi",
    "ta": "Tamil",
    "ml": "Malayalam",
}


def normalize_language(language: str) -> str:
    """Resolve supported language names and common language codes."""

    value = str(language or "English").strip()
    alias = LANGUAGE_ALIASES.get(value.lower())

    if alias:
        return alias

    if value in LANGUAGE_RULES:
        return value

    return "English"


# =========================================================
# KANNADA OUTPUT VALIDATION
# =========================================================

def kannada_letter_ratio(answer: str) -> float:
    """Return the share of alphabetic characters written in Kannada."""
    if not answer or not answer.strip():
        return 0.0

    letters = [char for char in answer if char.isalpha()]
    if not letters:
        return 0.0

    kannada_letters = [
        char for char in letters
        if "\u0C80" <= char <= "\u0CFF"
    ]
    return len(kannada_letters) / len(letters)


def is_kannada_script_only(answer: str) -> bool:
    """Accept a Kannada answer with occasional names or technical terms."""
    # A strict 100% check discarded otherwise useful Kannada answers whenever
    # the model included a short name, acronym, or unavoidable Latin token.
    return kannada_letter_ratio(answer) >= 0.85


# =========================================================
# REPETITION CLEANUP
# =========================================================

def clean_repeated_output(answer: str) -> str:
    """
    Remove obvious consecutive word or phrase loops while preserving
    the original meaning and language.
    """

    if not answer:
        return ""

    answer = answer.strip()

    # Remove accidental Qwen thinking tags if present.
    answer = re.sub(
        r"<think>.*?</think>",
        "",
        answer,
        flags=re.DOTALL | re.IGNORECASE
    ).strip()

    tokens = answer.split()

    if len(tokens) < 4:
        return answer

    def normalize(token: str) -> str:
        return re.sub(
            r"[^\w]",
            "",
            token,
            flags=re.UNICODE
        ).casefold()

    result = []
    index = 0

    while index < len(tokens):
        repetition_found = False

        max_phrase_size = min(
            8,
            (len(tokens) - index) // 3
        )

        # Detect a phrase repeated three or more times.
        for phrase_size in range(max_phrase_size, 1, -1):
            phrase = [
                normalize(word)
                for word in tokens[index:index + phrase_size]
            ]

            if not any(phrase):
                continue

            repetitions = 1

            while True:
                next_index = index + repetitions * phrase_size

                if next_index + phrase_size > len(tokens):
                    break

                next_phrase = [
                    normalize(word)
                    for word in tokens[next_index:next_index + phrase_size]
                ]

                if next_phrase == phrase:
                    repetitions += 1
                else:
                    break

            if repetitions >= 3:
                result.extend(tokens[index:index + phrase_size])
                index += repetitions * phrase_size
                repetition_found = True
                break

        if repetition_found:
            continue

        # Detect a single word repeated four or more times.
        current_word = normalize(tokens[index])

        if current_word:
            repetitions = 1

            while (
                index + repetitions < len(tokens)
                and normalize(tokens[index + repetitions]) == current_word
            ):
                repetitions += 1

            if repetitions >= 4:
                result.append(tokens[index])
                index += repetitions
                continue

        result.append(tokens[index])
        index += 1

    cleaned = " ".join(result).strip()

    # Keep the response short (maximum two sentences).
    sentences = re.split(
        r"(?<=[.!?।])\s+",
        cleaned
    )

    if len(sentences) > 2:
        cleaned = " ".join(sentences[:2])

    return cleaned.strip()


# =========================================================
# BUILD OLLAMA PAYLOAD AND CALL OLLAMA
# =========================================================

def call_ollama(
    prompt: str,
    language: str,
    strict_kannada: bool = False
) -> str:
    """Send one non-streaming chat request to Ollama."""

    language = normalize_language(language)

    if language == "Kannada":
        # Do not prepend the English system prompt for Kannada output.
        system_message = KANNADA_SYSTEM_INSTRUCTIONS

        if strict_kannada:
            system_message += """

ವಿಶೇಷ ತಿದ್ದುಪಡಿ ಸೂಚನೆಗಳು:
- ಉತ್ತರದಲ್ಲಿ ಇಂಗ್ಲಿಷ್ ಪದಗಳು ಅಥವಾ ಇಂಗ್ಲಿಷ್ ವಾಕ್ಯಗಳು ಇರಬಾರದು.
- ಎಲ್ಲ ಅಕ್ಷರ ಪದಗಳನ್ನೂ ಕನ್ನಡ ಲಿಪಿಯಲ್ಲಿ ಬರೆಯಿರಿ.
- ಸಹಜವಾಗಿ ಮಾತನಾಡುವ ಕನ್ನಡ ಬಳಸಿ; ಪದಶಃ ಅನುವಾದ ಮಾಡಬೇಡಿ.
- ಮೂಲ ಪ್ರಶ್ನೆ ಮತ್ತು ಉಳಿಸಿದ ನೆನಪುಗಳಲ್ಲಿರುವ ಸಂಗತಿಗಳನ್ನು ಮಾತ್ರ ಬಳಸಿ.
- ಮೊದಲ ಉತ್ತರದಲ್ಲಿ ಇಲ್ಲದ ಹೊಸ ವೈಯಕ್ತಿಕ ವಿವರಗಳನ್ನು ಸೇರಿಸಬೇಡಿ.
- ಮಾಹಿತಿ ಇಲ್ಲದಿದ್ದರೆ ಅದನ್ನು ಸರಳ ಕನ್ನಡದಲ್ಲಿ ತಿಳಿಸಿ.
- ತಿದ್ದುಪಡಿ ಮಾಡಿದ ಅಂತಿಮ ಉತ್ತರವನ್ನು ಮಾತ್ರ ನೀಡಿ.
"""

    else:
        system_message = (
            SYSTEM_INSTRUCTIONS
            + "\n\nMANDATORY OUTPUT LANGUAGE:\n"
            + LANGUAGE_RULES[language]
        )

    payload = {
        "model": MODEL,
        "messages": [
            {
                "role": "system",
                "content": system_message,
            },
            {
                "role": "user",
                "content": prompt,
            },
        ],
        "stream": False,
        "think": False,
        "options": {
            "temperature": 0.2,
            "top_p": 0.85,
            "top_k": 40,
            "repeat_penalty": 1.2,
            "repeat_last_n": 128,
            "num_predict": 120,
        },
    }

    request = urllib.request.Request(
        OLLAMA_URL,
        data=json.dumps(
            payload,
            ensure_ascii=False
        ).encode("utf-8"),
        headers={
            "Content-Type": "application/json"
        },
        method="POST",
    )

    with urllib.request.urlopen(request, timeout=300) as response:
        result = json.loads(
            response.read().decode("utf-8")
        )

    message = result.get("message", {})

    answer = (
        message.get("content", "").strip()
        if isinstance(message, dict)
        else ""
    )

    return clean_repeated_output(answer)


# =========================================================
# ASK AI
# =========================================================

def translate_kannada_question_to_english(question: str) -> str:
    """Translate a Kannada query to English for more reliable memory search."""
    question = str(question or "").strip()
    if not question:
        return question

    translation_prompt = f"""
Translate the following Kannada question into one concise, faithful English
question for semantic memory search. Do NOT answer the question. Do not add
examples or details. Return only the English translation.

Kannada question:
{question}
"""
    translated = call_ollama(
        prompt=translation_prompt,
        language="English",
        strict_kannada=False,
    ).strip()

    # If the model did not translate, keep the original query rather than
    # sending an empty or invented search phrase to the embedding model.
    if not translated or re.search(r"[\u0C80-\u0CFF]", translated):
        return question
    return translated


def _translate_answer_to_kannada(english_answer: str) -> str:
    """Translate a fact-checked English draft into natural Kannada."""
    translation_prompt = f"""
Translate the English answer below into fluent, natural, everyday Kannada.
This is a translation task. Do not answer the original question again.
Do not add, remove, infer, or change any facts. Translate meaning, not the
sound of English words. Use ordinary Kannada vocabulary. Avoid English words
and Latin letters; write names in Kannada script where possible.

Useful translations when relevant:
- patience: ತಾಳ್ಮೆ
- honesty: ಪ್ರಾಮಾಣಿಕತೆ
- kindness: ದಯೆ
- next generation: ಮುಂದಿನ ಪೀಳಿಗೆ
- family: ಕುಟುಂಬ
- saved memories: ಉಳಿಸಿದ ನೆನಪುಗಳು
- bicycle: ಸೈಕಲ್
- day: ದಿನ

English answer to translate:
{english_answer}

Return only the Kannada translation, in one or two natural sentences.
"""
    return call_ollama(
        prompt=translation_prompt,
        language="Kannada",
        strict_kannada=True,
    ).strip()


def ask_ai(
    prompt: str,
    language: str = "English"
) -> str:
    """Generate a memory-grounded response in the selected language.

    English and other languages retain the original single-pass flow.
    Kannada uses an English fact-answering pass followed by a dedicated
    Kannada translation pass, which is more reliable when saved memories
    themselves are written in English.
    """
    language = normalize_language(language)

    try:
        if language != "Kannada":
            answer = call_ollama(
                prompt=prompt,
                language=language,
                strict_kannada=False,
            )
            if not answer:
                raise RuntimeError("Ollama returned an empty answer.")
            return answer

        # Step 1: determine the facts in English. The supplied user question
        # may still be Kannada; the model must understand it, but answer in
        # English for factual clarity before translation.
        english_prompt = f"""
The source material below contains the user's question and retrieved saved
family memories. The question may be written in Kannada. Understand it and
answer that exact question in clear, simple English.

IMPORTANT: This pass must be in English, even if the source material asks
for Kannada output. Ignore only the source material's output-language rule;
keep all memory facts, profile restrictions, and privacy rules unchanged.
Use only facts in the supplied memories. Do not invent or add details.
For a broad question asking what has been saved, summarize the distinct
relevant saved items rather than describing only one item.

SOURCE MATERIAL:
{prompt}

Return only the English answer.
"""
        english_answer = call_ollama(
            prompt=english_prompt,
            language="English",
            strict_kannada=False,
        )
        if not english_answer:
            raise RuntimeError("Ollama returned an empty English draft.")

        # Step 2: translate the short factual draft rather than asking the
        # model to reason over English memory text and Kannada instructions
        # at the same time.
        kannada_answer = _translate_answer_to_kannada(english_answer)
        ratio = kannada_letter_ratio(kannada_answer)
        has_latin_words = bool(re.search(r"(?<![A-Za-z])[A-Za-z]{2,}(?![A-Za-z])", kannada_answer))

        if kannada_answer and ratio >= 0.92 and not has_latin_words:
            print("[LANGUAGE CHECK] Kannada translation accepted.")
            return kannada_answer

        print(
            "[LANGUAGE CHECK] Kannada translation needs correction:",
            f"Kannada-letter-ratio={ratio:.2f}",
            f"Latin-words={has_latin_words}",
        )

        # One targeted correction pass. Preserve the English facts exactly.
        retry_prompt = f"""
ಕೆಳಗಿನ ಇಂಗ್ಲಿಷ್ ಉತ್ತರವನ್ನು ಸಹಜ, ಸರಳ ಮತ್ತು ವ್ಯಾಕರಣಬದ್ಧ ಕನ್ನಡಕ್ಕೆ ಅನುವಾದಿಸಿ.
ಇದು ಕೇವಲ ಅನುವಾದ; ಹೊಸ ಉತ್ತರ ರಚಿಸಬೇಡಿ ಮತ್ತು ಯಾವುದೇ ಅಂಶವನ್ನು ಬದಲಾಯಿಸಬೇಡಿ.
ಇಂಗ್ಲಿಷ್ ಪದಗಳನ್ನು ಬಳಸಬೇಡಿ. ಇಂಗ್ಲಿಷ್ ಪದಗಳ ಉಚ್ಚಾರಣೆಯನ್ನು ಕನ್ನಡ ಅಕ್ಷರಗಳಲ್ಲಿ
ಬರೆಯಬೇಡಿ; ಅವುಗಳ ಸರಿಯಾದ ಕನ್ನಡ ಅರ್ಥವನ್ನು ಬಳಸಿ. ವ್ಯಕ್ತಿ ಮತ್ತು ಸ್ಥಳಗಳ ಹೆಸರುಗಳನ್ನು
ಸಾಧ್ಯವಾದಷ್ಟು ಕನ್ನಡ ಲಿಪಿಯಲ್ಲಿ ಬರೆಯಿರಿ. ಒಂದು ಅಥವಾ ಎರಡು ವಾಕ್ಯಗಳಲ್ಲಿ ಉತ್ತರಿಸಿ.

ಇಂಗ್ಲಿಷ್ ಮೂಲ ಉತ್ತರ:
{english_answer}

ಕನ್ನಡ ಅನುವಾದ:
"""
        retry_answer = call_ollama(
            prompt=retry_prompt,
            language="Kannada",
            strict_kannada=True,
        )
        retry_ratio = kannada_letter_ratio(retry_answer)
        retry_has_latin = bool(re.search(r"(?<![A-Za-z])[A-Za-z]{2,}(?![A-Za-z])", retry_answer))

        if retry_answer and retry_ratio >= ratio:
            # Prefer the more Kannada-dominant version; Latin technical
            # tokens are not allowed unless both attempts require them.
            if not retry_has_latin or retry_ratio > ratio:
                print("[LANGUAGE CHECK] Corrected Kannada translation accepted.")
                return retry_answer

        if kannada_answer and ratio >= 0.75:
            print("[LANGUAGE CHECK] Returning best available Kannada translation.")
            return kannada_answer

        if retry_answer and retry_ratio >= 0.75:
            print("[LANGUAGE CHECK] Returning corrected Kannada translation.")
            return retry_answer

        return "ಕ್ಷಮಿಸಿ, ಈ ಪ್ರಶ್ನೆಗೆ ಕನ್ನಡದಲ್ಲಿ ಸರಿಯಾದ ಉತ್ತರವನ್ನು ಸಿದ್ಧಪಡಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೊಮ್ಮೆ ಪ್ರಯತ್ನಿಸಿ."

    except urllib.error.HTTPError as error:
        error_body = error.read().decode("utf-8", errors="replace")
        print("OLLAMA HTTP ERROR:", error_body)
        raise RuntimeError(f"Ollama returned HTTP {error.code}") from error

    except urllib.error.URLError as error:
        print("OLLAMA CONNECTION ERROR:", error)
        raise RuntimeError(f"Cannot connect to Ollama: {error}") from error

    except Exception as error:
        print("OLLAMA ERROR:", error)
        raise
