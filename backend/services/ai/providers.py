import time
from typing import Optional
import structlog
from .base_provider import BaseAIProvider
from .models import AIResponse, ErrorType
from ...core.config import settings

logger = structlog.get_logger()


def _classify_provider_error(err_str: str) -> ErrorType:
    lower = err_str.lower()
    if any(
        k in lower
        for k in (
            "credit_balance_exhausted",
            "insufficient_quota",
            "no credits remaining",
            "exceeded your current quota",
            "billing",
            "payment required",
        )
    ):
        return ErrorType.QUOTA_EXHAUSTED
    if "model_not_found" in lower or "does not exist" in lower or ("404" in err_str and "model" in lower):
        return ErrorType.MODEL_NOT_FOUND
    if "429" in err_str or "rate limit" in lower or "too many requests" in lower or "quota" in lower:
        return ErrorType.RATE_LIMIT
    if "401" in err_str or "403" in err_str or "invalid_api_key" in lower or "incorrect api key" in lower or "authentication" in lower:
        return ErrorType.UNAUTHORIZED
    if "timeout" in lower or "timed out" in lower or "deadline" in lower:
        return ErrorType.TIMEOUT
    if "500" in err_str or "502" in err_str or "503" in err_str or "504" in err_str or "overloaded" in lower or "unavailable" in lower:
        return ErrorType.SERVER_ERROR
    return ErrorType.UNKNOWN


class OpenAIProvider(BaseAIProvider):
    """OpenAI GPT Provider"""

    def __init__(self, api_key: Optional[str] = None, model: Optional[str] = None):
        self._api_key = api_key or settings.OPENAI_API_KEY
        self._model = model or settings.OPENAI_MODEL
        self._client = None

    @property
    def provider_name(self) -> str:
        return "openai"

    @property
    def model_name(self) -> str:
        return self._model

    def _get_client(self):
        if self._client is None and self._api_key:
            try:
                from openai import AsyncOpenAI
                self._client = AsyncOpenAI(api_key=self._api_key, timeout=30.0, max_retries=0)
            except Exception as e:
                logger.warning("OpenAIProvider: Failed to initialize", error=str(e))
        return self._client

    async def generate(
        self,
        prompt: str,
        system_prompt: Optional[str] = None,
        temperature: float = 0.7,
        max_tokens: int = 8192,
    ) -> AIResponse:
        start = time.time()
        try:
            client = self._get_client()
            if client is None:
                return AIResponse(
                    content="", model=self._model, provider=self.provider_name,
                    success=False, error="OpenAI not configured"
                )

            messages = []
            if system_prompt:
                messages.append({"role": "system", "content": system_prompt})
            messages.append({"role": "user", "content": prompt})

            response = await client.chat.completions.create(
                model=self._model,
                messages=messages,
                temperature=temperature,
                max_tokens=max_tokens,
            )

            latency = (time.time() - start) * 1000
            content = response.choices[0].message.content or ""
            tokens_used = response.usage.total_tokens if response.usage else 0

            logger.info("OpenAI generation complete", tokens=tokens_used, latency_ms=latency)
            return AIResponse(
                content=content, model=self._model, provider=self.provider_name,
                tokens_used=tokens_used, latency_ms=latency, success=True,
                prompt_tokens=response.usage.prompt_tokens if response.usage else 0,
                completion_tokens=response.usage.completion_tokens if response.usage else 0,
            )
        except Exception as e:
            latency = (time.time() - start) * 1000
            err_str = str(e)
            error_type = _classify_provider_error(err_str)

            logger.error("OpenAI generation failed", error=err_str)
            return AIResponse(
                content="", model=self._model, provider=self.provider_name,
                latency_ms=latency, success=False, error=err_str, error_type=error_type
            )

    async def is_available(self) -> bool:
        return bool(self._api_key)


