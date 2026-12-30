/**
 * Defterdeki küçük resimler. Hepsi elle yazılmış, düz renkli kesme kâğıt parçalarıdır; kitap kapaklarıyla
 * aynı boyaları kullanır. Yapay zekâ resim üretmez, yalnızca listeden ad seçer.
 * Aynı parçalar ekranda SVG, çalışma planında PDF olarak çizilir.
 */
const INK = "#15161a", RED = "#e2401f", RED2 = "#b52d12", GREEN = "#3c8a4b", GREEN2 = "#27633a", BLUE = "#2148c7", BLUE2 = "#17328f";
const YELLOW = "#f3c11b", YELLOW2 = "#d39a0a", BROWN = "#8a5430", BROWN2 = "#5f371d", CREAM = "#fffaf0", PINK = "#f3a08c", SKY = "#a9bdf2", GREY = "#b9b6ac", GREY2 = "#8b897f", ORANGE = "#ee7a1f";

/** Renk, yol, çizgi kalınlığı (verilirse dolgu yerine çizgi). A ve a: nesnenin değişen açık ve koyu rengi. */
export type Shape = readonly [color: string, d: string, line?: number];
const e = (x: number, y: number, rx: number, ry = rx) => `M${x - rx} ${y}A${rx} ${ry} 0 1 0 ${x + rx} ${y}A${rx} ${ry} 0 1 0 ${x - rx} ${y}Z`;

