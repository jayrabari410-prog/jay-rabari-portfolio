/**
 * The C program shown on the page, and the same algorithm in TypeScript so its
 * output can update live. Both use the same row width, step and rounding.
 */

export const BALANCED_SHIFT = 120;
const STEP = 15;
const HALF = 14;

export const programSource = (shift: number) => `#include <stdio.h>
#include <math.h>

#define SHIFT ${shift}  /* degrees between phases */

int main(void)
{
  double rad = acos(-1.0) / 180;

  for (int deg = 0; deg <= 360; deg += ${STEP}) {
    char row[] = "${" ".repeat(HALF)}|${" ".repeat(HALF)}";
    double sum = 0;

    for (int k = 0; k < 3; k++) {
      double v = sin((deg - k * SHIFT) * rad);
      row[${HALF} + (int)lround(${HALF} * v)] = "RYB"[k];
      sum += v;
    }
    printf("%3d %s %.2f\\n", deg, row, fabs(sum));
  }
  return 0;
}
`;

/** C's lround: halves round away from zero. */
const lround = (x: number) => Math.sign(x) * Math.round(Math.abs(x));

export interface OutputRow {
  deg: string;
  cells: string;
  sum: string;
}

export function runProgram(shift: number): OutputRow[] {
  const rad = Math.acos(-1) / 180;
  const rows: OutputRow[] = [];

  for (let deg = 0; deg <= 360; deg += STEP) {
    const row = [...(" ".repeat(HALF) + "|" + " ".repeat(HALF))];
    let sum = 0;

    for (let k = 0; k < 3; k++) {
      const v = Math.sin((deg - k * shift) * rad);
      row[HALF + lround(HALF * v)] = "RYB"[k];
      sum += v;
    }
    rows.push({
      deg: String(deg).padStart(3),
      cells: row.join(""),
      sum: Math.abs(sum).toFixed(2),
    });
  }
  return rows;
}
