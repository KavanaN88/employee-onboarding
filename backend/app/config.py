from pydantic_settings import BaseSettings, SettingsConfigDict
class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")
    database_url: str = "postgresql://postgres:postgres@localhost:5432/readiness"
    secret_key: str = "dev-only-change-me"
    token_minutes: int = 480
    cors_origins: str = "http://localhost:5173"
    gemini_api_key: str = ""
settings = Settings()