/** 48 × 48 birimlik kutuya çizilir. */
export const ART = {
  apple: [
    ["A", "M24 15C20 10.500 8 10.500 6 22C4 34 13 45 19 44.200C21.500 43.800 22.500 42.600 24 42.600C25.500 42.600 27 43.800 29.500 44.200C36 45 44 33 42 21.500C40 10.500 28 10.500 24 15Z"],
    ["a", "M34 12.400C38.500 13.300 41.200 16.700 42 21.500C44 33 36 45 29.500 44.200C28 44 27 43.400 26 43C35.500 38 39 24 34 12.400Z"],
    ["a", "M18.500 14.200C21 16.800 27 16.800 29.500 14.200C27 13 25.500 13.600 24 15C22.500 13.600 21 13 18.500 14.200Z"],
    [BROWN2, "M22.700 16.500C22.500 11.500 23.600 7 26.300 3.500L29.600 5C27 8 25.900 11.500 25.800 16.500Z"],
    [GREEN2, "M27.500 10.500C30 4.500 37 2.500 43 4.500C41 11 34 13.800 27.500 10.500Z"],
    [CREAM, "M10.500 25C10.200 20 12.800 17 16.800 16.500C14.300 19 13.400 21.500 13.300 25.200Z"],
  ],
  orange: [
    ["A", e(24, 26, 18.500)], ["a", "M33 10C44 16 46 32 35.500 41C31 44.700 26 45 22 44.400C36 40 40 24 33 10Z"],
    [GREEN2, "M24 10C26 4 33 2 39 4C37 10 30 12.500 24 10Z"], [BROWN2, e(23.500, 10.500, 2.200)], [CREAM, "M10.500 27C10.300 20.500 13.500 16.500 18 15C15 18.500 13.700 22 13.600 27Z"],
  ],
  strawberry: [
    ["A", "M24 45C16 41 6 29 7.500 19C9 11 19 10 24 13C29 10 39 11 40.500 19C42 29 32 41 24 45Z"], ["a", "M35 12C39 13 40 16 40.500 19C42 29 32 41 24 45C33 34 38 22 35 12Z"],
    [GREEN2, "M24 4L27 9L36 7.500L31.500 13.500L35 18L27.500 16L24 21L20.500 16L13 18L16.500 13.500L12 7.500L21 9Z"],
    [CREAM, `${e(15, 24, 1.400, 2)}${e(22, 28, 1.400, 2)}${e(31, 25, 1.400, 2)}${e(18, 34, 1.400, 2)}${e(27, 36, 1.400, 2)}`],
  ],
  egg: [["A", "M24 4C33 4 40 19 40 29C40 38 33 44.500 24 44.500C15 44.500 8 38 8 29C8 19 15 4 24 4Z"], ["a", "M30 7C36 12 40 21.500 40 29C40 38 33 44.500 24 44.500C22 44.500 20.500 44.200 19 43.700C33 40 36 22 30 7Z"]],
  pencil: [
    ["A", "M16 13H32V37L24 46.500L16 37Z"], ["a", "M27 13H32V37L27 43Z"], ["#f3d3a4", "M16 35L20 37L24 35L28 37L32 35L24 46.500Z"], [INK, "M21.300 43.300L24 46.500L26.700 43.300Z"],
    [GREY, "M16 9H32V14H16Z"], [PINK, "M16 9V5.500Q16 2 19.500 2H28.500Q32 2 32 5.500V9Z"],
  ],
  book: [["a", "M9 6H37Q40 6 40 9V42H12Q8 42 8 38Z"], [CREAM, "M12 36H39V41H12Q9.500 41 9.500 38.500T12 36Z"], ["A", "M12 4H40V36H12Q8 36 8 39V8Q8 4 12 4Z"], [CREAM, "M17 11H33V19H17Z"], ["a", "M12 4H14V36H12Q8 36 8 39V8Q8 4 12 4Z"]],
  ball: [["A", e(24, 24, 20)], [CREAM, "M24 4C31 10 34 17 34 24S31 38 24 44C17 38 14 31 14 24S17 10 24 4Z"], ["a", "M24 4C35 4 44 13 44 24S35 44 24 44C31 38 34 31 34 24S31 10 24 4Z"], [INK, e(24, 5.500, 3, 1.800)]],
  marble: [["A", e(24, 24, 18)], ["a", "M36 10.600C46 21 42 40 26 42C36 34 39 22 36 10.600Z"], [CREAM, "M12 28C16 18 28 30 35 17C36 27 22 36 12 28Z"], [CREAM, e(17, 14.500, 3.200, 2.200)]],
  balloon: [["A", "M24 3C34 3 40 10 40 19C40 28 31 36 24 36C17 36 8 28 8 19C8 10 14 3 24 3Z"], ["a", "M32 5C38 8 40 13.500 40 19C40 28 31 36 24 36C34 29 36 15 32 5Z"], ["a", "M20.500 39.500L24 35L27.500 39.500Z"], [INK, "M24 39.500C20 42 28 44 24 47", 1.500], [CREAM, "M13 18C13 13 15.500 10 19 8.800C16.800 11.500 15.800 14.500 15.800 18.500Z"]],
  car: [["A", "M4 24Q5 21 9 20.500L14 20L19 12Q20 10.500 22 10.500H33Q35 10.500 36 12L40 20.500Q45 21.500 45 26V34H4Z"], [SKY, "M18 20L21.500 14H27V20ZM30 14H33L36.500 20H30Z"], ["a", "M4 29H45V35Q45 36 44 36H5Q4 36 4 35Z"], [INK, `${e(14, 36, 6)}${e(35, 36, 6)}`], [CREAM, `${e(14, 36, 2.500)}${e(35, 36, 2.500)}`]],
  button: [["A", e(24, 24, 20)], ["a", "M24 4A20 20 0 1 1 24 44A20 20 0 1 1 24 4ZM24 8.500A15.500 15.500 0 1 0 24 39.500A15.500 15.500 0 1 0 24 8.500Z"], [CREAM, `${e(19.500, 19.500, 2.300)}${e(28.500, 19.500, 2.300)}${e(19.500, 28.500, 2.300)}${e(28.500, 28.500, 2.300)}`]],
  star: [["A", "M24 3L30.500 17L45.500 18.800L34.300 29L37.500 44L24 36.500L10.500 44L13.700 29L2.500 18.800L17.500 17Z"], ["a", "M24 3L30.500 17L45.500 18.800L34.300 29L37.500 44L24 36.500L24 25Z"]],
  cookie: [["A", e(24, 24, 19.500)], ["a", "M33 6.700C48 14 47 40 25 43.500C37 36 40 18 33 6.700Z"], [BROWN2, `${e(16, 17, 3)}${e(27, 14, 2.500)}${e(23, 26, 3.200)}${e(34, 25, 2.600)}${e(15, 31, 2.500)}${e(28, 36, 2.700)}`]],
  candy: [["a", "M2 14L15 20V28L2 34L6 24ZM46 14L33 20V28L46 34L42 24Z"], ["A", e(24, 24, 13)], [CREAM, "M18 12.500C22 18 22 30 18 35.500L23 37C27 30 27 18 23 11Z"]],
  flower: [[GREEN, "M22.500 26H25.500V47H22.500Z"], [GREEN2, "M25 42C27 34 34 32 39 34C37 40 31 44 25 42Z"], ["A", `${e(24, 8.500, 6.500)}${e(33.500, 15.500, 6.500)}${e(30, 26, 6.500)}${e(18, 26, 6.500)}${e(14.500, 15.500, 6.500)}`], ["a", e(24, 18, 6.800)], [YELLOW, e(24, 18, 4.500)]],
  fish: [["a", "M31 24L45 12Q42 24 45 36Z"], ["a", "M17 14Q24 4 31 14ZM19 34Q24 42 29 34Z"], ["A", "M3 25C9 12 27 8 37 24C27 40 9 37 3 25Z"], [CREAM, e(12, 21.500, 3.300)], [INK, e(11.500, 21.500, 1.700)], [CREAM, "M20 14.500C24 20 24 29 20 34.500L23 34.500C27.500 29 27.500 20 23 14Z"]],
  bird: [["a", "M30 27L46 21L40 33Z"], ["A", "M8 19C8 11 14 7 20 7C27 7 30 13 31 19C38 22 41 27 39 32C36 39 28 41 21 40C12 39 8 32 8 19Z"], ["a", "M18 24C25 20 33 24 35 31C28 37 19 34 18 24Z"], [ORANGE, "M8.500 14L1 18L8.500 21Z"], [INK, e(15, 15, 2)], [INK, "M19 40V46M26 40V46", 2]],
  cat: [["A", "M8 6L18 11H30L40 6V26C40 37 33 43 24 43S8 37 8 26Z"], ["a", "M30 11L40 6V26C40 37 33 43 24 43C33 36 34 22 30 11Z"], [INK, `${e(17, 24, 2.300, 3)}${e(31, 24, 2.300, 3)}`], [PINK, "M21 30H27L24 33.500Z"], [INK, "M24 33V36M3 28L12 30M4 35L12 33.500M45 28L36 30M44 35L36 33.500", 1.500]],
  tree: [[BROWN, "M21 28H27V46H21Z"], ["A", "M24 2C31 2 34 6.500 34 10C41 11 44 17 42 23C40 31 32 34 24 34S8 31 6 23C4 17 7 11 14 10C14 6.500 17 2 24 2Z"], ["a", "M34 10C41 11 44 17 42 23C40 31 32 34 24 34C34 29 37 20 34 10Z"]],
  nut: [["A", "M24 45C14 41 6 31 8 21H40C42 31 34 41 24 45Z"], ["a", "M31 21H40C42 31 34 41 24 45C31 37 33 29 31 21Z"], [BROWN2, "M6 20C7 11 15 7.500 22.500 7L22 2.500H26.500L26 7C33 7.500 41 11 42 20Q24 25 6 20Z"]],
  coin: [["a", e(25.500, 25, 19.500)], ["A", e(23, 23, 19.500)], ["a", "M23 8.500A14.500 14.500 0 1 1 23 37.500A14.500 14.500 0 1 1 23 8.500ZM23 11A12 12 0 1 0 23 35A12 12 0 1 0 23 11Z"], ["a", "M21 15.500H26V31H21Z"]],
  person: [["A", "M6 47C6 36 14 32 24 32S42 36 42 47Z"], ["#e9b58c", "M20 26H28V34Q24 38 20 34Z"], ["#f0c39c", e(24, 18, 11.500)], [BROWN2, "M11.500 19C10 8 17 3 25 3S38 9 36.500 19C33 17 31 14 30 11C25 15 17 14 11.500 19Z"], [INK, `${e(19.500, 20, 1.500)}${e(28.500, 20, 1.500)}`], [INK, "M20 24.500Q24 28 28 24.500", 1.600]],

  // Olayların basamakları
  sun: [[YELLOW, "M24 0L28.500 9.500L38 5L37 15L47 17.500L40.500 25L46.500 33L36.500 34.500L36 44.500L27 39.500L20.500 47.500L16.500 38.500L6.500 40.500L9.500 31L1 25.500L9.500 20L5.500 10.500L15.500 11.500Z"], [ORANGE, e(24, 24, 12)], [YELLOW, e(24, 24, 9.500)]],
  water: [[BLUE, "M0 20Q6 14 12 20T24 20T36 20T48 20V46H0Z"], [BLUE2, "M0 32Q6 27 12 32T24 32T36 32T48 32V46H0Z"], [SKY, "M4 26H14V28H4ZM28 25H42V27H28Z"]],
  vapor: [[BLUE, "M2 40Q8 35 13 40T24 40T35 40T46 40V47H2Z"], [SKY, "M12 34C4 26 20 22 12 13L8 13L15 4L20 13H16.500C23 23 9 26 16 34ZM29 34C21 26 37 22 29 13L25 13L32 4L37 13H33.500C40 23 26 26 33 34Z"]],
  cloud: [[CREAM, "M12 39C4 39 1 33 3 28C4.500 24 8 22 12 23C12 14 19 9 26 10C32 11 36 15 36.500 21C43 20 47 25 46 31C45 36.500 41 39 36 39Z"], [SKY, "M3 30C6 34 14 33 20 32C30 30 40 32 46 28C47 35 42 39 36 39H12C6 39 2.500 35 3 30Z"]],
  rain: [["#8aa3ea", "M12 29C4 29 1 24 3 19C4.500 15 8 13.500 12 14.500C13 6 20 2 26 3C32 4 36 8 36.500 13C43 12 47 17 46 22C45 27 41 29 36 29Z"], [BLUE, "M11 33L7 44L10.500 44L14 33ZM22 33L18 47L21.500 47L25 33ZM34 33L30 44L33.500 44L37 33Z"]],
  snow: [[CREAM, "M12 27C4 27 1 22 3 17C4.500 13 8 11.500 12 12.500C13 5 20 1 26 2C32 3 36 7 36.500 12C43 11 47 15 46 20C45 25 41 27 36 27Z"], [SKY, "M3 19C10 23 30 20 46 17C47 24 41 27 36 27H12C6 27 3 23 3 19Z"], [BLUE, "M11 31V41M6.700 33.500L15.300 38.500M15.300 33.500L6.700 38.500M36 31V41M31.700 33.500L40.300 38.500M40.300 33.500L31.700 38.500M24 37V47M19.700 39.500L28.300 44.500M28.300 39.500L19.700 44.500", 2]],
  wind: [[BLUE, "M3 17H28C36 17 36 6 28.500 6C24 6 23 11 26 12.500M3 25H39C47 25 47 36 39 36C34.500 36 34 31 37 29.500M8 33H24C31 33 31 43 24.500 43C21 43 20 39 22.500 37.500", 3.600]],
  lightning: [["#6b7fc9", "M12 27C4 27 1 22 3 17C4.500 13 8 11.500 12 12.500C13 5 20 1 26 2C32 3 36 7 36.500 12C43 11 47 15 46 20C45 25 41 27 36 27Z"], [YELLOW, "M26 21L14 36H22L18 47L34 31H26L31 21Z"]],
  mountain: [[GREEN2, "M18 44L33 14L47 44Z"], [GREEN, "M1 44L18 8L36 44Z"], [CREAM, "M18 8L25 23L21 20.500L17.500 25L14.500 21L11 23Z"]],
  river: [[GREEN, "M0 10Q24 4 48 10V46H0Z"], [BLUE, "M20 7C30 14 8 20 18 27C28 33 14 38 8 46H34C40 36 38 32 30 25C24 19 34 14 27 7Z"], [SKY, "M20 38C24 34 26 32 24 30L27 31C29 34 25 38 23 41Z"]],
  volcano: [[GREY, "M20 9C14 3 24 -1 28 2C36 0 36 9 29 9Z"], [BROWN, "M2 45L18 14H30L46 45Z"], [BROWN2, "M27 14H30L46 45H34Z"], [RED, "M18 14H30L32 18C32 26 28 24 28 30C28 36 23 36 23 30C23 25 20 28 19 23C18.500 20 16 21 16 18Z"]],
  fire: [[RED, "M24 2C27 11 40 17 40 30C40 40 33 46 24 46S8 40 8 30C8 23 12 20 14 14C17 16 18 19 18 21C22 16 23 9 24 2Z"], [YELLOW, "M24 22C26 28 32 30 32 37C32 42 29 45.500 24 45.500S16 42 16 37C16 31 22 29 24 22Z"]],
  ice: [[SKY, "M6 15L24 5L42 15V35L24 45L6 35Z"], ["#d9e3fb", "M6 15L24 5L42 15L24 25Z"], ["#7f9ae6", "M24 25L42 15V35L24 45Z"], [CREAM, "M10 21L14 23V31L10 29Z"]],
  earth: [[BLUE, e(24, 24, 21)], [GREEN, "M14 6C22 3 26 8 23 13C20 17 15 15 14 21C13 26 6 26 4 21C5 14 9 9 14 6ZM27 20C34 15 44 19 45 25C44 34 38 40 32 43C30 36 23 32 27 20Z"]],
  moon: [[BLUE2, e(24, 24, 22)], [YELLOW, "M29 7C18 8 11 16 12 26C13 36 22 42 32 39C23 35 20 28 21 21C22 14 25 10 29 7Z"], [CREAM, `${e(34, 17, 1.500)}${e(38, 27, 1.200)}${e(29, 27, 1.200)}`]],
  seed: [[BROWN, "M2 26Q24 20 46 26V46H2Z"], [BROWN2, "M2 38Q24 32 46 38V46H2Z"], [YELLOW, "M24 24C30 25 32 33 24 38C16 33 18 25 24 24Z"]],
  sprout: [[GREEN, "M22.500 16H25.500V36H22.500Z"], [GREEN, "M24 20C15 20 9 14 9 6C18 6 24 11 24 20Z"], [GREEN2, "M24 24C24 14 31 9 41 10C41 19 34 25 24 24Z"], [BROWN, "M4 36Q24 29 44 36V46H4Z"]],
  leaf: [[GREEN, "M6 42C2 20 18 4 44 5C46 30 30 46 10 39Z"], [GREEN2, "M44 5C46 30 30 46 10 39Z"], [CREAM, "M5 45C13 31 23 21 35 14", 2]],
  wheat: [[YELLOW2, "M22.700 14H25.300V47H22.700Z"], [YELLOW, "M24 1C29 5 28 10 24 13C20 10 19 5 24 1ZM22 20C15 20 12 15 13 10C19 10 22 14 22 20ZM26 20C33 20 36 15 35 10C29 10 26 14 26 20ZM22 30C15 30 12 25 13 20C19 20 22 24 22 30ZM26 30C33 30 36 25 35 20C29 20 26 24 26 30Z"]],
  bread: [[BROWN, "M6 22C2 14 10 8 24 8S46 14 42 22V38Q42 41 39 41H9Q6 41 6 38Z"], ["#f3d3a4", "M9.500 22C6 16 13 11.500 24 11.500S42 16 38.500 22V37.500H9.500Z"], [BROWN, "M16 18L20 17L19 30L15 31ZM27 17L31 18L31 30L27 30Z"]],
  milk: [[CREAM, "M12 17L18 8H30L36 17V46H12Z"], [BLUE, "M12 26H36V38H12Z"], [SKY, "M18 3H30V9H18Z"], [GREY, "M30 8L36 17V26H30Z"]],
  cow: [[CREAM, "M12 10H36L38 30C38 40 32 45 24 45S10 40 10 30Z"], [BROWN2, "M12 10H22L20 24L10.500 27ZM1 14Q8 10 12 16Q8 23 1 14ZM47 14Q40 10 36 16Q40 23 47 14Z"], [PINK, "M11 32H37C37 41 32 45 24 45S11 41 11 32Z"], [INK, `${e(17, 23, 2)}${e(31, 23, 2)}${e(20, 37.500, 1.700)}${e(28, 37.500, 1.700)}`], [YELLOW2, "M14 10L10 3L18 8ZM34 10L38 3L30 8Z"]],
  caterpillar: [[GREEN2, "M2 40Q24 33 46 40V45H2Z"], [GREEN, `${e(8, 33, 6)}${e(26, 32, 6.500)}`], [YELLOW, e(17, 30, 6.500)], [YELLOW, e(35, 29, 6)], [GREEN, e(39, 20, 7.500)], [INK, `${e(38, 19, 1.500)}${e(43, 19, 1.500)}`], [INK, "M36 13L33 7M42 13L44 7", 1.700]],
  chrysalis: [[BROWN, "M3 7Q24 2 45 6V11Q24 7 3 12Z"], [GREEN, "M24 9C32 14 34 25 31 34C29 40 26 44 24 46C22 44 19 40 17 34C14 25 16 14 24 9Z"], [GREEN2, "M17 21Q24 25 32 21V24.500Q24 28.500 16.500 24.500ZM17 30Q24 34 31.500 30L30.800 33.500Q24 37 17.500 33.500Z"]],
  butterfly: [[RED, "M22 22C16 4 2 4 3 14C4 23 14 26 22 25ZM26 22C32 4 46 4 45 14C44 23 34 26 26 25Z"], [YELLOW, "M22 25C10 25 5 33 10 39C15 45 22 36 23 28ZM26 25C38 25 43 33 38 39C33 45 26 36 25 28Z"], [INK, "M22.500 14H25.500V38H22.500Z"], [INK, "M23.500 15L18 7M24.500 15L30 7", 1.700], [CREAM, `${e(11, 14, 3)}${e(37, 14, 3)}`]],
  tadpole: [[SKY, "M0 8H48V40H0Z"], [INK, "M8 24C8 16 16 13 22 18C28 23 36 14 46 20C38 21 34 31 24 31C16 33 8 31 8 24Z"], [CREAM, e(13.500, 22, 1.800)]],
  frog: [[GREEN2, "M2 42C2 30 12 30 14 36L12 45H2ZM46 42C46 30 36 30 34 36L36 45H46Z"], [GREEN, "M7 24C7 15 14 12 24 12S41 15 41 24C41 36 34 45 24 45S7 36 7 24Z"], [GREEN, `${e(14, 11, 6.500)}${e(34, 11, 6.500)}`], [CREAM, `${e(14, 10.500, 4)}${e(34, 10.500, 4)}`], [INK, `${e(14.500, 10.500, 2)}${e(33.500, 10.500, 2)}`], [INK, "M13 25Q24 33 35 25", 2]],
  chick: [[ORANGE, "M19 41L16 47H22ZM29 41L26 47H32Z"], [YELLOW, "M12 15C12 7 18 3 24 3S36 7 36 15C42 20 43 26 41 32C39 39 32 43 24 43S9 39 7 32C5 26 6 20 12 15Z"], [YELLOW2, "M8 25C14 24 18 28 17 35C11 37 7 32 8 25ZM40 25C34 24 30 28 31 35C37 37 41 32 40 25Z"], [ORANGE, "M20 18H28L24 23Z"], [INK, `${e(18.500, 14, 1.800)}${e(29.500, 14, 1.800)}`]],
  hen: [[RED, "M12 6C12 1 17 2 17 5C19 1 24 3 22 8L13 11Z"], [CREAM, "M9 13C9 8 14 6 18 6C24 6 25 13 26 19C33 21 37 18 41 11C47 20 46 40 27 41C13 42 9 32 9 13Z"], [GREY, "M22 25C30 22 37 26 37 32C31 38 22 35 22 25Z"], [ORANGE, "M9.500 13L2 16L9.500 18Z"], [RED, "M9 18Q12 19 11.500 24Q7.500 24 9 18Z"], [INK, e(14.500, 13, 1.700)], [ORANGE, "M22 41V46M30 41V46", 2.200]],
  heart: [[RED, "M24 44C12 36 3 27 4 16C5 6 18 4 24 13C30 4 43 6 44 16C45 27 36 36 24 44Z"], [RED2, "M36 7.500C41 8.500 43.700 11.500 44 16C45 27 36 36 24 44C36 32 41 19 36 7.500Z"], [PINK, "M9 18C9 13.500 11.500 11.500 15 11.500C12.500 13.500 12 15.500 12 18.500Z"]],
  lungs: [[GREY2, "M22 2H26V18H22Z"], [PINK, "M20 14C11 14 4 27 4 38C4 46 14 45 20 40ZM28 14C37 14 44 27 44 38C44 46 34 45 28 40Z"], [RED2, "M24 16L14 28M24 16L34 28M17.500 24L12 25M30.500 24L36 25M14 28V35M34 28V35", 2.200]],
  blood: [[RED, "M24 2C32 14 39 22 39 31C39 40 32 46 24 46S9 40 9 31C9 22 16 14 24 2Z"], [RED2, "M27 7C34 17 39 23 39 31C39 40 32 46 24 46C34 38 34 22 27 7Z"], [PINK, "M14 31C14 27 16 24 18 22C17 26 17 29 17.500 33Z"]],
  brain: [[PINK, "M22 5C17 2 10 6 11 12C4 14 2 22 6 26C3 33 8 39 14 38C16 45 22 45 23 40V7ZM26 5C31 2 38 6 37 12C44 14 46 22 42 26C45 33 40 39 34 38C32 45 26 45 25 40V7Z"], [RED2, "M11 12C14 13 16 15 16 18M6 26C10 24 14 26 15 29M37 12C34 13 32 15 32 18M42 26C38 24 34 26 33 29M24 6V41", 1.800]],
  stomach: [[RED2, "M17 1H22V14H17Z"], [PINK, "M17 12C21 15 23 11 30 11C40 11 45 20 42 30C39 41 25 46 15 41C9 38 8 33 11 30C17 33 22 30 20 24C19 20 16 18 17 12Z"], [RED, "M15 36C25 40 36 34 38 25C40 36 26 45 15 41C12 39.500 11 38 10.500 36Z"]],
  food: [[CREAM, e(24, 25, 21)], [SKY, "M24 4A21 21 0 1 1 24 46A21 21 0 1 1 24 4ZM24 9A16 16 0 1 0 24 41A16 16 0 1 0 24 9Z"], [GREEN, "M14 24C12 16 20 13 25 16C24 24 20 27 14 24Z"], [RED, e(30, 21, 5)], [BROWN, "M17 32C20 26 30 27 33 31C31 37 20 38 17 32Z"]],
  house: [[CREAM, "M9 22H39V45H9Z"], [RED, "M24 3L46 23H2Z"], [BLUE, "M20 30H28V45H20Z"], [YELLOW, "M12 27H18V34H12ZM30 27H36V34H30Z"]],
  factory: [[GREY, "M31 9C27 2 39 0 40 4C47 4 46 11 40 11Z"], [GREY2, "M33 11H40V26H33Z"], [RED2, "M3 45V24L14 30V24L25 30V24L45 26V45Z"], [YELLOW, "M8 35H14V40H8ZM19 35H25V40H19ZM30 35H36V40H30Z"]],
  lamp: [[YELLOW, "M24 2C35 2 41 10 40 19C39 27 32 29 32 36H16C16 29 9 27 8 19C7 10 13 2 24 2Z"], [YELLOW2, "M24 34V23L18 17M24 23L30 17", 2], [GREY2, "M16 36H32V40H16ZM18 41H30L27 46H21Z"]],
  battery: [[GREY, "M19 2H29V8H19Z"], [GREEN, "M13 7H35V45H13Z"], [INK, "M13 7H35V18H13Z"], [CREAM, "M22 24H26V28H30V32H26V36H22V32H18V28H22Z"]],
  bin: [[GREEN, "M8 14H40L36 46H12Z"], [GREEN2, "M5 8H18V4H30V8H43V14H5Z"], [CREAM, "M24 20L31 31H27V38H21V31H17Z"]],
} satisfies Record<string, readonly Shape[]>;
export type ArtName = keyof typeof ART;
export const isArt = (name: unknown): name is ArtName => typeof name === "string" && Object.hasOwn(ART, name);

