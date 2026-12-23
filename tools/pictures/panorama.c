/*
 * A real sky to look into: a layer of cumulus clouds between two heights, seen from the ground,
 * 200 degrees wide. Every ray walks through a cloud of noise and asks how much light gets there.
 *
 *   gcc -O3 -march=native -ffast-math -fopenmp panorama.c -o raw/panorama -lm
 *   raw/panorama 1980 432 42 .42 .75 .0050 > raw/sky.raw
 *
 * Width, height, seed, how much of the sky has clouds, how many clouds, how thick they are.
 * Five floats a pixel: light of a high sun, light of the open sky, light of a low sun (all three
 * already times cover), cover, distance.
 */
#include <math.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define BIG 128
#define SMALL 48
static float *big, *small;
static uint32_t SEED = 1;

static inline uint32_t mixbits(uint32_t h) { h ^= h >> 15; h *= 2246822519u; h ^= h >> 13; h *= 3266489917u; return h ^ (h >> 16); }
static inline float rnd(int x, int y, int z, uint32_t s) { return (mixbits(x * 374761393u + y * 668265263u + z * 2147483647u + s * 1274126177u) & 0xffffff) / 16777215.f; }
static inline int wrap(int a, int n) { a %= n; return a < 0 ? a + n : a; }
static inline float clamp(float v, float a, float b) { return v < a ? a : v > b ? b : v; }
static inline float mix(float a, float b, float t) { return a + (b - a) * t; }
static inline float smooth(float a, float b, float v) { float t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
static inline float remap(float v, float a, float b, float c, float d) { return c + (v - a) / (b - a) * (d - c); }

/* noise that repeats after n cells */
static float perlin(float x, float y, float z, int n, uint32_t s) {
  int X = floorf(x), Y = floorf(y), Z = floorf(z); float a = x - X, b = y - Y, c = z - Z, r[8]; int k = 0;
  for (int i = 0; i < 2; i++) for (int j = 0; j < 2; j++) for (int l = 0; l < 2; l++) {
    int p = wrap(X + i, n), q = wrap(Y + j, n), t = wrap(Z + l, n);
    float u = rnd(p, q, t, s) * 2 - 1, v = rnd(p, q, t, s + 1) * 2 - 1, w = rnd(p, q, t, s + 2) * 2 - 1;
    r[k++] = u * (a - i) + v * (b - j) + w * (c - l);
  }
  a = a * a * a * (a * (a * 6 - 15) + 10); b = b * b * b * (b * (b * 6 - 15) + 10); c = c * c * c * (c * (c * 6 - 15) + 10);
  float x0 = mix(mix(r[0], r[1], c), mix(r[2], r[3], c), b), x1 = mix(mix(r[4], r[5], c), mix(r[6], r[7], c), b);
  return mix(x0, x1, a);
}
static float worley(float x, float y, float z, int n, uint32_t s) {
  int X = floorf(x), Y = floorf(y), Z = floorf(z); float m = 9;
  for (int i = -1; i < 2; i++) for (int j = -1; j < 2; j++) for (int k = -1; k < 2; k++) {
    int p = wrap(X + i, n), q = wrap(Y + j, n), t = wrap(Z + k, n);
    float dx = X + i + rnd(p, q, t, s) - x, dy = Y + j + rnd(p, q, t, s + 7) - y, dz = Z + k + rnd(p, q, t, s + 13) - z, d = dx * dx + dy * dy + dz * dz;
    if (d < m) m = d;
  }
  return clamp(1 - sqrtf(m), 0, 1);
}
static float wfbm(float x, float y, float z, int n, uint32_t s) { return .625f * worley(x * n, y * n, z * n, n, s) + .25f * worley(x * n * 2, y * n * 2, z * n * 2, n * 2, s + 31) + .125f * worley(x * n * 4, y * n * 4, z * n * 4, n * 4, s + 67); }

static void bake(void) {
  big = malloc(sizeof(float) * BIG * BIG * BIG); small = malloc(sizeof(float) * SMALL * SMALL * SMALL);
  #pragma omp parallel for schedule(dynamic, 1)
  for (int k = 0; k < BIG; k++) for (int j = 0; j < BIG; j++) for (int i = 0; i < BIG; i++) {
    float x = (i + .5f) / BIG, y = (j + .5f) / BIG, z = (k + .5f) / BIG, p = 0, a = 1, t = 0;
    for (int o = 0, n = 4; o < 5; o++, n *= 2) { p += a * perlin(x * n, y * n, z * n, n, SEED + o * 97); t += a; a *= .55f; }
    p = clamp(p / t * 1.7f + .5f, 0, 1);
    float w = wfbm(x, y, z, 4, SEED + 500);
    big[(k * BIG + j) * BIG + i] = clamp(remap(p, w - 1, 1, 0, 1), 0, 1);
  }
  #pragma omp parallel for schedule(dynamic, 1)
  for (int k = 0; k < SMALL; k++) for (int j = 0; j < SMALL; j++) for (int i = 0; i < SMALL; i++)
    small[(k * SMALL + j) * SMALL + i] = wfbm((i + .5f) / SMALL, (j + .5f) / SMALL, (k + .5f) / SMALL, 4, SEED + 900);
}
static inline float look(const float *t, int n, float x, float y, float z) {
  x = (x - floorf(x)) * n; y = (y - floorf(y)) * n; z = (z - floorf(z)) * n;
  int X = x, Y = y, Z = z; float a = x - X, b = y - Y, c = z - Z; X %= n; Y %= n; Z %= n;
  int X1 = X + 1 == n ? 0 : X + 1, Y1 = Y + 1 == n ? 0 : Y + 1, Z1 = Z + 1 == n ? 0 : Z + 1;
  const float *p = t + (Z * n + Y) * n, *q = t + (Z * n + Y1) * n, *r = t + (Z1 * n + Y) * n, *s = t + (Z1 * n + Y1) * n;
  return mix(mix(mix(p[X], p[X1], a), mix(q[X], q[X1], a), b), mix(mix(r[X], r[X1], a), mix(s[X], s[X1], a), b), c);
}

/* metres */
static float BASE = 950, TOP = 2250, COVER = .50f, PLACE = .62f, THICK = .0060f;
static float density(float x, float y, float z, int fine) {
  float h = (y - BASE) / (TOP - BASE);
  if (h <= 0 || h >= 1) return 0;
  float far = 1.f / 7800;                                         /* one turn of the big noise */
  float place = look(big, BIG, x * far * PLACE + .37f, .21f, z * far * PLACE + .11f), tall = look(big, BIG, x * far * PLACE * 1.3f + .1f, .63f, z * far * PLACE * 1.3f + .8f);
  float cover = clamp(remap(place, 1 - COVER, 1 - COVER + .42f, 0, 1), 0, 1);
  if (cover <= 0) return 0;
  float peak = mix(.28f, 1.f, smooth(.25f, .75f, tall));          /* some clouds stay flat, some tower */
  float shape = smooth(0, .07f, h) * smooth(peak, peak * .45f, h);
  float n = look(big, BIG, x * far * 1.9f, y * far * 2.3f, z * far * 1.9f) * shape;
  float d = remap(n, 1 - cover * .86f, 1, 0, 1) * cover;
  if (d <= 0) return 0;
  if (fine) {
    float e = look(small, SMALL, x / 780, y / 780, z / 780), e2 = look(small, SMALL, x / 210, y / 210, z / 210);
    e = e * .68f + e2 * .32f;
    e = mix(1 - e, e, clamp(h * 4, 0, 1));                        /* wispy below, billowy above */
    d = remap(d, (1 - e) * .36f, 1, 0, 1);
  }
  return d <= 0 ? 0 : clamp(d * 3.2f, 0, 1);
}

static float towards(float x, float y, float z, const float *d, float reach) {
  float od = 0, at = 0, step = reach / 28;
  for (int i = 0; i < 7; i++) { float s = step * (i + 1); at += s * .5f; od += density(x + d[0] * at, y + d[1] * at, z + d[2] * at, i < 3) * s; at += s * .5f; }
  return od;
}
/* light that went round many corners fades more slowly than light that came straight */
static inline float arrive(float od, float k) { return .62f * expf(-od * k) + .26f * expf(-od * k * .32f) + .12f * expf(-od * k * .09f); }

int main(int argc, char **argv) {
  int W = argc > 1 ? atoi(argv[1]) : 1980, H = argc > 2 ? atoi(argv[2]) : 432; SEED = argc > 3 ? atoi(argv[3]) : 7; if (argc > 4) COVER = atof(argv[4]); if (argc > 5) PLACE = atof(argv[5]); if (argc > 6) THICK = atof(argv[6]);
  const float F = 1072, HIGH = 900;                                /* units of the game: lens, and height of the picture */
  bake();
  float *out = calloc(W * H * 5, sizeof(float));
  float high[3] = { -.60f, .66f, -.45f }, low[3] = { -.94f, .10f, .30f };
  for (int i = 0; i < 2; i++) { float *d = i ? low : high, l = sqrtf(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]); for (int k = 0; k < 3; k++) d[k] /= l; }
  const float unit = HIGH / H;
  #pragma omp parallel for schedule(dynamic, 2)
  for (int j = 0; j < H; j++) for (int i = 0; i < W; i++) {
    float up = (H - j - .5f) * unit / F, az = (i + .5f - W * .5f) * unit / F;
    float dir[3] = { sinf(az), up, cosf(az) }, l = sqrtf(1 + up * up); dir[0] /= l; dir[1] /= l; dir[2] /= l;
    float *o = out + (j * W + i) * 5;
    float a = BASE / dir[1], b = TOP / dir[1]; if (a > 42000) continue; if (b > 48000) b = 48000;
    int steps = clamp((b - a) / 34, 90, 420); float ds = (b - a) / steps, t = a + ds * rnd(i, j, 5, 77), T = 1, s1 = 0, s2 = 0, sky = 0, dist = 0;
    /* the light comes from the left of wherever one looks, so the picture can repeat */
    float d1[3] = { cosf(az) * high[0] + sinf(az) * high[2], high[1], -sinf(az) * high[0] + cosf(az) * high[2] }, d2[3] = { cosf(az) * low[0] + sinf(az) * low[2], low[1], -sinf(az) * low[0] + cosf(az) * low[2] };
    for (int k = 0; k < steps && T > .012f; k++, t += ds) {
      float x = dir[0] * t, y = dir[1] * t, z = dir[2] * t, d = density(x, y, z, 1);
      if (d <= 0) continue;
      float h = (y - BASE) / (TOP - BASE), e = expf(-d * ds * THICK), w = T * (1 - e);
      float powder = mix(1.f, 1 - expf(-d * 4.5f), .30f);
      s1 += w * arrive(towards(x, y, z, d1, 1300), .0040f) * powder;
      s2 += w * arrive(towards(x, y, z, d2, 1500), .0034f) * powder;
      const float zen[3] = { 0, 1, 0 };
      sky += w * (.28f + .72f * arrive(towards(x, y, z, zen, 900), .0032f)) * mix(.62f, 1.f, h);
      dist += w * t; T *= e;
    }
    float cover = 1 - T;
    /* thin ice clouds far above */
    float hi = 8200 / dir[1], fade = smooth(70000, 24000, hi), x = dir[0] * hi, z = dir[2] * hi;
    float q = x * .82f + z * .57f, r = -x * .57f + z * .82f;
    float veil = look(big, BIG, q / 90000 + .3f, .4f, r / 52000 + .2f), hair = look(big, BIG, q / 60000 + .1f, .7f, r / 21000 + .6f);
    float c = smooth(.42f, .92f, veil) * (.35f + .65f * smooth(.25f, .85f, hair)) * .34f * fade * T;
    s1 += c * .96f; s2 += c * .95f; sky += c; dist += c * hi; cover += c;
    o[0] = s1; o[1] = sky; o[2] = s2; o[3] = cover; o[4] = cover > .001f ? dist / cover : 48000;
  }
  fwrite(out, sizeof(float), (size_t)W * H * 5, stdout);
  return 0;
}
