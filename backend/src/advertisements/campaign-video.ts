import { BadRequestException, ServiceUnavailableException } from '@nestjs/common';
import { execFile } from 'child_process';
import { randomUUID } from 'crypto';
import { unlink } from 'fs/promises';
import { join } from 'path';
import { promisify } from 'util';

const bundledFFmpeg: string | null = require('ffmpeg-static');
const run = promisify(execFile);
let encoding = false;

// Both renditions share a unique key, so a campaign can be cached across visits.
export async function optimizeCampaignVideo(input: string, directory: string, mobileOnly = false) {
  const name = 'campaign-' + randomUUID();
  const urls = { video: '/uploads/' + name + '-desktop.mp4', mobileVideo: '/uploads/' + name + '-mobile.mp4' };
  const outputs: string[] = [];
  try {
    if (encoding) throw new ServiceUnavailableException('Another video is processing. Try again shortly.');
    encoding = true;
    try {
      for (const [device, size, rate] of [['desktop', 1920, 6000], ['mobile', 1080, 3000]] as const) {
        if (mobileOnly && device === 'desktop') continue;
        const output = join(directory, name + '-' + device + '.mp4');
        outputs.push(output);
        await run(process.env.FFMPEG_PATH || bundledFFmpeg || 'ffmpeg', ['-nostdin', '-hide_banner', '-loglevel', 'error', '-protocol_whitelist', 'file',
          '-format_whitelist', 'mov,matroska,webm', '-threads', '1', '-i', input, '-map', '0:V:0',
          '-t', '30', '-an', '-sn', '-dn', '-map_metadata', '-1', '-map_chapters', '-1',
          '-filter_threads', '1', '-vf', `scale=w='min(${size},iw)':h='min(${size},ih)':force_original_aspect_ratio=decrease:force_divisible_by=2:flags=lanczos,setsar=1`,
          '-c:v', 'libx264', '-threads', '1', '-fpsmax', '30', '-preset', 'veryfast', '-crf', '19', '-maxrate', rate + 'k',
          '-bufsize', (rate * 2) + 'k', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', output],
          { timeout: 120000, killSignal: 'SIGKILL' });
      }
      return mobileOnly ? { mobileVideo: urls.mobileVideo } : urls;
    } catch (error) {
      await Promise.all(outputs.map(path => unlink(path).catch(() => undefined)));
      if (error.code === 'ENOENT') throw new ServiceUnavailableException('Video optimization requires FFmpeg on the API host.');
      throw new BadRequestException('Could not optimize this clip. Choose an MP4, MOV or WebM video.');
    } finally { encoding = false; }
  } finally { await unlink(input).catch(() => undefined); }
}
