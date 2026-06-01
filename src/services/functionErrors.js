export async function getFunctionErrorMessage(error, fallback = 'Edge Function request failed.') {
  const response = error?.context;
  if (response && typeof response.clone === 'function') {
    const message = await readErrorResponse(response);
    if (message) {
      return message;
    }
  }

  return error?.message || fallback;
}

async function readErrorResponse(response) {
  const text = await response.clone().text();
  if (!text) {
    return null;
  }

  try {
    const body = JSON.parse(text);
    return body.error || body.message || text;
  } catch {
    return text;
  }
}
