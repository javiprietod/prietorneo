# La Faisanera Golf: course data

Research date: 2026-12-13. Every figure comes from the club's official site (lafaisaneragolf.es) or from the Real Federación Española de Golf (RFEG) rating tables that the club hosts. Nothing here is estimated.

> **Location correction:** the course is in **Palazuelos de Eresma (Segovia)**, not in Prádena.

## 1. Course summary

| Item | Value | Source | Confidence |
|---|---|---|---|
| Holes | 18 (a true 18-hole layout, **not** a 9-hole course played twice) | RFEG tables ("HOMBRES/MUJERES - 18 HOYOS"); per-hole routing PDF with 18 distinct holes | High |
| Total par | **71** (out 35, in 36) | RFEG tables (PAR: 71 for every tee); sum of the per-hole pars on the club site | High |
| Architect | José María Olazábal | Club site, "El Campo" page | High |
| RFEG course code | 7772-1, ratings valid from 13/10/2026 | RFEG tables | High |

Note: the HTML `<title>` of the club's "El Campo" page says "18 Hoyos Par 72". That conflicts with the per-hole data and with the RFEG ratings, which both give 71. Use **71**.

## 2. Hole by hole (par, stroke index, metres)

| Hole | Par | HCP (stroke index) | Yellow (m) | Red (m) |
|---:|---:|---:|---:|---:|
| 1 | 5 | 8 | 492 | 423 |
| 2 | 3 | 18 | 126 | 97 |
| 3 | 4 | 4 | 363 | 312 |
| 4 | 3 | 14 | 149 | 101 |
| 5 | 4 | 2 | 388 | 342 |
| 6 | 5 | 10 | 470 | 425 |
| 7 | 3 | 12 | 179 | 145 |
| 8 | 4 | 6 | 363 | 316 |
| 9 | 4 | 16 | 268 | 227 |
| **OUT** | **35** | | **2,798** | **2,388** |
| 10 | 3 | 13 | 160 | 115 |
| 11 | 4 | 1 | 407 | 358 |
| 12 | 3 | 17 | 126 | 110 |
| 13 | 5 | 7 | 487 | 434 |
| 14 | 4 | 3 | 401 | 357 |
| 15 | 5 | 15 | 494 | 443 |
| 16 | 4 | 9 | 365 | 321 |
| 17 | 3 | 11 | 144 | 113 |
| 18 | 5 | 5 | 443 | 395 |
| **IN** | **36** | | **3,027** | **2,646** |
| **TOTAL** | **71** | | **5,825** | **5,034** |

- **Source:** the per-hole routing PDF "lote-18-hoyos-a-escala-19.jun_.25.pdf" (one page per hole showing par, handicap and a colour-coded distance for each tee). The "El Campo" page gives the same par and handicap for every hole.
  - PDF: https://lafaisaneragolf.es/wp-content/uploads/2026/09/lote-18-hoyos-a-escala-19.jun_.25.pdf
  - Page: https://lafaisaneragolf.es/es/el-campo/
- **How I read it:** I extracted the PDF text and checked each tee colour against the rendered pages. On every hole the tees are listed in this order: black, white, yellow, blue, red, green.
- **Confidence:**
  - Par and HCP: **high**. The PDF and the web page agree, the HCPs use each number from 1 to 18 exactly once, and odd/even indexes split cleanly by nine, except that index 1 is on hole 11.
  - Distances: **high** that they are the club's published figures. Hole19's yellow front-nine total is also 2,798. **Medium** that they match the measurements used for the October 2026 rating exactly: the PDF is dated June 2025, and GolfPass lists 5,060 m from red against 5,034 m here.
- **Women's stroke index:** the club publishes only **one** handicap column. I found no separate women's index, so assume it is the same, but treat that as **unconfirmed**.

### Other tees (same source, for reference)

| Hole | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Black | 539 | 155 | 425 | 159 | 426 | 494 | 207 | 413 | 288 | 181 | 448 | 135 | 544 | 451 | 542 | 402 | 167 | 502 |
| White | 511 | 142 | 406 | 154 | 410 | 484 | 193 | 384 | 279 | 172 | 436 | 133 | 517 | 439 | 525 | 388 | 158 | 469 |
| Blue | 468 | 108 | 354 | 112 | 364 | 443 | 167 | 346 | 230 | 139 | 383 | 118 | 459 | 374 | 471 | 342 | 120 | 417 |