type Paint = readonly [string, string];
const R: Paint = [RED, RED2], B: Paint = [BLUE, BLUE2], Y: Paint = [YELLOW, YELLOW2], G: Paint = [GREEN, GREEN2], O: Paint = [ORANGE, "#c45c0d"];

/**
 * Sayılabilen nesneler: ilk grubun ve ikinci grubun boyası, yapay zekâya verilen tanım, ekran okuyucu adı,
 * modelin seçmediği durumda soruda aranacak kök.
 */
export const THINGS = {
  apple: { b: R, r: ["#93b53a", "#6d8f24"], as: ["red apple", "green apple"], tr: "elma", en: "apple", find: /elma|apple/i },
  orange: { b: O, r: Y, as: ["orange", "yellow orange"], tr: "portakal", en: "orange", find: /portakal|mandalina|limon|orange|lemon/i },
  strawberry: { b: R, r: [PINK, "#dd7a66"], as: ["red strawberry", "pink strawberry"], tr: "çilek", en: "strawberry", find: /çile[kğ]|strawberr/i },
  egg: { b: [CREAM, "#e2d8c4"], r: ["#d99b6c", "#b97a4b"], as: ["white egg", "brown egg"], tr: "yumurta", en: "egg", find: /yumurta|\beggs?\b/i },
  nut: { b: [BROWN, "#6f4123"], r: O, as: ["brown nut", "orange nut"], tr: "fındık", en: "nut", find: /fındı[kğ]|ceviz|kestane|\bnuts?\b|acorn/i },
  cookie: { b: ["#d9a05b", "#b97e3b"], r: [BROWN, "#6f4123"], as: ["light cookie", "dark cookie"], tr: "kurabiye", en: "cookie", find: /kurabiye|bisküvi|kraker|cookie|cracker|biscuit/i },
  candy: { b: R, r: B, as: ["red candy", "blue candy"], tr: "şeker", en: "candy", find: /şeker|çikolata|cand(y|ies)|sweets?\b/i },
  pencil: { b: Y, r: B, as: ["yellow pencil", "blue pencil"], tr: "kalem", en: "pencil", find: /kalem|pencil|crayon/i },
  book: { b: B, r: R, as: ["blue book", "red book"], tr: "kitap", en: "book", find: /kita[pb]|defter|\bbooks?\b/i },
  ball: { b: R, r: B, as: ["red ball", "blue ball"], tr: "top", en: "ball", find: /\btop(u|un|um|umuz|tan)?\b|\btoplar(ı|ını|dan)?\b|\bballs?\b/i },
  marble: { b: B, r: G, as: ["blue marble", "green marble"], tr: "bilye", en: "marble", find: /bilye|misket|marble/i },
  balloon: { b: R, r: Y, as: ["red balloon", "yellow balloon"], tr: "balon", en: "balloon", find: /balon|balloon/i },
  car: { b: R, r: B, as: ["red car", "blue car"], tr: "araba", en: "car", find: /araba|otomobil|\bcars?\b/i },
  flower: { b: R, r: B, as: ["red flower", "blue flower"], tr: "çiçek", en: "flower", find: /çiçe[kğ]|papatya|\bgül(ü|leri?|den)\b|flower|rose/i },
  tree: { b: G, r: O, as: ["green tree", "orange tree"], tr: "ağaç", en: "tree", find: /ağa[çc]|fidan|\btrees?\b/i },
  fish: { b: O, r: B, as: ["orange fish", "blue fish"], tr: "balık", en: "fish", find: /balı[kğ]|\bfish/i },
  bird: { b: B, r: R, as: ["blue bird", "red bird"], tr: "kuş", en: "bird", find: /kuş|serçe|\bbirds?\b/i },
  cat: { b: O, r: [GREY, GREY2], as: ["orange cat", "grey cat"], tr: "kedi", en: "cat", find: /kedi|\bcats?\b/i },
  person: { b: R, r: B, as: ["child in red", "child in blue"], tr: "çocuk", en: "child", find: /çocu[kğ]|öğrenci|kişi|child|student|people/i },
  coin: { b: Y, r: [GREY, GREY2], as: ["gold coin", "silver coin"], tr: "para", en: "coin", find: /lira|\bpara(m|sı|yı|nın)?\b|kuruş|coin|dollar/i },
  star: { b: Y, r: R, as: ["yellow star", "red star"], tr: "yıldız", en: "star", find: /yıldız|\bstars?\b|sticker/i },
  button: { b: B, r: R, as: ["blue button", "red button"], tr: "düğme", en: "button", find: /düğme|button/i },
} satisfies Partial<Record<ArtName, { b: Paint; r: Paint; as: [string, string]; tr: string; en: string; find: RegExp }>>;
export type Thing = keyof typeof THINGS;
export const THING_NAMES = Object.keys(THINGS) as Thing[];

