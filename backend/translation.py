import os
import logging
from abc import ABC, abstractmethod
from typing import List, Dict, Any, Optional

logger = logging.getLogger("voxsub.translation")

# Standard ISO-639-1 language dictionary with user-friendly labels
SUPPORTED_LANGUAGES = [
    {"code": "es", "name": "Spanish (Español)", "native": "Español"},
    {"code": "fr", "name": "French (Français)", "native": "Français"},
    {"code": "de", "name": "German (Deutsch)", "native": "Deutsch"},
    {"code": "hi", "name": "Hindi (हिन्दी)", "native": "हिन्दी"},
    {"code": "it", "name": "Italian (Italiano)", "native": "Italiano"},
    {"code": "pt", "name": "Portuguese (Português)", "native": "Português"},
    {"code": "ja", "name": "Japanese (日本語)", "native": "日本語"},
    {"code": "zh-CN", "name": "Chinese (Simplified - 简体中文)", "native": "简体中文"},
    {"code": "ar", "name": "Arabic (العربية)", "native": "العربية"},
    {"code": "ru", "name": "Russian (Русский)", "native": "Русский"},
    {"code": "ko", "name": "Korean (한국어)", "native": "한국어"},
    {"code": "nl", "name": "Dutch (Nederlands)", "native": "Nederlands"},
    {"code": "tr", "name": "Turkish (Türkçe)", "native": "Türkçe"},
    {"code": "pl", "name": "Polish (Polski)", "native": "Polski"},
    {"code": "en", "name": "English", "native": "English"}
]

class TranslationError(Exception):
    """Custom exception raised when translation fails or provider is unavailable."""
    pass

class BaseTranslationProvider(ABC):
    """Abstract base class defining translation provider interface."""

    @abstractmethod
    def translate_text(self, text: str, target_lang: str, source_lang: str = "auto") -> str:
        """Translates a single text string."""
        pass

    @abstractmethod
    def translate_segments(self, segments: List[Dict[str, Any]], target_lang: str, source_lang: str = "auto") -> List[Dict[str, Any]]:
        """Translates list of timestamped segments preserving timecodes and metadata."""
        pass

    @abstractmethod
    def is_available(self) -> bool:
        """Returns True if provider is configured and available."""
        pass

class MyMemoryTranslationProvider(BaseTranslationProvider):
    """
    Free, open translation provider using MyMemory Translation API.
    Does not require mandatory paid API key. Supports ISO language mapping.
    """
    def __init__(self):
        self._lang_map = {
            "es": "es-ES",
            "fr": "fr-FR",
            "de": "de-DE",
            "hi": "hi-IN",
            "it": "it-IT",
            "pt": "pt-PT",
            "ja": "ja-JP",
            "zh-CN": "zh-CN",
            "ar": "ar-SA",
            "ru": "ru-RU",
            "ko": "ko-KR",
            "nl": "nl-NL",
            "tr": "tr-TR",
            "pl": "pl-PL",
            "en": "en-US"
        }

    def is_available(self) -> bool:
        return True

    def _get_target_code(self, code: str) -> str:
        clean = code.lower().strip()
        if clean in self._lang_map:
            return self._lang_map[clean]
        for k, v in self._lang_map.items():
            if k in clean:
                return v
        return code

    def translate_text(self, text: str, target_lang: str, source_lang: str = "auto") -> str:
        if not text or not text.strip():
            return ""
        try:
            from deep_translator import MyMemoryTranslator
            tgt = self._get_target_code(target_lang)
            src = self._get_target_code(source_lang) if source_lang not in ("auto", "none", None) else "en-US"
            translator = MyMemoryTranslator(source=src, target=tgt)
            res = translator.translate(text)
            return res or text
        except Exception as e:
            logger.error(f"MyMemory translation error: {e}")
            raise TranslationError(f"Translation failed: {str(e)}")

    def translate_segments(self, segments: List[Dict[str, Any]], target_lang: str, source_lang: str = "auto") -> List[Dict[str, Any]]:
        if not segments:
            return []
        translated_segments = []
        for seg in segments:
            orig_text = str(seg.get("text", "")).strip()
            if orig_text:
                try:
                    trans_text = self.translate_text(orig_text, target_lang, source_lang)
                except Exception:
                    # Fallback to original text if single segment fails to avoid breaking entire file
                    trans_text = orig_text
            else:
                trans_text = ""

            translated_segments.append({
                "id": seg.get("id"),
                "start": seg.get("start"),
                "end": seg.get("end"),
                "text": trans_text,
                "speaker": seg.get("speaker")
            })
        return translated_segments

