---
title: Performance
description: Measured cost for real users and for bots, and how to repeat the benchmarks.
---

A request from a person costs one scan of the User-Agent and a call to `next()`. Escaping and rendering only run for bots.

## Results

| Step                                    | Median time |
| --------------------------------------- | ----------- |
| Full pass-through for a real user       | 0.36 µs     |
| Detecting Googlebot                     | 0.13 µs     |
| Reading a cached page                   | 0.15 µs     |
| Matching a route with one parameter     | 0.50 µs     |
| Building a full page, including JSON-LD | 9.5 µs      |

Measured with Node.js 22 on Linux, on an Intel Core i5-1240P. Your own database query will usually take far longer than all of these together.

## Under load

An Express server with 100 connections, 10 seconds per case, on the same machine:

| Case                     | Requests per second | Average latency | 99th percentile |
| ------------------------ | ------------------- | --------------- | --------------- |
| Express without rendermw | 8,250               | 11.7 ms         | 26 ms           |
| Real user                | 8,130               | 11.9 ms         | 26 ms           |
| Bot, not cached          | 6,120               | 15.9 ms         | 31 ms           |
| Bot, cached              | 7,740               | 12.5 ms         | 22 ms           |

The load generator ran on the same machine, so compare the rows with each other rather than reading them as absolute limits.

## Run the benchmarks

```bash
git clone https://github.com/brighteyekid/rendermw
cd rendermw
pnpm install
pnpm build
pnpm bench
pnpm --filter bench http
```

`pnpm bench` fails if the pass-through for a real user reaches 1 µs.
