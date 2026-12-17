export async function readJson<T = unknown>(response: Response): Promise<T> {
  const data: unknown = await response.json().catch(() => {
    throw Error('İşlem tamamlanamadı. Lütfen tekrar deneyin.');
  });

  if (!response.ok) {
    const payload =
      data && typeof data === 'object' && !Array.isArray(data)
        ? (data as Record<string, unknown>)
        : {};
    const reference =
      typeof payload.reference === 'string' &&
      /^PRERR-[A-F0-9]{12}$/.test(payload.reference)
        ? ' (Hata kodu: ' + payload.reference + ')'
        : '';
    const message =
      typeof payload.error === 'string'
        ? payload.error
        : 'İşlem tamamlanamadı. Lütfen tekrar deneyin.';
    throw Error(message + reference);
  }

  return data as T;
}