class GoogleTranslationProvider(BaseTranslationProvider):
    """
    Google Translate provider using deep-translator with fallback.
    """
    def is_available(self) -> bool:
        return True

    def translate_text(self, text: str, target_lang: str, source_lang: str = "auto") -> str:
        if not text or not text.strip():
            return ""
        try:
            from deep_translator import GoogleTranslator
            src = source_lang if source_lang and source_lang != "none" else "auto"
            translator = GoogleTranslator(source=src, target=target_lang)
            return translator.translate(text)
        except Exception as e:
            logger.warning(f"Google translator error ({e}), falling back to MyMemory...")
            # Fall back to MyMemory provider
            fallback = MyMemoryTranslationProvider()
            return fallback.translate_text(text, target_lang, source_lang)

    def translate_segments(self, segments: List[Dict[str, Any]], target_lang: str, source_lang: str = "auto") -> List[Dict[str, Any]]:
        if not segments:
            return []
        translated_segments = []
        for seg in segments:
            orig_text = str(seg.get("text", "")).strip()
            if orig_text:
                try:
                    trans_text = self.translate_text(orig_text, target_lang, source_lang)
                except Exception:
                    trans_text = orig_text
            else:
                trans_text = ""

            translated_segments.append({
                "id": seg.get("id"),
                "start": seg.get("start"),
                "end": seg.get("end"),
                "text": trans_text,
                "speaker": seg.get("speaker")
            })
        return translated_segments

class DeepLTranslationProvider(BaseTranslationProvider):
    """
    DeepL API provider for users who configure DEEPL_API_KEY.
    """
    def __init__(self, api_key: str):
        self.api_key = api_key

    def is_available(self) -> bool:
        return bool(self.api_key and self.api_key.strip())

    def translate_text(self, text: str, target_lang: str, source_lang: str = "auto") -> str:
        if not text or not text.strip():
            return ""
        try:
            from deep_translator import DeeplTranslator
            translator = DeeplTranslator(api_key=self.api_key, target=target_lang.upper(), source=source_lang.upper() if source_lang != 'auto' else 'auto')
            return translator.translate(text)
        except Exception as e:
            logger.error(f"DeepL translation error: {e}")
            raise TranslationError(f"DeepL translation error: {str(e)}")

    def translate_segments(self, segments: List[Dict[str, Any]], target_lang: str, source_lang: str = "auto") -> List[Dict[str, Any]]:
        translated_segments = []
        for seg in segments:
            orig_text = str(seg.get("text", "")).strip()
            trans_text = self.translate_text(orig_text, target_lang, source_lang) if orig_text else ""
            translated_segments.append({
                "id": seg.get("id"),
                "start": seg.get("start"),
                "end": seg.get("end"),
                "text": trans_text,
                "speaker": seg.get("speaker")
            })
        return translated_segments

def get_translation_provider() -> BaseTranslationProvider:
    """
    Factory function returning the configured translation provider.
    Checks environment configuration: TRANSLATION_PROVIDER and API keys.
    """
    provider_name = os.getenv("TRANSLATION_PROVIDER", "mymemory").lower()
    deepl_key = os.getenv("DEEPL_API_KEY")

    if deepl_key and provider_name == "deepl":
        return DeepLTranslationProvider(deepl_key)
    elif provider_name == "google":
        return GoogleTranslationProvider()
    else:
        # Default reliable free provider
        return MyMemoryTranslationProvider()
