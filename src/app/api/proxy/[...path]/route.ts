import { NextRequest, NextResponse } from "next/server";
import { env } from "@/config/env";

/**
 * The browser's IP as seen by the reverse proxy in front of this Next server.
 *
 * Each proxy appends the address it received the request from, so with TRUSTED_PROXY_HOPS
 * proxies in front (default 1: nginx / a load balancer) the client is that many entries from
 * the right of X-Forwarded-For; anything further left was written by the caller and can be
 * forged. With 0 (Next exposed directly) no header is trusted and no address is forwarded.
 */
function clientIp(request: NextRequest): string | null {
  const hops = env.TRUSTED_PROXY_HOPS;
  if (hops <= 0) return null;
  const chain = (request.headers.get("x-forwarded-for") || "")
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  const candidate = chain.length >= hops ? chain[chain.length - hops] : request.headers.get("x-real-ip");
  return candidate && /^[0-9a-fA-F:.]{2,45}$/.test(candidate) ? candidate : null;
}

/**
 * Enterprise BFF Proxy Route Handler
 * Proxies requests to internal NestJS backend while injecting service correlation IDs
 * and internal service secrets.
 */
async function handler(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path } = await params;
  const subpath = path.join("/");
  const baseUrl = env.BACKEND_API_URL.replace(/\/+$/, "");
  let cleanSubpath = subpath.replace(/^\/+/, "");

  // If backend API URL does not include /v1 and the subpath does not start with v1,
  // ensure /v1 prefix is forwarded since all backend controllers are mounted under /v1
  if (!baseUrl.endsWith("/v1") && !cleanSubpath.startsWith("v1/")) {
    cleanSubpath = `v1/${cleanSubpath}`;
  }

  const targetUrl = new URL(`${baseUrl}/${cleanSubpath}`);

  // Forward query string
  request.nextUrl.searchParams.forEach((value, key) => {
    targetUrl.searchParams.set(key, value);
  });

  const headers = new Headers(request.headers);
  // Forward exactly one client address. The browser's own X-Forwarded-For is never trusted:
  // only the entry the proxy in front of this server appended (see clientIp) is passed on.
  headers.delete("x-forwarded-for");
  headers.delete("forwarded");
  headers.delete("x-real-ip");
  const ip = clientIp(request);
  if (ip) {
    headers.set("x-forwarded-for", ip);
    headers.set("x-real-ip", ip);
  }
  headers.set("x-forwarded-host", request.headers.get("host") || "localhost");
  headers.delete("host");
  // Remove incoming accept-encoding so Node fetch manages decoding cleanly without
  // leaking compressed (zstd/br/gzip) binary payloads through NextResponse
  headers.delete("accept-encoding");
  if (["GET", "HEAD"].includes(request.method)) {
    headers.delete("content-length");
  }

  // Enterprise Token Ingestion:
  // If no explicit Authorization header was provided in the request,
  // extract the authenticated token from the secure session cookie.
  const cookieToken = request.cookies.get("bruvi_admin_token")?.value;
  if (!headers.get("authorization") && cookieToken && cookieToken.trim().length > 0) {
    headers.set("authorization", `Bearer ${cookieToken.trim()}`);
  }

  try {
    const backendResponse = await fetch(targetUrl.toString(), {
      method: request.method,
      headers,
      body: ["GET", "HEAD"].includes(request.method) ? undefined : await request.blob(),
      redirect: "manual",
      cache: "no-store",
      // A closed tab or navigation aborts the upstream request too (ends live streams)
      signal: request.signal,
    });

    const responseHeaders = new Headers(backendResponse.headers);

    // Strip hop-by-hop & compression headers decoded by Node runtime
    responseHeaders.delete("content-encoding");
    responseHeaders.delete("content-length");
    responseHeaders.delete("transfer-encoding");
    responseHeaders.delete("connection");
    // Strip upstream CSP so it doesn't conflict with Next.js edge middleware CSP
    responseHeaders.delete("content-security-policy");

    // Live event streams (SSE) pass through untouched: no-transform stops any compression
    // layer from buffering them, and X-Accel-Buffering keeps nginx from holding events back.
    const isEventStream = (backendResponse.headers.get("content-type") || "").includes("text/event-stream");
    if (isEventStream) {
      responseHeaders.set("Cache-Control", "no-cache, no-transform");
      responseHeaders.set("X-Accel-Buffering", "no");
      return new NextResponse(backendResponse.body, {
        status: backendResponse.status,
        headers: responseHeaders,
      });
    }

    // Prevent aggressive downstream and client-side caching
    responseHeaders.set("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0");
    responseHeaders.set("Pragma", "no-cache");
    responseHeaders.set("Expires", "0");

    return new NextResponse(backendResponse.body, {
      status: backendResponse.status,
      statusText: backendResponse.statusText,
      headers: responseHeaders,
    });
  } catch (error) {
    // The browser went away (closed tab, navigation): nothing to answer
    if (request.signal.aborted) {
      return new NextResponse(null, { status: 499 });
    }
    console.error("BFF Proxy Gateway Error:", error);
    return NextResponse.json(
      {
        success: false,
        statusCode: 502,
        message: "Internal Backend Service Unreachable",
        error: "BadGateway",
        path: subpath,
        timestamp: new Date().toISOString(),
      },
      { status: 502 }
    );
  }
}

export { handler as GET, handler as POST, handler as PUT, handler as PATCH, handler as DELETE };

