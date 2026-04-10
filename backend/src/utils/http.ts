export class HttpError extends Error {
  constructor(
    message: string,
    public readonly status?: number
  ) {
    super(message);
    this.name = "HttpError";
  }
}

export async function fetchJson<T>(
  url: string,
  options?: RequestInit,
  timeoutMs = 15_000
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal
    });

    if (!response.ok) {
      const body = await response.text();
      throw new HttpError(
        `Request failed with status ${response.status} for ${url}. Body: ${body.slice(0, 200)}`,
        response.status
      );
    }

    return (await response.json()) as T;
  } catch (error) {
    if (error instanceof HttpError) {
      throw error;
    }

    if (error instanceof Error && error.name === "AbortError") {
      throw new HttpError(`Request timeout after ${timeoutMs}ms for ${url}`);
    }

    throw new HttpError(`Request failed for ${url}: ${(error as Error).message}`);
  } finally {
    clearTimeout(timer);
  }
}