/** Yalın bir işlemde geçebilecek sözler; başka söz varsa soru bir şeyden söz ediyordur. */
const BARE = /kaç|eder|yapar|sonuc\S*|toplam\S*|fark\S*|işlem\S*|artı|eksi|çarpı|kere|bölü|nedir|ne|what|is|how|much|many|the|plus|minus|times|divided|by|equals|make|find|bul|hesapla|calculate/;
const isBare = (question: string) => (question.toLocaleLowerCase("tr").match(/\p{L}{2,}/gu) ?? []).every((w) => new RegExp(`^(?:${BARE.source})$`).test(w));

/**
 * Soruda adı geçen nesne ("24 elmayı 6 çocuğa" → elma). Yalın işlemde sayılara göre değişen bir nesne;
 * elimizde resmi olmayan bir şeyden söz ediliyorsa sınıflardaki sayma pulu gibi düğme.
 */
export function findThing(question: string, seed: number): Thing {
  const seen = THING_NAMES.map((name) => ({ name, at: question.search(THINGS[name].find) })).filter((x) => x.at >= 0).sort((a, b) => a.at - b.at);
  return (seen.find((x) => x.name !== "person") ?? seen[0])?.name ?? (isBare(question) ? (["star", "strawberry", "apple", "fish", "balloon"] as const)[seed % 5] : "button");
}

