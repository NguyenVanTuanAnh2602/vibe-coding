import { z } from 'zod';

const clientEnvSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.string().url().default('http://localhost:3000'),
  // A path such as /api/v1 means the API is served from the same address as the web app
  NEXT_PUBLIC_API_URL: z
    .union([z.string().url(), z.string().regex(/^\/[^/]/)])
    .default('http://localhost:4000/api/v1'),
  NEXT_PUBLIC_STUDIO_NAME: z.string().min(1).default('Hồng Ân Media'),
  NEXT_PUBLIC_STUDIO_HOTLINE: z.string().min(1).default('0901 234 567'),
  NEXT_PUBLIC_YOUTUBE_CHANNEL_URL: z
    .string()
    .url()
    .default('https://www.youtube.com/@honganmedia9467/videos'),
  NEXT_PUBLIC_YOUTUBE_CHANNEL_ID: z.string().min(1).default('UCdHb5uVWrFHNNcym4FR71eg'),
  NEXT_PUBLIC_YOUTUBE_TRAILER_VIDEO_ID: z.string().optional().default(''),
});

const parsed = clientEnvSchema.safeParse({
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
  NEXT_PUBLIC_STUDIO_NAME: process.env.NEXT_PUBLIC_STUDIO_NAME,
  NEXT_PUBLIC_STUDIO_HOTLINE: process.env.NEXT_PUBLIC_STUDIO_HOTLINE,
  NEXT_PUBLIC_YOUTUBE_CHANNEL_URL: process.env.NEXT_PUBLIC_YOUTUBE_CHANNEL_URL,
  NEXT_PUBLIC_YOUTUBE_CHANNEL_ID: process.env.NEXT_PUBLIC_YOUTUBE_CHANNEL_ID,
  NEXT_PUBLIC_YOUTUBE_TRAILER_VIDEO_ID: process.env.NEXT_PUBLIC_YOUTUBE_TRAILER_VIDEO_ID,
});

if (!parsed.success) {
  throw new Error(
    `Invalid NEXT_PUBLIC environment variables: ${parsed.error.issues
      .map((i) => `${i.path.join('.')}: ${i.message}`)
      .join(', ')}`,
  );
}

export const webEnv = parsed.data;
