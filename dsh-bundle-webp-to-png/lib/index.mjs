/**
 * dsh-bundle-webp-to-png: Windows desktop-profile adaptation of
 * MrGnUm/dsh-image-webp-to-png (MIT).
 *
 * llama.cpp decodes images with stb_image, which cannot read WebP. DSH re-encodes
 * any request image that has an alpha channel and exceeds the route's byte cap to
 * WebP (`dsh-attachment-local` encodingLadder: `hasAlpha ? webp : jpeg`), so
 * llama.cpp rejects it with `400 Failed to load image or audio file`, and every
 * later request in the session fails the same way.
 *
 * This bundle wraps `attachments.readImageRequest` and re-encodes WebP results:
 * to PNG (same size, alpha kept) when that fits the route's per-image byte cap,
 * otherwise to JPEG on a white background (85, then 70, then 55). It is
 * fail-open: on any error the original result is returned unchanged.
 *
 * Changes from upstream:
 * - `sharp` is resolved from the DSH desktop install on Windows
 *   (`<resources>/app.asar/dsh/node_modules/sharp`), not a Linux global path.
 * - The output respects `target.maxImageBytes`; upstream always sent PNG, which
 *   can be ~10x the WebP size and exceed the route budget.
 */

import { createRequire } from "node:module";
import { join } from "node:path";

export const name = "image-webp-to-png";
export const inject = ["attachments"];

const MARKER = Symbol.for("dsh.imageWebpToPng.wrapped");
const MAX_CACHE = 128;
const JPEG_QUALITIES = [85, 70, 55];

let _sharp;
/** Resolve `sharp` from the DSH installation (it ships its own). */
export function getSharp() {
	if (_sharp) return _sharp;
	const roots = [];
	if (process.resourcesPath) roots.push(join(process.resourcesPath, "app.asar", "dsh", "node_modules"));
	if (process.env.LOCALAPPDATA)
		roots.push(join(process.env.LOCALAPPDATA, "Programs", "DeepSeek Harness", "resources", "app.asar", "dsh", "node_modules"));
	roots.push("/usr/lib/node_modules/@deepseek-ai/dsh/node_modules");
	for (const root of roots) {
		try {
			_sharp = createRequire(join(root, "sharp", "package.json"))("sharp");
			return _sharp;
		} catch {
			/* try the next root */
		}
	}
	try {
		_sharp = createRequire(import.meta.url)("sharp");
		return _sharp;
	} catch {
		throw new Error("dsh-bundle-webp-to-png: cannot resolve the sharp module from the DSH install");
	}
}

/**
 * Re-encode WebP bytes to a format llama.cpp can decode, within `maxBytes`.
 * @returns {{ data: Uint8Array, mediaType: string }}
 */
export async function transcode(bytes, maxBytes) {
	const sharp = getSharp();
	const png = await sharp(bytes, { limitInputPixels: false }).png({ compressionLevel: 9 }).toBuffer();
	if (!maxBytes || png.byteLength <= maxBytes) return { data: new Uint8Array(png), mediaType: "image/png" };
	let smallest;
	for (const quality of JPEG_QUALITIES) {
		const jpeg = await sharp(bytes, { limitInputPixels: false })
			.flatten({ background: "#ffffff" })
			.jpeg({ quality })
			.toBuffer();
		smallest = jpeg;
		if (jpeg.byteLength <= maxBytes) break;
	}
	return { data: new Uint8Array(smallest), mediaType: "image/jpeg" };
}

const cache = new Map(); // variantId -> { data, mediaType } (bounded)

/**
 * Wrap `attachments.readImageRequest` so WebP request images come back as PNG/JPEG.
 * Idempotent. Returns true when the wrapper is in place.
 */
export function wrap(attachments, log) {
	if (!attachments || typeof attachments.readImageRequest !== "function") return false;
	if (attachments[MARKER]) return true;
	const original = attachments.readImageRequest.bind(attachments);
	const wrapped = async (ref, target, signal) => {
		const version = await original(ref, target, signal);
		if (!version || version.mediaType !== "image/webp" || !version.data || version.data.byteLength === 0) return version;
		const key = String(version.variantId ?? ref?.attachmentId ?? "");
		let out = cache.get(key);
		if (!out) {
			try {
				out = await transcode(version.data, target?.maxImageBytes);
			} catch (error) {
				log?.warn?.(`dsh-bundle-webp-to-png: re-encode failed, keeping WebP: ${error?.message}`);
				return version;
			}
			cache.set(key, out);
			if (cache.size > MAX_CACHE) cache.delete(cache.keys().next().value);
		}
		return {
			...version,
			data: out.data,
			mediaType: out.mediaType,
			bytes: out.data.byteLength,
			hasAlpha: out.mediaType === "image/png" ? version.hasAlpha : false,
		};
	};
	try {
		attachments.readImageRequest = wrapped;
		attachments[MARKER] = true;
		log?.info?.("dsh-bundle-webp-to-png: wrapped attachments.readImageRequest (WebP -> PNG/JPEG)");
		return true;
	} catch (error) {
		log?.warn?.(`dsh-bundle-webp-to-png: could not wrap the attachments seam: ${error?.message}`);
		return false;
	}
}

/** Bundle entry: install the wrapper (fail-open). */
export function apply(ctx, config) {
	if (config && config.enabled === false) return;
	let log;
	try {
		log = typeof ctx?.logger === "function" ? ctx.logger("image-webp-to-png") : ctx?.logger;
	} catch {
		/* fall back to console */
	}
	log ??= console;
	const resolve = () => {
		try {
			if (ctx && typeof ctx.attachments === "object" && ctx.attachments !== null) return ctx.attachments;
		} catch {
			/* fall back to ctx.get */
		}
		try {
			if (ctx && typeof ctx.get === "function") return ctx.get("attachments");
		} catch {
			/* service not ready yet */
		}
		return undefined;
	};
	try {
		if (!wrap(resolve(), log)) {
			// Retry on the first LLM stream: the adapter needs the service, so it is up by then.
			ctx?.on?.("llm/stream", (_options, next) => {
				try {
					wrap(resolve(), log);
				} catch {
					/* fail-open */
				}
				return next();
			});
		}
	} catch (error) {
		log?.warn?.(`dsh-bundle-webp-to-png: ${error?.message}`);
	}
}