/** Paylaştırılan yerler */
export const HOLDERS = {
  plate: { as: "plate", find: /taba[kğ]|plate/i },
  box: { as: "box", find: /kutu|koli|\bbox/i },
  basket: { as: "basket", find: /sepet|basket/i },
  bag: { as: "bag", find: /poşet|torba|çanta|paket|\bbags?\b|\bpack/i },
  pot: { as: "flower pot", find: /saksı|vazo|\bpots?\b|vase/i },
  ring: { as: "circle", find: /grup|grub|takım|daire|çember|group|team|circle/i },
  friend: { as: "plate of each child", find: /arkadaş|çocu[kğ]|kişi|kardeş|öğrenci|friend|child|student|people|player/i },
} as const;
export type Holder = keyof typeof HOLDERS;
export const HOLDER_NAMES = Object.keys(HOLDERS) as Holder[];
const FOOD: Thing[] = ["apple", "orange", "strawberry", "egg", "nut", "cookie", "candy", "fish"];
export function findHolder(question: string, thing: Thing): Holder {
  const named = HOLDER_NAMES.find((h) => HOLDERS[h].find.test(question));
  return named && !(named === "friend" && thing === "person") ? named : FOOD.includes(thing) ? "plate" : "ring";
}

/** 100 × 100 birimlik kutuya çizilir; nesneler ortasına dizilir. */
export const HOLDER_ART: Record<Exclude<Holder, "friend">, readonly Shape[]> = {
  ring: [[CREAM, e(50, 50, 48)], ["#8ea0d8", e(50, 50, 47), 2]],
  plate: [["#c9d5f6", e(50, 50, 49)], [CREAM, e(50, 50, 45)], [BLUE, "M50 11A39 39 0 1 1 50 89A39 39 0 1 1 50 11ZM50 13.500A36.500 36.500 0 1 0 50 86.500A36.500 36.500 0 1 0 50 13.500Z"]],
  box: [["#b98a5a", "M4 12L18 2H82L96 12V96H4Z"], ["#e3bd8c", "M10 16H90V90H10Z"], ["#cfa06c", "M4 12L18 2L10 16V90L4 96ZM96 12L82 2L90 16V90L96 96Z"]],
  basket: [[BROWN, "M14 40C14 -4 86 -4 86 40", 5], ["#c98f55", "M2 34H98L90 94Q89 98 84 98H16Q11 98 10 94Z"], ["#e6bd87", "M8 40H92L86 90H14Z"], [BROWN, "M2 34H98V41H2Z"]],
  bag: [[BROWN, "M34 18C34 -3 66 -3 66 18", 4], ["#d9ad78", "M8 16H92V98H8Z"], ["#edcfa4", "M14 22H86V92H14Z"]],
  pot: [["#c9602f", "M10 26H90L80 98H20Z"], ["#e8936a", "M17 32H83L75 92H25Z"], ["#a84a1f", "M4 14H96V30H4Z"]],
};
/** Nesnelerin kabın içinde durduğu alan: x, y, en, boy */
export const HOLDER_ROOM: Record<Exclude<Holder, "friend">, [number, number, number, number]> = {
  plate: [20, 20, 60, 60], ring: [17, 17, 66, 66], box: [13, 19, 74, 69], basket: [13, 43, 74, 45], bag: [17, 25, 66, 64], pot: [25, 34, 50, 54],
};
