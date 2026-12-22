export const telegramFormatError = "Вкажіть ім’я користувача Telegram у форматі @username або https://t.me/username.";

export function normalizeTelegramUsername(value: string) {
  const input = value.trim();
  const link = /^(?:https?:\/\/)?t\.me\/([a-z0-9_]+)\/?$/i.exec(input);
  const username = link ? link[1] : input.replace(/^@/, "");
  return /^[a-z][a-z0-9_]{3,30}[a-z0-9]$/i.test(username) ? username : null;
}

export function telegramProfileUrl(value?: string | null) {
  const handle = value && normalizeTelegramUsername(value);
  return handle ? `https://t.me/${handle}` : null;
}