Black totals 6,478 m. Some holes also show a green tee (for example hole 3: 324, hole 5: 320, hole 18: 380). The green tee has no RFEG rating.

## 3. Course Rating and Slope (RFEG, World Handicap System)

These come from the RFEG "Tablas de equivalencia" for course 7772-1 La Faisanera Golf, valid from 13/10/2026. The club links them from its home page.

| Tee | Gender | CR | Slope | Par |
|---|---|---:|---:|---:|
| **Yellow** | **Men** | **69.8** | **120** | 71 |
| **Red** | **Women** | **71.2** | **128** | 71 |
| Black | Men | 73.2 | 130 | 71 |
| White | Men | 72.0 | 128 | 71 |
| Blue | Men | 68.1 | 114 | 71 |
| Red | Men | 66.1 | 111 | 71 |
| Blue | Women | 73.5 | 135 | 71 |
| Yellow | Women | 75.6 | 137 | 71 |
| White | Women | 77.9 | 140 | 71 |
| Black | Women | 79.2 | "2141" (typo in the PDF, probably 141) | 71 |

- **Sources:**
  - Men, black/white/yellow: https://lafaisaneragolf.es/wp-content/uploads/2026/11/7772-1-LA-FAISANERA-GOLF-HOMBRES-1.pdf
  - Men, blue/red: https://lafaisaneragolf.es/wp-content/uploads/2026/11/7772-1-LA-FAISANERA-GOLF-HOMBRES-2.pdf
  - Women, black/white/yellow: https://lafaisaneragolf.es/wp-content/uploads/2026/11/7772-1-LA-FAISANERA-GOLF-MUJERES-2.pdf
  - Women, blue/red: https://lafaisaneragolf.es/wp-content/uploads/2026/11/7772-1-LA-FAISANERA-MUJERES-1.pdf
- **Confidence: high** for men/yellow and women/red. I read the headers from the rendered PDFs. I also checked them against each table's "playing handicap 0" row using CH = HI × SR/113 + (CR − Par), and they fit.
- Not a 9-hole course: all ratings are for 18 holes. I found no 9-hole ratings.
- Older third-party figures, now superseded: 18birdies gives CR 73.2 / Slope 126 for white. Use the 2026 RFEG figures above.

## 4. Other useful info

| Item | Value | Source |
|---|---|---|
| Address | Ctra. CL-601 (Segovia–San Ildefonso), km 7, Sector "Quitapesares", 40194 Palazuelos de Eresma, Segovia. The setting is the "Quinta Real de Fernando VII". | Club home page footer; turismocastillayleon.com |
| Phone | +34 921 474 212 | Club site |
| Website | https://lafaisaneragolf.es/es/ | |
| Google Maps | https://maps.app.goo.gl/jrAtfx4TzGiCrzN78 | Club site |
| Tee times / tournaments | https://open.teeone.golf/es/faisanera/disponibilidad and https://open.teeone.golf/es/faisanera/torneos/ | Club site |
| Logo (SVG) | https://lafaisaneragolf.es/wp-content/uploads/2026/02/logo.svg | Club site |
| Favicon | https://lafaisaneragolf.es/wp-content/uploads/2026/02/favicon-300x300.png | Club site |
| Home header photo | https://lafaisaneragolf.es/wp-content/uploads/2026/11/cabecera_home-1536x662.jpg | Club site |
| Course header photo | https://lafaisaneragolf.es/wp-content/uploads/2026/11/cabecera_el_campo.jpg | Club site |
| Aerial view | https://lafaisaneragolf.es/wp-content/uploads/2026/06/cenital_campo.jpg | Club site |
| Other photos | https://lafaisaneragolf.es/wp-content/uploads/2026/06/foto_campo_02.jpg and https://lafaisaneragolf.es/wp-content/uploads/2026/06/foto_hoyo_01.jpg | Club site |
| Per-hole diagrams | `https://lafaisaneragolf.es/wp-content/uploads/2026/09/golf-_HOYO-{1..18}-768x1075.jpg` | Club site |
| 9-hole loops | Standard front 9 (holes 1–9, par 35) and back 9 (holes 10–18, par 36). There are no separate named loops. | Club site |
| Socials | facebook.com/faisaneragolf, instagram.com/lafaisanera | Club site |

## Open questions

- Separate women's stroke index: not published, so probably the same as the men's. Confirm with the club if it matters.
- Whether the routing PDF distances (June 2025) match the measured lengths behind the October 2026 RFEG rating.