class ClaudeProvider(BaseAIProvider):
    """Anthropic Claude Provider"""

    def __init__(self, api_key: Optional[str] = None, model: Optional[str] = None):
        self._api_key = api_key or settings.ANTHROPIC_API_KEY
        self._model = model or settings.CLAUDE_MODEL
        self._client = None

    @property
    def provider_name(self) -> str:
        return "claude"

    @property
    def model_name(self) -> str:
        return self._model

    def _get_client(self):
        if self._client is None and self._api_key:
            try:
                import anthropic
                self._client = anthropic.AsyncAnthropic(api_key=self._api_key, timeout=30.0, max_retries=0)
            except Exception as e:
                logger.warning("ClaudeProvider: Failed to initialize", error=str(e))
        return self._client

    async def generate(
        self,
        prompt: str,
        system_prompt: Optional[str] = None,
        temperature: float = 0.7,
        max_tokens: int = 8192,
    ) -> AIResponse:
        start = time.time()
        try:
            client = self._get_client()
            if client is None:
                return AIResponse(
                    content="", model=self._model, provider=self.provider_name,
                    success=False, error="Claude not configured"
                )

            kwargs = {
                "model": self._model,
                "max_tokens": max_tokens,
                "temperature": temperature,
                "messages": [{"role": "user", "content": prompt}],
            }
            if system_prompt:
                kwargs["system"] = system_prompt

            response = await client.messages.create(**kwargs)

            latency = (time.time() - start) * 1000
            content = response.content[0].text if response.content else ""
            tokens_used = response.usage.input_tokens + response.usage.output_tokens

            logger.info("Claude generation complete", tokens=tokens_used, latency_ms=latency)
            return AIResponse(
                content=content, model=self._model, provider=self.provider_name,
                tokens_used=tokens_used, latency_ms=latency, success=True,
            )
        except Exception as e:
            latency = (time.time() - start) * 1000
            err_str = str(e)
            error_type = _classify_provider_error(err_str)

            logger.error("Claude generation failed", error=err_str)
            return AIResponse(
                content="", model=self._model, provider=self.provider_name,
                latency_ms=latency, success=False, error=err_str, error_type=error_type
            )

    async def is_available(self) -> bool:
        return bool(self._api_key)


class GroqProvider(BaseAIProvider):
    """Groq Fast Inference Provider"""

    def __init__(self, api_key: Optional[str] = None, model: Optional[str] = None):
        self._api_key = api_key or settings.GROQ_API_KEY
        self._model = model or settings.GROQ_MODEL
        self._client = None

    @property
    def provider_name(self) -> str:
        return "groq"

    @property
    def model_name(self) -> str:
        return self._model

    _PREFERRED_GROQ_MODELS = (
        "llama-3.3-70b-versatile",
        "openai/gpt-oss-120b",
        "llama-3.1-8b-instant",
        "qwen/qwen3-32b",
        "openai/gpt-oss-20b",
        "gemma2-9b-it",
    )

    def _get_client(self):
        if self._client is None and self._api_key:
            try:
                from groq import AsyncGroq
                self._client = AsyncGroq(api_key=self._api_key, timeout=30.0, max_retries=0)
            except Exception as e:
                logger.warning("GroqProvider: Failed to initialize", error=str(e))
        return self._client

    async def _resolve_fallback_model(self, client, failed_model: str) -> Optional[str]:
        try:
            model_list = await client.models.list(timeout=5.0)
            available = [
                m.id
                for m in (getattr(model_list, "data", None) or [])
                if getattr(m, "id", None)
                and m.id != failed_model
                and not any(
                    bad in m.id.lower()
                    for bad in ("whisper", "tts", "guard", "safeguard", "orpheus", "playai")
                )
            ]
            for preferred in self._PREFERRED_GROQ_MODELS:
                if preferred in available:
                    return preferred
            return available[0] if available else None
        except Exception as e:
            logger.warning("GroqProvider: Could not list available models", error=str(e))
            return None

    async def generate(
        self,
        prompt: str,
        system_prompt: Optional[str] = None,
        temperature: float = 0.7,
        max_tokens: int = 8192,
    ) -> AIResponse:
        start = time.time()
        try:
            client = self._get_client()
            if client is None:
                return AIResponse(
                    content="", model=self._model, provider=self.provider_name,
                    success=False, error="Groq not configured"
                )

            messages = []
            if system_prompt:
                messages.append({"role": "system", "content": system_prompt})
            messages.append({"role": "user", "content": prompt})

            capped_tokens = min(max_tokens, 8192)
            try:
                response = await client.chat.completions.create(
                    model=self._model,
                    messages=messages,
                    temperature=temperature,
                    max_tokens=capped_tokens,
                )
            except Exception as first_err:
                if _classify_provider_error(str(first_err)) == ErrorType.MODEL_NOT_FOUND:
                    fallback_model = await self._resolve_fallback_model(client, self._model)
                    if fallback_model:
                        logger.info("Groq switching model after 404", old=self._model, new=fallback_model)
                        self._model = fallback_model
                        response = await client.chat.completions.create(
                            model=self._model,
                            messages=messages,
                            temperature=temperature,
                            max_tokens=capped_tokens,
                        )
                    else:
                        raise
                else:
                    raise

            latency = (time.time() - start) * 1000
            content = response.choices[0].message.content or ""
            tokens_used = response.usage.total_tokens if response.usage else 0

            logger.info("Groq generation complete", model=self._model, tokens=tokens_used, latency_ms=latency)
            return AIResponse(
                content=content, model=self._model, provider=self.provider_name,
                tokens_used=tokens_used, latency_ms=latency, success=True,
            )
        except Exception as e:
            latency = (time.time() - start) * 1000
            err_str = str(e)
            error_type = _classify_provider_error(err_str)

            logger.error("Groq generation failed", error=err_str)
            return AIResponse(
                content="", model=self._model, provider=self.provider_name,
                latency_ms=latency, success=False, error=err_str, error_type=error_type
            )

    async def is_available(self) -> bool:
        return bool(self._api_key)


