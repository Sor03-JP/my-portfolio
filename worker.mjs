const worker = {
  async fetch(request, env) {
    const range = request.headers.get("Range");
    const match = /^bytes=(\d*)-(\d*)$/.exec(range ?? "");
    if (request.method !== "GET" || !match || (!match[1] && !match[2])) {
      return env.ASSETS.fetch(request);
    }

    // Safariでの動画再生に必要なバイト範囲リクエストを処理する。
    const headers = new Headers(request.headers);
    headers.delete("Range");
    const response = await env.ASSETS.fetch(new Request(request, { headers }));
    if (response.status !== 200) return response;

    const ifRange = request.headers.get("If-Range");
    if (ifRange && ifRange !== response.headers.get("ETag")) return response;

    const body = await response.arrayBuffer();
    const size = body.byteLength;
    const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
    const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
    const responseHeaders = new Headers(response.headers);
    responseHeaders.set("Accept-Ranges", "bytes");
    if (start > end || start >= size) {
      responseHeaders.set("Content-Range", `bytes */${size}`);
      responseHeaders.set("Content-Length", "0");
      return new Response(null, { status: 416, headers: responseHeaders });
    }

    responseHeaders.set("Content-Range", `bytes ${start}-${end}/${size}`);
    responseHeaders.set("Content-Length", String(end - start + 1));
    responseHeaders.delete("Content-Encoding");
    return new Response(body.slice(start, end + 1), { status: 206, headers: responseHeaders });
  },
};

export default worker;
