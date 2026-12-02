// Entry for make.fun's boost-x-daily-20261202-0600 bounty (program/v1, Node 22, standard library only).
//
// All this program has to do is copy POSTS.json from the repository root to /output/POSTS.json and exit 0,
// twice, writing the same bytes both times. Nothing it writes is scored: the house reads POSTS.json from the
// repository and the posts themselves stay what is graded.
//
// Outside the grader's container the two directories can stand somewhere else:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const sourceDir = process.env.MAKEFUN_BOT_DIR ?? here;
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outputDir, { recursive: true });
copyFileSync(join(sourceDir, 'POSTS.json'), join(outputDir, 'POSTS.json'));