class TogetherProvider(BaseAIProvider):
    """Together AI Provider"""

    def __init__(self, api_key: Optional[str] = None, model: Optional[str] = None):
        self._api_key = api_key or settings.TOGETHER_API_KEY
        self._model = model or settings.TOGETHER_MODEL
        self._client = None

    @property
    def provider_name(self) -> str:
        return "together"

    @property
    def model_name(self) -> str:
        return self._model

    def _get_client(self):
        if self._client is None and self._api_key:
            try:
                import together
                self._client = together.AsyncTogether(api_key=self._api_key, timeout=30.0, max_retries=0)
            except Exception as e:
                logger.warning("TogetherProvider: Failed to initialize", error=str(e))
        return self._client

    async def generate(
        self,
        prompt: str,
        system_prompt: Optional[str] = None,
        temperature: float = 0.7,
        max_tokens: int = 8192,
    ) -> AIResponse:
        start = time.time()
        try:
            client = self._get_client()
            if client is None:
                return AIResponse(
                    content="", model=self._model, provider=self.provider_name,
                    success=False, error="Together AI not configured"
                )

            messages = []
            if system_prompt:
                messages.append({"role": "system", "content": system_prompt})
            messages.append({"role": "user", "content": prompt})

            response = await client.chat.completions.create(
                model=self._model,
                messages=messages,
                temperature=temperature,
                max_tokens=max_tokens,
            )

            latency = (time.time() - start) * 1000
            content = response.choices[0].message.content or ""
            tokens_used = response.usage.total_tokens if response.usage else 0

            logger.info("Together generation complete", tokens=tokens_used, latency_ms=latency)
            return AIResponse(
                content=content, model=self._model, provider=self.provider_name,
                tokens_used=tokens_used, latency_ms=latency, success=True,
            )
        except Exception as e:
            latency = (time.time() - start) * 1000
            err_str = str(e)
            error_type = _classify_provider_error(err_str)

            logger.error("Together generation failed", error=err_str)
            return AIResponse(
                content="", model=self._model, provider=self.provider_name,
                latency_ms=latency, success=False, error=err_str, error_type=error_type
            )

    async def is_available(self) -> bool:
        return bool(self._api_key)
