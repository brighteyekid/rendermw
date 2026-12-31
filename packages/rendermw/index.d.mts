import type { RequestHandler } from 'express';
import type { RenderOptions } from './dist/index.js';

export default function rendermw(options: RenderOptions): RequestHandler;
export * from './dist/index.js';
